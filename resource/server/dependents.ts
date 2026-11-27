import { sleep } from "@aicore8/lib/shared";
import { databaseReady } from "./database";
import { log } from "./log";

/**
 * Resources whose manifest depends on ai-core are stopped by FiveM when ai-core stops, and nothing starts them
 * again: a `restart ai-core` left every ai-* script stopped. ai-core writes down the ones that stopped with it (the
 * same moment as its own stop) and, on its next start, once its database is ready and its client has had a moment
 * to come up in every game, starts each of them that is still stopped. A cold start is server.cfg's job; a resource
 * stopped by hand earlier is not on the list. Ported from WHIP's `server/satellites_back.lua` (LGPL-3.0).
 */
const KVP = "aicore:dependentsStopped";
/** Stopped this close before ai-core: it went with ai-core. */
const SAME_MOMENT_MS = 1000;
/** A list older than this is not this restart's. */
const FRESH_S = 300;
/** The server process is younger than this: a cold start. */
const COLD_START_MS = 90_000;
/** ai-core's client starts in every game before its dependents do. */
const CLIENT_GRACE_MS = 3000;

const SELF = GetCurrentResourceName();
/** Every resource's last stop (bounded by the resource count). */
const stoppedAt = new Map<string, number>();

/** `dependency` / `dependencies { }` in a manifest: FiveM files the plural as `dependencie`. */
function dependencies(resource: string): string[] {
  const out: string[] = [];
  for (const key of ["dependency", "dependencie"])
    for (let i = 0; i < GetNumResourceMetadata(resource, key); i++) {
      const name = GetResourceMetadata(resource, key, i);
      if (name) out.push(name);
    }
  return out;
}

/**
 * What stopped with ai-core: resources that stopped in the same moment and depend on ai-core, on a name it
 * `provide`s (qb-core, es_extended, ...), or on another resource of the list or a name that one provides
 * (X → ai-inventory → ai-core, Y → ox_inventory).
 */
function wentWithCore(now: number): string[] {
  const reached = new Set<string>();
  /** A resource and every name it `provide`s (ai-inventory → ox_inventory, ai-voice → pma-voice). */
  const reach = (resource: string) => {
    reached.add(resource);
    for (let i = 0; i < GetNumResourceMetadata(resource, "provide"); i++) {
      const name = GetResourceMetadata(resource, "provide", i);
      if (name) reached.add(name);
    }
  };
  reach(SELF);
  const candidates = [...stoppedAt]
    .filter(([, at]) => now - at <= SAME_MOMENT_MS)
    .map(([name]) => ({ name, deps: dependencies(name) }));
  const out: string[] = [];
  for (let grew = true; grew;) {
    grew = false;
    for (const c of candidates)
      if (!reached.has(c.name) && c.deps.some((d) => reached.has(d))) {
        reach(c.name);
        out.push(c.name);
        grew = true;
      }
  }
  return out.sort();
}

on("onResourceStop", (resource: string) => {
  if (resource !== SELF) {
    stoppedAt.set(resource, GetGameTimer());
    return;
  }
  const list = wentWithCore(GetGameTimer());
  if (list.length === 0) DeleteResourceKvp(KVP);
  else
    SetResourceKvp(
      KVP,
      JSON.stringify({ at: Math.floor(Date.now() / 1000), list }),
    );
});

async function bringBack(): Promise<void> {
  const saved = GetResourceKvpString(KVP);
  if (!saved) return;
  DeleteResourceKvp(KVP);
  let record: { at?: unknown; list?: unknown };
  try {
    record = JSON.parse(saved) as typeof record;
  } catch {
    return;
  }
  if (!Array.isArray(record.list)) return;
  if (Date.now() / 1000 - Number(record.at ?? 0) > FRESH_S) return;
  const list = record.list.filter((r): r is string => typeof r === "string");
  if (GetGameTimer() < COLD_START_MS) {
    const still = list.filter((r) => GetResourceState(r) === "stopped");
    if (still.length)
      log.info(
        `not starting again what stopped with ai-core (${still.join(", ")}): the server started under ${COLD_START_MS / 1000} s ago, so server.cfg starts them. After a restart by hand, start them yourself.`,
      );
    return;
  }
  await databaseReady;
  await sleep(CLIENT_GRACE_MS);
  const back = list.filter(
    (r) => GetResourceState(r) === "stopped" && StartResource(r),
  );
  if (back.length)
    log.info(`started again what stopped with ai-core: ${back.join(", ")}`);
}
void bringBack();
