import { hands } from "@aicore8/lib/server";
import { isRecord, num } from "@aicore8/lib/shared";
import {
  CORE,
  type AdminPatch,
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

/** The Voice tab's settings: only the keys the panel owns, the voice script keeps the rest. */
function sendSettings(adapter: VoiceAdapter): void {
  const settings = panel.get("voice");
  adapter.setSettings(isRecord(settings) ? settings : {});
}

/** The Frequencies tab: every span (the voice script replaces them all). */
function sendChannels(adapter: VoiceAdapter): void {
  const channels = panel.get("voiceChannels");
  adapter.setChannels(isRecord(channels) ? channels : {});
}

const same = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** An edit through the panel's own checks (limits, the span rule); false when refused. */
const take = (patch: AdminPatch): boolean => panel.apply(0, patch).ok;

/**
 * The first time a voice script runs on this server, what it runs with (its own files and pma-voice's cfg convars)
 * comes into the panel: settings the panel still has at their default, and the spans when the Frequencies tab is
 * empty. Each value goes through the panel's checks; refused ones are logged and left out. Done once (`local.json`
 * `voiceImported`, this server only): the panel is the store from then on. False when the voice script could not be
 * read (nothing is sent then, the next hand-over tries again).
 */
function importOnce(adapter: VoiceAdapter): boolean {
  const local = panel.get("local");
  if (local.voiceImported === true) return true;
  const config = guarded(adapter, "getConfig", (a) => a.getConfig(), null, log);
  if (!config) return false;
  const current = panel.get("voice");
  const refused: string[] = [];
  let settingsTaken = 0;
  for (const [key, initial] of Object.entries(VOICE_DEFAULTS)) {
    if (!(key in config.settings) || !same(current[key], initial)) continue;
    const value = config.settings[key];
    if (same(value, initial)) continue;
    if (take({ file: "voice", action: "set", section: key, value }))
      settingsTaken++;
    else refused.push(key);
  }
  let spansTaken = 0;
  if (Object.keys(panel.get("voiceChannels")).length === 0)
    for (const [key, row] of Object.entries(config.channels)) {
      if (!isRecord(row)) continue;
      // The voice script reads a missing onDuty as on: written out so the panel shows the same.
      const record = { ...row, onDuty: row.onDuty !== false };
      if (
        take({
          file: "voiceChannels",
          action: "import",
          records: { [key]: record },
        })
      )
        spansTaken++;
      else refused.push(`span ${key}`);
    }
  panel.commit("local", undefined, { ...local, voiceImported: true });
  log.info(
    `took ${settingsTaken} voice settings and ${spansTaken} frequency ranges from ${adapter.resource} into the panel`,
  );
  if (refused.length > 0)
    log.warn(
      `${adapter.resource} values the panel refused, left out: ${refused.join(", ")}`,
    );
  return true;
}

/**
 * Hands everything over to a voice script that just started (or ai-core started while it ran): hooks, count reports,
 * every loaded character's info, then settings and spans.
 */
function handOver(adapter: VoiceAdapter): void {
  const run = (what: string, fn: (a: VoiceAdapter) => void) =>
    guarded(adapter, what, fn, undefined, log);
  releaseItems();
  run("setHooks", (a) => a.setHooks(hooks));
  run("setCountReports", (a) => a.setCountReports(reportsCounts()));
  for (const player of players.all())
    run("setPlayer", (a) => a.setPlayer(player.source, infoOf(player)));
  if (!importOnce(adapter)) return;
  run("setSettings", sendSettings);
  run("setChannels", sendChannels);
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

/** One send per tick and half: an import of many records changes the file once per record. */
const queued = { settings: false, channels: false };
function queue(half: keyof typeof queued): void {
  if (queued[half]) return;
  queued[half] = true;
  setImmediate(() => {
    queued[half] = false;
    if (half === "settings")
      voices.call("setSettings", sendSettings, undefined);
    else voices.call("setChannels", sendChannels, undefined);
  });
}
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
