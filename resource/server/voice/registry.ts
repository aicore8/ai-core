import type { VoiceAdapter } from "@aicore8/shared";
import { tgiannVoice } from "./adapters/tgiann-voice";

/** Supported voice scripts in detection order; a new one = one adapter file and one line here. */
export const VOICES: readonly VoiceAdapter[] = [tgiannVoice];
