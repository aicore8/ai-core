import {
  addCommand,
  ByResource,
  caller,
  Cooldowns,
  hands,
  notify,
  onClientCallback,
  registerExport,
} from "@aicore8/lib/server";
import { fail } from "@aicore8/lib/shared";
import { DUTY, type DutyView } from "common/duty";
import { Locale } from "common";
import { jobs as jobDefs, settings } from "../content";
import { switchCharacter } from "../player/session";
import { players } from "../player/registry";

/**
 * The player's own duty switch (idea from kora_multijob, GPL-3.0): `/duty` (and the radial) lists the character's jobs,
 * picking one goes on duty in it (off in any other), "Off duty" leaves. Jobs a resource with duty points claims
 * (`SetDutyStationJobs`, e.g. ai-police's stations) go on duty only there: the menu and qb's `QBCore:ToggleDuty` can
 * only take them off. `/logout` goes back to the character screen with free hands, on foot.
 */
const stations = new ByResource<string, true>();

/** Export `SetDutyStationJobs(jobs)`: the calling resource's station-only jobs (replaces its list; dropped on stop). */
registerExport("SetDutyStationJobs", (list: unknown) => {
  const owner = caller();
  for (const [job] of stations.entries())
    if (stations.ownerOf(job) === owner) stations.delete(job);
  if (!Array.isArray(list)) return;
  for (const job of list)
    if (typeof job === "string" && job) stations.set(job, true, owner);
});

export const isStationJob = (job: string): boolean =>
  stations.get(job) === true;
registerExport("IsDutyStationJob", (job: unknown) =>
  typeof job === "string" ? isStationJob(job) : false,
);

onClientCallback(
  DUTY.list,
  (source): DutyView | null => {
    const player = players.get(source);
    if (!player) return null;
    return {
      duty: player.jobs.onDuty(),
      jobs: player.jobs
        .all()
        .filter((m) => m.job !== settings.jobs.unemployed)
        .map((m) => {
          const def = jobDefs.get(m.job);
          return {
            job: m.job,
            label: def?.label ?? m.job,
            grade: def?.grades[m.grade]?.label ?? String(m.grade),
            station: isStationJob(m.job),
          };
        }),
    };
  },
  { rate: { count: 2, windowMs: 1000 } },
);

onClientCallback(
  DUTY.set,
  {
    args: ([job]) =>
      job === null || (typeof job === "string" && job.length <= 64)
        ? [job as string | null]
        : null,
    rate: { count: 1, windowMs: 1000 },
    lock: true,
  },
  (source, job) => {
    const player = players.get(source);
    if (!player) return fail("DUTY_ERR_NO_CHARACTER");
    if (job !== null && isStationJob(job)) return fail("DUTY_ERR_STATION");
    const result = player.jobs.setDuty(job);
    if (!result.ok) return fail("DUTY_ERR_NOT_MEMBER");
    notify(
      source,
      job
        ? Locale("DUTY_ON", jobDefs.get(job)?.label ?? job)
        : Locale("DUTY_OFF"),
      "success",
    );
    return { ok: true };
  },
);

const switches = new Cooldowns();

type LogoutError =
  "DUTY_ERR_NO_CHARACTER" | "LOGOUT_ERR_BUSY" | "LOGOUT_ERR_WAIT";

function logout(source: number): LogoutError | null {
  if (!players.get(source)) return "DUTY_ERR_NO_CHARACTER";
  const ped = GetPlayerPed(String(source));
  if (!hands.free(source) || !ped || GetVehiclePedIsIn(ped, false) !== 0)
    return "LOGOUT_ERR_BUSY";
  if (!switches.take(source, 30_000)) return "LOGOUT_ERR_WAIT";
  switchCharacter(source);
  return null;
}

onClientCallback(
  DUTY.logout,
  (source) => {
    const error = logout(source);
    return error ? fail(error) : { ok: true };
  },
  { lock: true },
);

addCommand("duty", { help: Locale("COMMAND_DUTY") }, (source) => {
  if (source > 0) emitNet(DUTY.open, source);
});

addCommand("logout", { help: Locale("COMMAND_LOGOUT") }, (source) => {
  if (source <= 0) return;
  const error = logout(source);
  if (error) notify(source, Locale(error), "error");
});
