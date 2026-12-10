import { callExport } from "@aicore8/lib/server";
import { isRecord } from "@aicore8/lib/shared";
import type { VoiceAdapter } from "@aicore8/shared";

const voice = (name: string, ...args: unknown[]) =>
  callExport("tgiann-voice", name, ...args);

/** tgiann-voice's framework bridge and config exports (its README, "Framework bridge" and "Config export"). */
export const tgiannVoice: VoiceAdapter & { readonly version: string } = {
  resource: "tgiann-voice",
  version: "1.0.0",
  setSettings: (settings) => {
    voice("setConfig", { settings });
  },
  setChannels: (channels) => {
    voice("setConfig", { channels });
  },
  getConfig: () => {
    const config = voice("getConfig");
    if (!isRecord(config) || !isRecord(config.settings))
      throw new Error("getConfig gave no settings");
    return {
      settings: config.settings,
      channels: isRecord(config.channels) ? config.channels : {},
    };
  },
  setPlayer: (source, info) => {
    voice("setPlayerInfo", source, info);
  },
  setHooks: (hooks) => {
    voice("setItemCounter", (source: number, item: string) =>
      hooks.count(source, item),
    );
    voice("setItemMover", (source: number, item: string, delta: number) =>
      hooks.move(source, item, delta),
    );
    voice("setHandsCheck", (source: number) => hooks.handsFree(source));
    voice("setUsableItemRegistrar", (item: string) =>
      hooks.registerUsable(item, (source) => voice("useItem", source, item)),
    );
  },
  setCountReports: (on) => {
    voice("setReportsItemCounts", on);
  },
  countChanged: (source, item, count) => {
    voice("itemCountChanged", source, item, count);
  },
};
