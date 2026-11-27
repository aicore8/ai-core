import { addCommand } from "@aicore8/lib/server";
import { createLogger } from "@aicore8/lib/shared";
import { mysql } from "@aicore8/mysql";
import { Locale } from "common";
import { conflicts } from "./connection/conflicts";

/**
 * Setup report, error ring and support bundle (WHIP whip_core setup_report.lua / error_tap.lua, LGPL-3.0):
 * `aicore_setup` prints what is set up wrong with the line that fixes it, `aicore_errors [count]` the last script
 * errors (server lines from the console, client errors from `clientErrors.ts`), `aicore_support` both plus the
 * versions in one block to paste into a support ticket. Console or ai-core admins only.
 */
const log = createLogger("ai-core:setup");

const RING = 200;
/** Lines kept after an error line from the same channel (the stack). */
const STACK_LINES = 4;
const ERROR =
  /SCRIPT ERROR|Error loading script|Couldn't start resource|Failed to load script/i;
// GTA / console colour codes.
// eslint-disable-next-line no-control-regex
const CODES = /\^[0-9]|\u001b\[[0-9;]*m/g;

interface Entry {
  at: number;
  channel: string;
  lines: string[];
}
/** Every line of our own reports starts with this, so the listener never reads quoted errors back in. */
const MARK = "» ";
/** Client errors keep their own smaller ring: hostile clients cannot push server errors out. */
const CLIENT_RING = 50;
const ring: Entry[] = [];
const clientRing: Entry[] = [];
let open: Entry | null = null;
let openLeft = 0;

function push(list: Entry[], max: number, entry: Entry): void {
  list.push(entry);
  if (list.length > max) list.shift();
}

/** A client error (from `clientErrors.ts`). */
export function noteClientError(resource: string, text: string): void {
  push(clientRing, CLIENT_RING, {
    at: Date.now(),
    channel: `client:${resource}`,
    lines: [text],
  });
}

RegisterConsoleListener((channel: string, message: string) => {
  // Only the head of a line is read: a script flooding huge lines costs nothing more.
  const head = message.slice(0, 600);
  if (head.includes(MARK) || head.includes("/clientErrors]")) return;
  if (open && openLeft > 0 && channel === open.channel) {
    // The stack follows at once; a line from later is not part of it.
    if (Date.now() - open.at > 1000) open = null;
    else {
      const text = head.replace(CODES, "").trim();
      if (text) open.lines.push(text.slice(0, 300));
      if (--openLeft === 0) open = null;
      return;
    }
  }
  if (!ERROR.test(head)) return;
  open = {
    at: Date.now(),
    channel,
    lines: [head.replace(CODES, "").trim().slice(0, 500)],
  };
  openLeft = STACK_LINES;
  push(ring, RING, open);
});

const started = (name: string) => {
  const state = GetResourceState(name);
  return state === "started" || state === "starting";
};

/** Problems with the line that fixes each; empty = nothing found. */
async function setupProblems(): Promise<string[]> {
  const out: string[] = [];
  if (GetConvar("onesync", "off") !== "on")
    out.push("OneSync is off: set onesync on (txAdmin: Settings > FXServer).");
  if (GetConvarInt("sv_enforceGameBuild", 0) === 0)
    out.push(
      "No game build is enforced: add `sv_enforceGameBuild 3751` to server.cfg.",
    );
  if (GetConvar("mysql_connection_string", "") === "")
    out.push(
      "mysql_connection_string is empty or unreadable: set it in server.cfg and give ai-* resources `add_convar_permission <resource> read mysql_connection_string`.",
    );
  else {
    const version = await Promise.race([
      mysql.scalar<string>("SELECT VERSION()").catch(() => null),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
    ]);
    if (!version)
      out.push(
        "The database does not answer: check that MariaDB / MySQL runs and the connection string.",
      );
    else if (!versionOk(version))
      out.push(`Database ${version}: AI Core needs MariaDB 11.4 or newer.`);
  }
  if (GetConvar("sv_stateBagStrictMode", "false") !== "true")
    out.push(
      "Clients may write state bags: add `setr sv_stateBagStrictMode true` (security.cfg).",
    );
  if (GetConvarInt("sv_scriptHookAllowed", 0) !== 0)
    out.push("ScriptHook is allowed: set sv_scriptHookAllowed 0.");
  if (GetConvar("sv_entityLockdown", "inactive") === "inactive")
    out.push(
      "Clients may create networked entities freely: add `set sv_entityLockdown relaxed` (security.cfg).",
    );
  for (const c of conflicts.list())
    out.push(
      `${c.remove} is installed next to ${c.keep}${c.running ? " and both run (players are refused)" : ""}: remove ${c.remove} and its ensure line.`,
    );
  if (!started("ai-mysql"))
    out.push(
      "ai-mysql is not running: third-party scripts that use oxmysql need it (ensure ai-mysql before them).",
    );
  return out;
}

function versionOk(version: string): boolean {
  const [major = 0, minor = 0] = version.split(/[.-]/).map((n) => Number(n));
  return (
    /mariadb/i.test(version) && (major > 11 || (major === 11 && minor >= 4))
  );
}

function aiVersions(): string[] {
  const out: string[] = [];
  for (let i = 0; i < GetNumResources(); i++) {
    const name = GetResourceByFindIndex(i);
    if (!name?.startsWith("ai-")) continue;
    out.push(
      `${name} ${GetResourceMetadata(name, "version", 0) || "?"} (${GetResourceState(name)})`,
    );
  }
  return out.sort();
}

function errorLines(count: number): string[] {
  return [...ring, ...clientRing]
    .sort((a, b) => a.at - b.at)
    .slice(-count)
    .flatMap((e) => [
      `${new Date(e.at).toISOString()} [${e.channel}] ${e.lines[0] ?? ""}`,
      ...e.lines.slice(1).map((l) => `    ${l}`),
    ]);
}

const print = (title: string, lines: string[]) =>
  log.info(
    [`---- ${title} ----`, ...(lines.length ? lines : ["(none)"])]
      .map((line) => MARK + line)
      .join("\n"),
  );

addCommand(
  "aicore_setup",
  { help: Locale("COMMAND_AICORE_SETUP"), restricted: true },
  () => void setupProblems().then((p) => print("setup report", p)),
);

addCommand(
  "aicore_errors",
  {
    help: Locale("COMMAND_AICORE_ERRORS"),
    restricted: true,
    params: [
      {
        name: "count",
        type: "number",
        help: Locale("COMMAND_P_COUNT"),
        optional: true,
      },
    ],
  },
  (_source, args) =>
    print(
      `last script errors (${ring.length} server, ${clientRing.length} client kept)`,
      errorLines(Math.min(RING, Math.max(1, args.count ?? 20))),
    ),
);

addCommand(
  "aicore_support",
  { help: Locale("COMMAND_AICORE_SUPPORT"), restricted: true },
  () =>
    void setupProblems().then((problems) =>
      print("AI Core support bundle", [
        `FXServer ${GetConvar("version", "?")}`,
        `onesync ${GetConvar("onesync", "off")}, game build ${GetConvarInt("sv_enforceGameBuild", 0)}`,
        "",
        "setup:",
        ...(problems.length ? problems : ["(no problems found)"]),
        "",
        "resources:",
        ...aiVersions(),
        "",
        "last errors:",
        ...errorLines(30),
      ]),
    ),
);
