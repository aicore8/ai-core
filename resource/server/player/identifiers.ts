import { registerExport } from "@aicore8/lib/server";
import { mysql } from "@aicore8/mysql";
import { log } from "../log";

/**
 * Identifier history (idea from kora_core modules/identity, GPL-3.0): every identifier an account connected with is
 * kept with when it was first and last seen, so an admin can find the other accounts behind a license, Discord or
 * Steam id (alts, shared machines). IPs and hardware tokens are not kept (personal data the bans already hold when a
 * ban needs them).
 */
const TYPES = ["license", "license2", "discord", "steam", "xbl", "live"];
const MAX = 64;

/** The connection's identifiers worth keeping: [type, value without the prefix]. */
export function historyOf(source: number): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  for (const id of getPlayerIdentifiers(String(source))) {
    const at = id.indexOf(":");
    const type = id.slice(0, at);
    const value = id.slice(at + 1);
    if (at > 0 && TYPES.includes(type) && value && value.length <= MAX)
      out.push([type, value]);
  }
  return out;
}

/** Adds or refreshes the account's identifiers (one statement). */
export function recordIdentifiers(
  userId: number,
  ids: Array<[string, string]>,
): void {
  if (ids.length === 0) return;
  mysql
    .query(
      `INSERT INTO ai_core_identifiers (user_id, type, value) VALUES ${ids.map(() => "(?, ?, ?)").join(", ")}
       ON DUPLICATE KEY UPDATE last_seen = NOW()`,
      ids.flatMap(([type, value]) => [userId, type, value]),
    )
    .catch((e: unknown) =>
      log.warn(`identifier history of user ${userId}: ${String(e)}`),
    );
}

interface Linked {
  userId: number;
  fivem: string;
  name: string;
  shared: string[];
}

/** Other accounts that ever connected with one of this account's identifiers. */
async function linkedAccounts(userId: number): Promise<Linked[]> {
  const rows = await mysql.query<
    Array<{ user_id: number; fivem: string; name: string; type: string }>
  >(
    `SELECT o.user_id, u.fivem, u.name, o.type
     FROM ai_core_identifiers m
     JOIN ai_core_identifiers o ON o.type = m.type AND o.value = m.value AND o.user_id <> m.user_id
     JOIN ai_core_users u ON u.id = o.user_id
     WHERE m.user_id = ?
     ORDER BY o.user_id
     LIMIT 200`,
    [userId],
  );
  const out = new Map<number, Linked>();
  for (const r of rows) {
    const entry = out.get(r.user_id) ?? {
      userId: r.user_id,
      fivem: r.fivem,
      name: r.name,
      shared: [],
    };
    if (!entry.shared.includes(r.type)) entry.shared.push(r.type);
    out.set(r.user_id, entry);
  }
  return [...out.values()];
}

/**
 * Accounts that ever connected with one of these identifiers (license / discord values without the prefix): the
 * ban's alt hint. Information for the admin only: shared machines and families share them too.
 */
export async function accountsSharing(ids: {
  license?: string;
  discord?: string;
}): Promise<Array<{ userId: number; name: string }>> {
  const pairs = (["license", "discord"] as const).flatMap((t) => {
    const value = ids[t];
    return value ? [[t, value] as const] : [];
  });
  if (pairs.length === 0) return [];
  const rows = await mysql.query<Array<{ user_id: number; name: string }>>(
    `SELECT DISTINCT i.user_id, u.name
     FROM ai_core_identifiers i
     JOIN ai_core_users u ON u.id = i.user_id
     WHERE ${pairs.map(() => "(i.type = ? AND i.value = ?)").join(" OR ")}
     ORDER BY i.user_id
     LIMIT 20`,
    pairs.flat(),
  );
  return rows.map((r) => ({ userId: r.user_id, name: r.name }));
}

/** Export `GetLinkedAccounts(userId, done)`: `done(Linked[])`, empty on a wrong id or a database error. */
registerExport("GetLinkedAccounts", (userId: unknown, done: unknown) => {
  if (typeof done !== "function") return;
  const reply = done as (list: Linked[]) => void;
  if (typeof userId !== "number" || !Number.isInteger(userId) || userId < 1)
    return reply([]);
  linkedAccounts(userId).then(reply, (e: unknown) => {
    log.warn(`GetLinkedAccounts(${userId}): ${String(e)}`);
    reply([]);
  });
});
