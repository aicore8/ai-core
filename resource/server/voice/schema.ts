import { ACCESS_FIELDS, accessFields, spec } from "@aicore8/lib/shared";
import type {
  CardSpec,
  DataSpec,
  FileSpec,
  TabSpec,
  WidgetSpec,
} from "@aicore8/shared";

/**
 * `data/voice.json` and `data/voiceChannels.json` (ai-core's panel, `sync: "admin"`): the voice settings and frequency
 * spans ai-core sends to the voice script (`index.ts`); the voice script publishes them to the clients itself. Limits
 * and defaults follow the voice script's own settings file. No FiveM code here: the web preview imports the panel schema.
 */

const RANGE_MIN = 0.5;
const RANGE_MAX = 100;
const CHANNEL_MAX = 1_000_000;
const ANIM_SETS = ["shoulder", "chatter", "handheld", "custom"];

const bool: DataSpec = { type: "bool" };
const volume = spec.int(0, 100);

export const VOICE_DEFAULTS = {
  modes: [
    { label: "Whisper", distance: 1.5 },
    { label: "Normal", distance: 3 },
    { label: "Shouting", distance: 6 },
  ],
  defaultMode: 2,
  cycle: true,
  rangeFactor: 3,
  radio: true,
  radioVolume: 30,
  maxRadioChannels: 3,
  radioSubmix: true,
  micClicks: true,
  syncNames: false,
  radioItem: true,
  megaphone: true,
  megaphoneRange: 40,
  talkingFace: true,
  radioAnim: false,
  radioAnimSet: "shoulder",
  radioAnimDict: "random@arrests",
  radioAnimClip: "generic_radio_enter",
  radioAnimFlag: 49,
  radioAnimInVehicle: true,
  phone: true,
  phoneVolume: 60,
  phoneSubmix: true,
  clientCalls: false,
  speaker: true,
  speakerRadius: 3,
  speakerVolume: 60,
  speakerBidirectional: true,
} satisfies Record<string, unknown>;

export const VOICE_FILE: FileSpec = {
  kind: "settings",
  sync: "admin",
  sections: {
    modes: {
      type: "list",
      min: 1,
      max: 6,
      of: {
        type: "object",
        fields: {
          label: { type: "text", min: 1, max: 24 },
          distance: { type: "number", min: RANGE_MIN, max: RANGE_MAX },
        },
      },
    },
    defaultMode: spec.int(1, 6),
    cycle: bool,
    rangeFactor: { type: "number", min: 1, max: 5 },
    radio: bool,
    radioVolume: volume,
    maxRadioChannels: spec.int(1, 10),
    radioSubmix: bool,
    micClicks: bool,
    syncNames: bool,
    radioItem: bool,
    megaphone: bool,
    megaphoneRange: { type: "number", min: 10, max: 100 },
    talkingFace: bool,
    radioAnim: bool,
    radioAnimSet: { type: "enum", values: ANIM_SETS },
    radioAnimDict: { type: "text", min: 1, max: 64 },
    radioAnimClip: { type: "text", min: 1, max: 64 },
    radioAnimFlag: spec.int(0, 1023),
    radioAnimInVehicle: bool,
    phone: bool,
    phoneVolume: volume,
    phoneSubmix: bool,
    clientCalls: bool,
    speaker: bool,
    speakerRadius: { type: "number", min: 0.5, max: 15 },
    speakerVolume: volume,
    speakerBidirectional: bool,
  },
  defaults: VOICE_DEFAULTS,
};

export const VOICE_CHANNELS_FILE: FileSpec = {
  kind: "records",
  sync: "admin",
  labelPath: "label",
  newRecord: { from: 1, to: 10, jobs: ["police"], onDuty: true, anim: "" },
  sections: {
    label: { type: "text", min: 1, max: 48 },
    from: { type: "number", min: 0.01, max: CHANNEL_MAX },
    to: { type: "number", min: 0.01, max: CHANNEL_MAX },
    ...ACCESS_FIELDS,
    anim: { type: "enum", values: ["", "none", ...ANIM_SETS], optional: true },
  },
};

/** A 0-100 % number field. */
const pct = (path: string, label: string): WidgetSpec => ({
  widget: "number",
  path,
  label,
  hint: "ADMIN_VOICE_H_VOLUME",
  min: 0,
  max: 100,
  unit: "%",
});

const animOptions = [
  { value: "shoulder", label: "ADMIN_VOICE_O_ANIM_SHOULDER" },
  { value: "chatter", label: "ADMIN_VOICE_O_ANIM_CHATTER" },
  { value: "handheld", label: "ADMIN_VOICE_O_ANIM_HANDHELD" },
  { value: "custom", label: "ADMIN_VOICE_O_ANIM_CUSTOM" },
];

const rangesCard: CardSpec = {
  icon: "microphone",
  title: "ADMIN_VOICE_C_RANGES",
  desc: "ADMIN_VOICE_C_RANGES_DESC",
  fields: [
    {
      widget: "list",
      path: "modes",
      label: "ADMIN_VOICE_F_MODES",
      addLabel: "ADMIN_VOICE_ADD_MODE",
      rowLabel: "ADMIN_VOICE_ROW_MODE",
      max: 6,
      newRow: { label: "Far", distance: 10 },
      rows: [
        {
          widget: "text",
          path: "label",
          label: "ADMIN_VOICE_F_MODE_LABEL",
          placeholder: "ADMIN_VOICE_P_MODE_LABEL",
        },
        {
          widget: "number",
          path: "distance",
          label: "ADMIN_VOICE_F_MODE_DISTANCE",
          hint: "ADMIN_VOICE_H_MODE_DISTANCE",
          min: RANGE_MIN,
          max: RANGE_MAX,
          step: 0.5,
          unit: "m",
        },
      ],
    },
    {
      widget: "number",
      path: "defaultMode",
      label: "ADMIN_VOICE_F_DEFAULT_MODE",
      hint: "ADMIN_VOICE_H_DEFAULT_MODE",
      min: 1,
      max: 6,
    },
    {
      widget: "switch",
      path: "cycle",
      label: "ADMIN_VOICE_F_CYCLE",
      hint: "ADMIN_VOICE_H_CYCLE",
    },
    {
      widget: "number",
      path: "rangeFactor",
      label: "ADMIN_VOICE_F_RANGE_FACTOR",
      hint: "ADMIN_VOICE_H_RANGE_FACTOR",
      min: 1,
      max: 5,
      step: 0.5,
      unit: "x",
    },
  ],
};

const radioCard: CardSpec = {
  icon: "comments",
  title: "ADMIN_VOICE_C_RADIO",
  desc: "ADMIN_VOICE_C_RADIO_DESC",
  fields: [
    { widget: "switch", path: "radio", label: "ADMIN_VOICE_F_RADIO" },
    pct("radioVolume", "ADMIN_VOICE_F_RADIO_VOLUME"),
    {
      widget: "number",
      path: "maxRadioChannels",
      label: "ADMIN_VOICE_F_MAX_CHANNELS",
      hint: "ADMIN_VOICE_H_MAX_CHANNELS",
      min: 1,
      max: 10,
    },
    {
      widget: "switch",
      path: "radioSubmix",
      label: "ADMIN_VOICE_F_RADIO_SUBMIX",
      hint: "ADMIN_VOICE_H_SUBMIX",
    },
    {
      widget: "switch",
      path: "micClicks",
      label: "ADMIN_VOICE_F_MIC_CLICKS",
      hint: "ADMIN_VOICE_H_MIC_CLICKS",
    },
    {
      widget: "switch",
      path: "syncNames",
      label: "ADMIN_VOICE_F_SYNC_NAMES",
      hint: "ADMIN_VOICE_H_SYNC_NAMES",
    },
    {
      widget: "switch",
      path: "radioItem",
      label: "ADMIN_VOICE_F_RADIO_ITEM",
      hint: "ADMIN_VOICE_H_RADIO_ITEM",
    },
  ],
};

const megaphoneCard: CardSpec = {
  icon: "microphone",
  title: "ADMIN_VOICE_C_MEGAPHONE",
  desc: "ADMIN_VOICE_C_MEGAPHONE_DESC",
  fields: [
    {
      widget: "switch",
      path: "megaphone",
      label: "ADMIN_VOICE_F_MEGAPHONE",
      hint: "ADMIN_VOICE_H_MEGAPHONE",
    },
    {
      widget: "number",
      path: "megaphoneRange",
      label: "ADMIN_VOICE_F_MEGAPHONE_RANGE",
      min: 10,
      max: 100,
      unit: "m",
      showIf: { path: "megaphone", values: [true] },
    },
    {
      widget: "switch",
      path: "talkingFace",
      label: "ADMIN_VOICE_F_TALKING_FACE",
      hint: "ADMIN_VOICE_H_TALKING_FACE",
    },
  ],
};

const animCard: CardSpec = {
  icon: "comments",
  title: "ADMIN_VOICE_C_ANIM",
  desc: "ADMIN_VOICE_C_ANIM_DESC",
  fields: [
    {
      widget: "switch",
      path: "radioAnim",
      label: "ADMIN_VOICE_F_RADIO_ANIM",
      hint: "ADMIN_VOICE_H_RADIO_ANIM",
    },
    {
      widget: "select",
      path: "radioAnimSet",
      label: "ADMIN_VOICE_F_ANIM_SET",
      hint: "ADMIN_VOICE_H_ANIM_SET",
      options: animOptions,
    },
    {
      widget: "text",
      path: "radioAnimDict",
      label: "ADMIN_VOICE_F_ANIM_DICT",
      placeholder: "ADMIN_VOICE_P_ANIM_DICT",
      showIf: { path: "radioAnimSet", values: ["custom"] },
    },
    {
      widget: "text",
      path: "radioAnimClip",
      label: "ADMIN_VOICE_F_ANIM_CLIP",
      placeholder: "ADMIN_VOICE_P_ANIM_CLIP",
      showIf: { path: "radioAnimSet", values: ["custom"] },
    },
    {
      widget: "number",
      path: "radioAnimFlag",
      label: "ADMIN_VOICE_F_ANIM_FLAG",
      hint: "ADMIN_VOICE_H_ANIM_FLAG",
      min: 0,
      max: 1023,
      showIf: { path: "radioAnimSet", values: ["custom"] },
    },
    {
      widget: "switch",
      path: "radioAnimInVehicle",
      label: "ADMIN_VOICE_F_RADIO_ANIM_VEHICLE",
    },
  ],
};

const phoneCard: CardSpec = {
  icon: "comments",
  title: "ADMIN_VOICE_C_PHONE",
  desc: "ADMIN_VOICE_C_PHONE_DESC",
  fields: [
    { widget: "switch", path: "phone", label: "ADMIN_VOICE_F_PHONE" },
    pct("phoneVolume", "ADMIN_VOICE_F_PHONE_VOLUME"),
    {
      widget: "switch",
      path: "phoneSubmix",
      label: "ADMIN_VOICE_F_PHONE_SUBMIX",
      hint: "ADMIN_VOICE_H_PHONE_SUBMIX",
    },
    {
      widget: "switch",
      path: "clientCalls",
      label: "ADMIN_VOICE_F_CLIENT_CALLS",
      hint: "ADMIN_VOICE_H_CLIENT_CALLS",
    },
    {
      widget: "switch",
      path: "speaker",
      label: "ADMIN_VOICE_F_SPEAKER",
      hint: "ADMIN_VOICE_H_SPEAKER",
    },
    {
      widget: "number",
      path: "speakerRadius",
      label: "ADMIN_VOICE_F_SPEAKER_RADIUS",
      hint: "ADMIN_VOICE_H_SPEAKER_RADIUS",
      min: 0.5,
      max: 15,
      step: 0.5,
      unit: "m",
    },
    pct("speakerVolume", "ADMIN_VOICE_F_SPEAKER_VOLUME"),
    {
      widget: "switch",
      path: "speakerBidirectional",
      label: "ADMIN_VOICE_F_SPEAKER_TWO_WAY",
      hint: "ADMIN_VOICE_H_SPEAKER_TWO_WAY",
    },
  ],
};

/** The Voice tab of ai-core's panel. */
export const VOICE_TAB: TabSpec = {
  id: "voice",
  file: "voice",
  icon: "microphone",
  label: "ADMIN_TAB_VOICE",
  desc: "ADMIN_TAB_VOICE_DESC",
  cards: [rangesCard, radioCard, megaphoneCard, animCard, phoneCard],
};

/** The Frequencies tab of ai-core's panel. */
export const VOICE_CHANNELS_TAB: TabSpec = {
  id: "voiceChannels",
  file: "voiceChannels",
  icon: "lock",
  label: "ADMIN_TAB_VOICE_CHANNELS",
  desc: "ADMIN_TAB_VOICE_CHANNELS_DESC",
  listSub: "jobs",
  createLabel: "ADMIN_VOICE_NEW_CHANNEL",
  deleteLabel: "ADMIN_VOICE_DELETE_CHANNEL",
  cards: [
    {
      icon: "lock",
      title: "ADMIN_VOICE_C_CHANNEL",
      desc: "ADMIN_VOICE_C_CHANNEL_DESC",
      fields: [
        {
          widget: "text",
          path: "label",
          label: "ADMIN_VOICE_F_CHANNEL_NAME",
          placeholder: "ADMIN_VOICE_P_CHANNEL_NAME",
        },
        {
          widget: "number",
          path: "from",
          label: "ADMIN_VOICE_F_CHANNEL_FROM",
          hint: "ADMIN_VOICE_H_CHANNEL_RANGE",
          min: 0.01,
          max: CHANNEL_MAX,
          step: 0.01,
        },
        {
          widget: "number",
          path: "to",
          label: "ADMIN_VOICE_F_CHANNEL_TO",
          hint: "ADMIN_VOICE_H_CHANNEL_RANGE",
          min: 0.01,
          max: CHANNEL_MAX,
          step: 0.01,
        },
        ...accessFields(),
        {
          widget: "select",
          path: "anim",
          label: "ADMIN_VOICE_F_CHANNEL_ANIM",
          hint: "ADMIN_VOICE_H_CHANNEL_ANIM",
          options: [
            { value: "", label: "ADMIN_VOICE_O_ANIM_DEFAULT" },
            { value: "none", label: "ADMIN_VOICE_O_ANIM_NONE" },
            ...animOptions,
          ],
        },
      ],
    },
  ],
};
