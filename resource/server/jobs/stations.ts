import { ByResource, caller, registerExport } from "@aicore8/lib/server";

/**
 * Jobs a resource with duty points claims (`SetDutyStationJobs`, e.g. ai-police's stations): they go on duty only
 * there, never from the duty menu, qb's `ToggleDuty` or a job's `defaultDuty` at login. Its own file so `jobSet.ts`
 * can ask without importing the duty menu.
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
