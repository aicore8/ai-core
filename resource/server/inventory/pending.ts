import { caller, registerExport } from "@aicore8/lib/server";
import { isRecord, sleep } from "@aicore8/lib/shared";
import { mysql } from "@aicore8/mysql";
import { CORE } from "@aicore8/shared";
import { characterExists } from "../admin/players/repo";
import { toCharId } from "../characters/edit";
import { charIdOfCitizen } from "../characters/repo";
import { coreLog } from "../logs";
import { players } from "../player/registry";
import type { Tables } from "../tables";
import { inventory } from "./active";
import { amount, meta, name } from "./args";

/**
 * Items for a character who is not playing (WHIP whip_core `GiveOnLogin`, LGPL-3.0): a reward for an offline winner,
 * a refund owed. A loaded character gets the item at once (as `AddItem`); a stored one gets a row in
 * `ai_core_pending_items`, handed over a few seconds after their next load (the inventory loads with the character)
 * into their pockets while they can carry it; a row they cannot carry waits for the next load.
 */

type Row = Pick<
  Tables["ai_core_pending_items"],
  "id" | "item" | "count" | "metadata" | "reason" | "owner"
>;
type Result = "now" | "login" | false;

const citizenOf = (v: unknown): string | null =>
  typeof v === "string" && v.length > 0 && v.length <= 16 ? v : null;

async function charIdOf(target: unknown): Promise<number | null> {
  if (typeof target === "number") return players.get(target)?.charId ?? null;
  const citizenid = citizenOf(target);
  if (citizenid !== null) return charIdOfCitizen(citizenid);
  return isRecord(target) ? toCharId(target.charId) : null;
}

const known = (item: string) =>
  inventory.call(
    "GetItemDefinition",
    (a) => a.getItemDefinition(item),
    null,
  ) !== null;

const give = (
  source: number,
  item: string,
  count: number,
  metadata?: Record<string, unknown>,
) =>
  inventory.call(
    "AddItem",
    (a) => a.addItem(source, item, count, metadata, undefined),
    false,
  );

async function giveOnLogin(
  target: unknown,
  item: string,
  count: number,
  metadata: Record<string, unknown> | undefined,
  reason: string,
  owner: string,
): Promise<Result> {
  if (!known(item)) return false;
  const charId = await charIdOf(target);
  if (charId === null) return false;
  const loaded = players.byCharacter(charId);
  if (loaded) return give(loaded.source, item, count, metadata) ? "now" : false;
  if (!(await characterExists(charId))) return false;
  await mysql.insert(
    "INSERT INTO ai_core_pending_items (char_id, item, count, metadata, reason, owner) VALUES (?, ?, ?, ?, ?, ?)",
    [
      charId,
      item,
      count,
      metadata ? JSON.stringify(metadata) : null,
      reason,
      owner,
    ],
  );
  coreLog("items", `kept ${count} ${item} for character #${charId}`, {
    metadata: { charId, item, count, reason, owner },
  });
  return "login";
}

/**
 * Export `GiveOnLogin(target, item, count?, metadata?, reason?, done?)`: target is a server id, a citizenid or
 * `{ charId }`. `done` gets "now" (given), "login" (kept for the next load) or false (unknown item or character, or a
 * loaded player who cannot carry it).
 */
registerExport(
  "GiveOnLogin",
  (
    target: unknown,
    item: unknown,
    count?: unknown,
    metadata?: unknown,
    reason?: unknown,
    done?: unknown,
  ) => {
    const owner = caller();
    const i = name(item);
    const n = amount(count ?? 1);
    const reply = (value: Result) => {
      if (typeof done === "function") (done as (v: Result) => void)(value);
    };
    if (i === null || n === null) return reply(false);
    const why = typeof reason === "string" ? reason.slice(0, 120) : "";
    giveOnLogin(target, i, n, meta(metadata), why, owner).then(reply, (e) => {
      coreLog("items", `GiveOnLogin from ${owner} failed: ${String(e)}`, {
        level: "warn",
      });
      reply(false);
    });
  },
);

const handing = new Set<number>();

function parseMeta(text: string | null): Record<string, unknown> | undefined {
  if (!text) return undefined;
  try {
    const v: unknown = JSON.parse(text);
    return isRecord(v) ? v : undefined;
  } catch {
    return undefined;
  }
}

async function handOver(source: number, charId: number): Promise<void> {
  const rows = await mysql.query<Row[]>(
    "SELECT id, item, count, metadata, reason, owner FROM ai_core_pending_items WHERE char_id = ? ORDER BY id LIMIT 100",
    [charId],
  );
  if (rows.length === 0) return;
  await sleep(5000);
  for (const row of rows) {
    if (players.get(source)?.charId !== charId) return;
    const metadata = parseMeta(row.metadata);
    const fits = inventory.call(
      "CanCarryItem",
      (a) => a.canCarryItem(source, row.item, row.count, metadata),
      false,
    );
    if (!fits) continue;
    // The row goes first: a give can never be handed over twice.
    const removed = await mysql.update(
      "DELETE FROM ai_core_pending_items WHERE id = ?",
      [row.id],
    );
    if (!removed) continue;
    if (!give(source, row.item, row.count, metadata)) {
      // Not given after all: the row comes back for the next load.
      await mysql.insert(
        "INSERT INTO ai_core_pending_items (char_id, item, count, metadata, reason, owner) VALUES (?, ?, ?, ?, ?, ?)",
        [charId, row.item, row.count, row.metadata, row.reason, row.owner],
      );
      coreLog("items", `could not hand over ${row.count} ${row.item}`, {
        source,
        level: "warn",
        metadata: { charId, item: row.item, count: row.count },
      });
      continue;
    }
    coreLog("items", `handed over ${row.count} ${row.item} kept while away`, {
      source,
      metadata: { charId, reason: row.reason, owner: row.owner },
    });
  }
}

on(CORE.playerLoadedEvent, (source: number) => {
  const charId = players.get(source)?.charId;
  if (charId === undefined || handing.has(charId)) return;
  handing.add(charId);
  handOver(source, charId)
    .catch((e: unknown) =>
      coreLog("items", `pending items of #${charId}: ${String(e)}`, {
        level: "warn",
      }),
    )
    .finally(() => handing.delete(charId));
});
