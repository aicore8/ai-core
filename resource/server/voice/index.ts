import { hands } from "@aicore8/lib/server";
import { isRecord, num } from "@aicore8/lib/shared";
import {
  CORE,
  type ItemCountChange,
  type VoiceAdapter,
  type VoiceHooks,
  type VoicePlayer,
} from "@aicore8/shared";
import { guarded } from "common/adapter";
import { AdapterPicker } from "common/adapters";
import { panel } from "../content";
import { inventory } from "../inventory/active";
import { amount, name } from "../inventory/args";
import { log } from "../log";
import { medical } from "../medical";
import { players } from "../player/registry";
import type { Player } from "../player/player";
import { seedFromConvars } from "./convars";
import { VOICES } from "./registry";

const infoOf = (player: Player): VoicePlayer => ({
  name: player.fullName,
  jobs: player.jobs.all().map((m) => ({ name: m.job, grade: m.grade })),
  gangs: player.gangs.all().map((m) => ({ name: m.gang, grade: m.grade })),
  dutyJob: player.jobs.onDuty(),
});

/** The items the voice script made usable: the only count changes it reads. */
const voiceItems = new Set<string>();

const hooks: VoiceHooks = {
  // null for an item the inventory does not define: the voice script's item rule does not apply then.
  count: (source, item) =>
    inventory.call<number | null>(
      "GetItemCount",
      (a) =>
        a.getItemDefinition(item)
          ? a.getItemCount(source, item, undefined)
          : null,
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
  // The inventory keeps a handler for good: while no voice script runs, using the item does nothing and keeps it.
  registerUsable: (item, use) => {
    voiceItems.add(item);
    inventory.registerUsableItem(item, (source) => {
      if (!voices.active) return false;
      use(source);
      return undefined;
    });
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

/**
 * Spans the voice script already has (its own file) while the Frequencies tab is empty: taken into the panel once,
 * so locked frequencies stay locked. Deferred: a commit runs ai-core's panel delta, not during the first run.
 */
function importChannels(adapter: VoiceAdapter): boolean {
  if (Object.keys(panel.get("voiceChannels")).length > 0) return false;
  const found = guarded(
    adapter,
    "getChannels",
    (a) => a.getChannels(),
    {},
    log,
  );
  // The voice script reads a missing onDuty as on: written out so the panel shows the same.
  const entries = Object.entries(found).flatMap(([key, v]) =>
    isRecord(v) ? [[key, { ...v, onDuty: v.onDuty !== false }] as const] : [],
  );
  if (entries.length === 0) return false;
  setImmediate(() => {
    for (const [key, value] of entries)
      panel.commit("voiceChannels", key, value);
    log.info(
      `${entries.length} frequency ranges taken from ${adapter.resource} into the Frequencies tab`,
    );
  });
  return true;
}

/**
 * Hands everything over to a voice script that just started (or ai-core started while it ran). The players go before
 * the frequency spans: a span change re-checks every player's access, and one the voice script does not know yet
 * would lose a locked frequency.
 */
function handOver(adapter: VoiceAdapter): void {
  const run = (what: string, fn: (a: VoiceAdapter) => void) =>
    guarded(adapter, what, fn, undefined, log);
  voiceItems.clear();
  run("setHooks", (a) => a.setHooks(hooks));
  run("setCountReports", (a) => a.setCountReports(reportsCounts()));
  for (const player of players.all())
    run("setPlayer", (a) => a.setPlayer(player.source, infoOf(player)));
  run("setSettings", sendSettings);
  if (!importChannels(adapter)) run("setChannels", sendChannels);
}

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
  },
});

setImmediate(seedFromConvars);

panel.rule("voiceChannels", (_key, next) =>
  isRecord(next) && num(next.from, 0) > num(next.to, 0)
    ? "ADMIN_VOICE_ERR_CHANNEL_RANGE"
    : null,
);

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
