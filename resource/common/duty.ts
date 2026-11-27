/** The player's own duty menu (`/duty`, radial) and character switch (`/logout`). */
export const DUTY = {
  /** Server -> client: () open the duty menu (the /duty command). */
  open: "ai-core:duty:open",
  /** Callback: () -> DutyView the character's jobs and which one is on duty. */
  list: "ai-core:duty:list",
  /** Callback: (job: string | null) -> { ok, error? } on duty in a job, or off duty with null. */
  set: "ai-core:duty:set",
  /** Callback: () -> { ok, error? } back to the character screen (same checks as /logout). */
  logout: "ai-core:duty:logout",
} as const;

export interface DutyJob {
  job: string;
  label: string;
  grade: string;
  /** Only at the job's duty point (a resource with stations claims it): the menu cannot go on duty in it. */
  station: boolean;
}

export interface DutyView {
  duty: string | null;
  jobs: DutyJob[];
}
