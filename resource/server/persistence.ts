import { every, onStop } from "@aicore8/lib/server";
import { saveCharacters } from "./characters/save";
import { settings } from "./content";
import { log } from "./log";
import { players } from "./player/registry";
import { sharedAccounts } from "./money/book";

/** Writes position and metadata of every online character (money and memberships are written as they change). */
export async function saveAll(): Promise<void> {
  await saveCharacters([...players.all()].map((player) => player.saveData()));
}

/** Resolves when every queued money and membership write is in the DB. */
async function drainWrites(): Promise<void> {
  await Promise.all([
    ...[...players.all()].map((player) => player.idle()),
    ...sharedAccounts.all().map((account) => account.idle()),
  ]);
}

function saveNow(why: string): Promise<boolean> {
  return saveAll()
    .then(drainWrites)
    .then(() => {
      log.info(`saved ${players.size} characters (${why})`);
      return true;
    })
    .catch((error: unknown) => {
      log.error(`save failed (${why})`, error);
      return false;
    });
}

every(settings.saveIntervalMinutes * 60_000, () => saveNow("interval"), {
  name: "save",
});

/**
 * txAdmin's stop / restart never stops resources: it kicks everyone, waits its Shutdown Notice Delay and kills the
 * process. The KVP says "started" until the save ends, so a kill that cut it short is told at the next start; a
 * scheduled restart's last warning (60 s or less) saves early. From WHIP's `server/lifecycle.lua` (LGPL-3.0).
 */
const SAVE_KVP = "aicore:lastShutdownSave";
/** The Shutdown Notice Delay below which the console warns (txAdmin's default is 5 s). */
const SAFE_DELAY_MS = 15_000;

on("txAdmin:events:serverShuttingDown", (data: unknown) => {
  const raw = (data as { delay?: unknown } | null)?.delay;
  const delay = typeof raw === "number" && raw > 0 ? raw : 5000;
  SetResourceKvp(SAVE_KVP, JSON.stringify({ state: "started", delay }));
  if (delay < SAFE_DELAY_MS)
    log.warn(
      `txAdmin kills the server ${delay / 1000} s from now; what is not saved by then is lost. Raise txAdmin > Settings > FXServer > Shutdown Notice Delay to ${SAFE_DELAY_MS / 1000} s.`,
    );
  const started = GetGameTimer();
  void saveNow("shutdown").then((ok) =>
    SetResourceKvp(
      SAVE_KVP,
      JSON.stringify({
        state: ok ? "done" : "failed",
        delay,
        took: GetGameTimer() - started,
      }),
    ),
  );
});

on("txAdmin:events:scheduledRestart", (data: unknown) => {
  const left = (data as { secondsRemaining?: unknown } | null)
    ?.secondsRemaining;
  if (typeof left === "number" && left <= 60)
    void saveNow("scheduled restart");
});

// The last shutdown's save, told once at start.
{
  const last = GetResourceKvpString(SAVE_KVP);
  DeleteResourceKvp(SAVE_KVP);
  try {
    const { state, delay, took } = (JSON.parse(last || "null") ?? {}) as {
      state?: string;
      delay?: number;
      took?: number;
    };
    if (state === "started")
      log.warn(
        `the last shutdown killed the server before ai-core finished saving (txAdmin gave ${(delay ?? 0) / 1000} s): changes from its last seconds may be lost. Raise the Shutdown Notice Delay.`,
      );
    else if (state === "failed")
      log.warn(
        "the last shutdown save failed (see the console from then): changes from just before it may be lost.",
      );
    else if (state === "done" && (took ?? 0) > (delay ?? 0) / 2)
      log.warn(
        `the last shutdown only just saved in time (${(took ?? 0) / 1000} of ${(delay ?? 0) / 1000} s). Raise the Shutdown Notice Delay.`,
      );
  } catch {
    // Nothing readable: nothing to tell.
  }
}

onStop(() => void saveNow("resource stop"));
