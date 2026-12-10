import { hands } from "@aicore8/lib/server";
import { isRecord, num } from "@aicore8/lib/shared";
import {
  CORE,
  type ItemCountChange,
  type UsableItemHandler,
  type VoiceAdapter,
  type VoiceHooks,
  type VoicePlayer,
} from "@aicore8/shared";
import { guarded } from "common/adapter";
import { AdapterPicker } from "common/adapters";
import { panel } from "../content";
import { inventory, itemDefined } from "../inventory/active";
import { amount, name } from "../inventory/args";
import { log } from "../log";
import { medical } from "../medical";
import { players } from "../player/registry";
import type { Player } from "../player/player";
import { VOICES } from "./registry";
import { VOICE_DEFAULTS } from "./schema";

const infoOf = (player: Player): VoicePlayer => ({
  name: player.fullName,
  jobs: player.jobs.all().map((m) => ({ name: m.job, grade: m.grade })),
  gangs: player.gangs.all().map((m) => ({ name: m.gang, grade: m.grade })),
  dutyJob: player.jobs.onDuty(),
});

/** The items the running voice script made usable, with ai-core's handler: the only count changes it reads. */
const voiceItems = new Map<string, UsableItemHandler>();

/** Takes back the voice items' handlers: using one then does nothing and keeps it, until a voice script registers it. */
function releaseItems(): void {
  for (const [item, handler] of voiceItems)
    inventory.unregisterUsableItem(item, handler);
  voiceItems.clear();
}

const hooks: VoiceHooks = {
  // null for an item the inventory does not define (the voice script's item rule does not apply then); an inventory
  // that gives no definitions is asked for the count.
  count: (source, item) =>
    itemDefined(item) === false
      ? null
      : inventory.call<number | null>(
          "GetItemCount",
          (a) => a.getItemCount(source, item, undefined),
          null,
        ),
  move: (source, item, delta) => {
    const [i, n] = [name(item), amount(Math.abs(delta))];
    if (i === null || n === null || delta === 0) return false;
    return inventory.call(
      delta > 0 ? "AddItem" : "RemoveItem",
      (a) =>
        delta > 0
          ? a.addItem(source, i, n, undefined, undefined)
          : a.removeItem(source, i, n, undefined, undefined),
      false,
    );
  },
  registerUsable: (item, use) => {
    const handler: UsableItemHandler = (source) => {
      use(source);
      return undefined;
    };
    voiceItems.set(item, handler);
    inventory.registerUsableItem(item, handler);
  },
  handsFree: (source) =>
    hands.free(source) &&
    !medical.call("isDead", (a) => a.isDead(source), false),
};

const reportsCounts = () => inventory.active?.onCount !== undefined;

const same = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

type Half = "settings" | "channels";

/** What each half last sent to the running voice script (JSON): a queued send of the same data is skipped. */
const lastSent: Record<Half, string> = { settings: "", channels: "" };

/**
 * Sends a half: the Voice tab's settings (only the keys the panel owns, the voice script keeps the rest) or every span
 * of the Frequencies tab (the voice script replaces them all). `force` sends even what it sent last (a hand-over).
 */
function send(adapter: VoiceAdapter, half: Half, force: boolean): void {
  const data = panel.get(half === "settings" ? "voice" : "voiceChannels");
  const value = isRecord(data) ? data : {};
  const json = JSON.stringify(value);
  if (!force && json === lastSent[half]) return;
  if (half === "settings") adapter.setSettings(value);
  else adapter.setChannels(value);
  lastSent[half] = json;
}
type VoiceConfig = ReturnType<VoiceAdapter["getConfig"]>;

/** `local.json` markers: the half's first import went through, the panel is its store from then on. */
const MARKER = {
  settings: "voiceSettingsImported",
  channels: "voiceChannelsImported",
} as const;
const owns = (half: Half): boolean => panel.get("local")[MARKER[half]] === true;
function mark(half: Half): void {
  const local = panel.get("local");
  panel.commit("local", undefined, { ...local, [MARKER[half]]: true });
}

/**
 * The voice script's settings the panel still has at their default come into the panel through its checks; a refused
 * value is logged and the panel's default stays.
 */
function importSettings(adapter: VoiceAdapter, config: VoiceConfig): void {
  const current = panel.get("voice");
  const refused: string[] = [];
  let taken = 0;
  for (const [key, initial] of Object.entries(VOICE_DEFAULTS)) {
    if (!(key in config.settings) || !same(current[key], initial)) continue;
    const value = config.settings[key];
    if (same(value, initial)) continue;
    const result = panel.apply(0, {
      file: "voice",
      action: "set",
      section: key,
      value,
    });
    if (result.ok) taken++;
    else refused.push(key);
  }
  mark("settings");
  log.info(
    `took ${taken} voice settings from ${adapter.resource} into the panel`,
  );
  if (refused.length > 0)
    log.warn(
      `${adapter.resource} settings outside the panel's limits, the panel's defaults stay: ${refused.join(", ")}`,
    );
}

const overlaps = (
  a: Record<string, unknown>,
  b: Record<string, unknown>,
): boolean => num(a.from, 0) <= num(b.to, 0) && num(b.from, 0) <= num(a.to, 0);

/** The fields that decide who may join a span; job and gang lists compare as sets. */
const ACCESS_KEYS = ["from", "to", "jobs", "gangs", "onDuty"] as const;
const accessValue = (value: unknown): unknown =>
  Array.isArray(value) ? [...value].map(String).sort() : value;

/**
 * A span as the voice script enforces it, every access field written out (the panel would fill a missing one from its
 * new-record template, police only), or why the panel cannot hold it. Null for a span the voice script ignores too.
 */
function spanRecord(
  key: string,
  row: Record<string, unknown>,
): Record<string, unknown> | string | null {
  if (num(row.from, 0) > num(row.to, 0)) return null;
  // The panel has no minimum grades: taking such a span would let every grade in.
  if (isRecord(row.grades) && Object.keys(row.grades).length > 0)
    return "minimum grades";
  const label = typeof row.label === "string" ? row.label.slice(0, 48) : "";
  return {
    label: label !== "" ? label : key,
    from: row.from,
    to: row.to,
    jobs: Array.isArray(row.jobs) ? row.jobs : [],
    gangs: Array.isArray(row.gangs) ? row.gangs : [],
    onDuty: row.onDuty !== false,
    anim: typeof row.anim === "string" ? row.anim : "",
  };
}

/**
 * Why a voice span cannot join the panel's spans, or null: a key the panel has with other access (the panel's would
 * win), or a range over one of the panel's spans (the voice script takes the first span that covers a channel, so the
 * panel's could open it).
 */
function clash(
  key: string,
  record: Record<string, unknown>,
  panelSpans: Record<string, unknown>,
): string | null {
  const own = panelSpans[key];
  if (isRecord(own))
    return ACCESS_KEYS.every((k) =>
      same(accessValue(own[k]), accessValue(record[k])),
    )
      ? null
      : "differs from the panel's span of that key";
  for (const [other, span] of Object.entries(panelSpans))
    if (isRecord(span) && overlaps(record, span))
      return `overlaps the panel's span ${other}`;
  return null;
}

/**
 * The voice script's spans the panel lacks come into the Frequencies tab, all or none: a span the panel would refuse
 * (an unknown job or gang, a key it cannot hold, a clash with the panel's own spans) keeps the voice script on its own
 * spans, since dropping it would open its frequencies to everyone. False then; logged with each reason on every
 * hand-over until it is fixed.
 */
function importChannels(adapter: VoiceAdapter, config: VoiceConfig): boolean {
  const panelSpans = panel.get("voiceChannels");
  const records: Record<string, Record<string, unknown>> = {};
  const refused: string[] = [];
  for (const [key, row] of Object.entries(config.channels)) {
    if (!isRecord(row)) continue;
    const record = spanRecord(key, row);
    if (record === null) continue;
    if (typeof record === "string") {
      refused.push(`${key} (${record})`);
      continue;
    }
    const error =
      clash(key, record, panelSpans) ??
      (key in panelSpans
        ? null
        : panel.check({
            file: "voiceChannels",
            action: "import",
            records: { [key]: record },
          }));
    if (error) refused.push(`${key} (${error})`);
    else if (!(key in panelSpans)) records[key] = record;
  }
  const count = Object.keys(records).length;
  if (refused.length === 0 && count > 0) {
    const result = panel.apply(0, {
      file: "voiceChannels",
      action: "import",
      records,
    });
    if (!result.ok) refused.push(`all (${result.error})`);
  }
  if (refused.length > 0) {
    log.warn(
      `${adapter.resource} keeps its own frequency ranges, the panel cannot take: ${refused.join(", ")}. Fix them in ${adapter.resource} or in the Frequencies tab (or add the jobs and gangs) and restart it; the Frequencies tab is not sent until then`,
    );
    return false;
  }
  mark("channels");
  log.info(
    `took ${count} frequency ranges from ${adapter.resource} into the panel`,
  );
  return true;
}

/** One send per tick and half (an import changes the file once per record); a half the panel does not own yet waits. */
const queued = { settings: false, channels: false };
function queue(half: Half): void {
  if (queued[half]) return;
  queued[half] = true;
  setImmediate(() => {
    queued[half] = false;
    if (!owns(half)) return;
    voices.call(
      half === "settings" ? "setSettings" : "setChannels",
      (a) => send(a, half, false),
      undefined,
    );
  });
}

/**
 * Hands everything over to a voice script that just started (or ai-core started while it ran): hooks, count reports,
 * settings and spans, then every loaded character's info (a report is decided on the spans it will run with). The
 * first time a voice script runs on this server, what it runs with (its files and pma-voice's cfg convars) comes into
 * the panel first; while that cannot be done, nothing of that half is sent (sending the panel would replace what it
 * enforces).
 */
function handOver(adapter: VoiceAdapter): void {
  const run = (what: string, fn: (a: VoiceAdapter) => void) =>
    guarded(adapter, what, fn, undefined, log);
  releaseItems();
  run("setHooks", (a) => a.setHooks(hooks));
  run("setCountReports", (a) => a.setCountReports(reportsCounts()));
  const config =
    owns("settings") && owns("channels")
      ? null
      : guarded(adapter, "getConfig", (a) => a.getConfig(), null, log);
  if (config && !owns("settings")) importSettings(adapter, config);
  if (config && !owns("channels")) importChannels(adapter, config);
  if (owns("settings")) run("setSettings", (a) => send(a, "settings", true));
  if (owns("channels")) run("setChannels", (a) => send(a, "channels", true));
  for (const player of players.all())
    run("setPlayer", (a) => a.setPlayer(player.source, infoOf(player)));
}

// Before the picker: the first hand-over's import goes through this rule.
panel.rule("voiceChannels", (_key, next) =>
  isRecord(next) && num(next.from, 0) > num(next.to, 0)
    ? "ADMIN_VOICE_ERR_CHANNEL_RANGE"
    : null,
);

/**
 * ai-core's voice layer: the running voice script gets its settings from ai-core's panel (Voice and Frequencies tabs),
 * every loaded character's jobs, gangs and duty, and ai-core's inventory and hands checks. Everything it was given
 * belongs to its running copy, so a start or restart of either side hands it all over again.
 */
const voices = new AdapterPicker({
  category: "voice",
  adapters: VOICES,
  log,
  // Runs inside the constructor too, before `voices` exists: work on the adapter it gets.
  onSwitch: (next) => {
    if (next) handOver(next);
    else releaseItems();
  },
});

panel.onChange("voice", () => queue("settings"));
panel.onChange("voiceChannels", () => queue("channels"));

/** Sends a loaded player's info again after a load or a membership change. */
function report(source: number): void {
  if (!voices.active) return;
  const player = players.get(source);
  if (player)
    voices.call(
      "setPlayer",
      (a) => a.setPlayer(source, infoOf(player)),
      undefined,
    );
}

on(CORE.playerLoadedEvent, report);
on(CORE.jobsChangedEvent, report);
on(CORE.gangsChangedEvent, report);
on(CORE.dutyChangedEvent, report);
on(CORE.playerUnloadedEvent, (source: number) =>
  voices.call("setPlayer", (a) => a.setPlayer(source, null), undefined),
);

on(CORE.itemCountEvent, (source: number, changes: ItemCountChange[]) => {
  if (!voices.active) return;
  for (const [item, count] of changes)
    if (voiceItems.has(item))
      voices.call(
        "countChanged",
        (a) => a.countChanged(source, item, count),
        undefined,
      );
});
on(CORE.inventoryChangedEvent, () =>
  voices.call(
    "setCountReports",
    (a) => a.setCountReports(reportsCounts()),
    undefined,
  ),
);
