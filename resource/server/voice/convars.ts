import { panel } from "../content";
import { log } from "../log";
import { VOICE_DEFAULTS } from "./schema";

type Key = keyof typeof VOICE_DEFAULTS;

function int(raw: string): number | undefined {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 6 ? n : undefined;
}

function flag(raw: string): boolean {
  return raw === "1" || raw === "true";
}

/** pma-voice took 0-100; a float like 0.3 (old pma) means 30. */
function volume(raw: string): number | undefined {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.round(Math.min(100, n <= 1 && raw.includes(".") ? n * 100 : n));
}

/** pma-voice's cfg convars and the Voice tab setting each one seeds. */
const CONVARS: Array<{
  name: string;
  keys: Key[];
  read: (raw: string) => unknown;
}> = [
  { name: "voice_defaultVoiceMode", keys: ["defaultMode"], read: int },
  { name: "voice_enableProximityCycle", keys: ["cycle"], read: flag },
  { name: "voice_enableRadios", keys: ["radio"], read: flag },
  { name: "voice_enablePhones", keys: ["phone"], read: flag },
  { name: "voice_defaultRadioVolume", keys: ["radioVolume"], read: volume },
  { name: "voice_defaultPhoneVolume", keys: ["phoneVolume"], read: volume },
  { name: "voice_defaultCallVolume", keys: ["phoneVolume"], read: volume },
  {
    name: "voice_enableSubmix",
    keys: ["radioSubmix", "phoneSubmix"],
    read: flag,
  },
  { name: "voice_enableRadioAnim", keys: ["radioAnim"], read: flag },
  {
    name: "voice_disableVehicleRadioAnim",
    keys: ["radioAnimInVehicle"],
    read: (raw) => !flag(raw),
  },
  { name: "voice_syncPlayerNames", keys: ["syncNames"], read: flag },
];

const same = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * pma-voice's convars from the cfg files seed the Voice tab: a convar that is set replaces a setting still at its
 * default and is written into the panel, so the panel wins from then on (the voice script's own convar reading is
 * overwritten by every settings push).
 */
export function seedFromConvars(): void {
  const settings = panel.get("voice");
  for (const convar of CONVARS) {
    const raw = GetConvar(convar.name, "");
    if (raw === "") continue;
    const value = convar.read(raw);
    if (value === undefined) {
      log.warn(`${convar.name} "${raw}" is not a valid value, ignored`);
      continue;
    }
    for (const key of convar.keys) {
      if (!same(settings[key], VOICE_DEFAULTS[key])) continue;
      if (same(value, VOICE_DEFAULTS[key])) continue;
      panel.commit("voice", key, value);
      log.info(`voice ${key} set from the cfg convar ${convar.name} (${raw})`);
    }
  }
}
