import { every } from "@aicore8/lib/server";
import { players } from "../player/registry";
import { stressRelief } from "../stress";
import { needsSettings, needsStore, type MetaNeed } from "./store";

/**
 * A minute of play for every loaded character: hunger and thirst drop by the panel's rates, stress fades by the
 * active HUD's relief. One pass a second over the loaded players takes the slice whose server id falls on that second
 * (60 slices), so the metadata writes of a full server spread over the minute instead of one frame.
 */
class NeedsDecay {
  private slice = 0;

  pass(): void {
    const slice = this.slice;
    this.slice = (slice + 1) % 60;
    const { decay } = needsSettings.value;
    let relief: number | undefined;
    for (const player of players.all()) {
      if (player.source % 60 !== slice) continue;
      // Asked once per pass, only when the slice has someone.
      relief ??= stressRelief();
      // One patch per player for everything this minute changed.
      const change: Partial<Record<MetaNeed, number>> = {};
      if (decay.enabled) {
        change.hunger = -decay.hunger;
        change.thirst = -decay.thirst;
      }
      if (relief > 0) change.stress = -relief;
      needsStore.apply(player, change);
    }
  }
}

const decay = new NeedsDecay();
every(1000, () => decay.pass(), { name: "needs" });
