import {
  callAction,
  getPlayerData,
  menu,
  notify,
  onServerEvent,
  triggerServerCallback,
} from "@aicore8/lib/client";
import { DUTY, type DutyView } from "common/duty";
import { Locale } from "common";
import { layer } from "./radial";

/** The duty menu: the character's jobs (station-only ones can only be left here), and "Off duty". */
async function openDuty(): Promise<void> {
  const view = (await triggerServerCallback(DUTY.list).catch(
    () => null,
  )) as DutyView | null;
  if (!view) return;
  if (view.jobs.length === 0) return notify(Locale("DUTY_NO_JOBS"), "info");
  const picked = await menu({
    title: Locale("DUTY_TITLE"),
    items: [
      ...view.jobs.map((j) => ({
        id: j.job,
        label: Locale("DUTY_ITEM", j.label, j.grade),
        icon: view.duty === j.job ? "check" : "briefcase",
        disabled: j.station && view.duty !== j.job,
        description: j.station ? Locale("DUTY_STATION_HINT") : undefined,
      })),
      {
        id: "",
        label: Locale("DUTY_OFF_ITEM"),
        icon: "xmark",
        disabled: view.duty === null,
      },
    ],
  });
  if (picked === null || picked === view.duty) return;
  await callAction(DUTY.set, [picked === "" ? null : picked], {
    fallback: "DUTY_ERR_NOT_MEMBER",
  });
}

onServerEvent(DUTY.open, () => void openDuty());

const hasJob = () =>
  (getPlayerData("jobs") ?? []).some((m) => m.job !== "unemployed");

layer.add(
  {
    id: "ai-core:duty",
    label: Locale("RADIAL_DUTY"),
    icon: "briefcase",
    canShow: hasJob,
    onPressed: () => void openDuty(),
  },
  "ai-core",
);
layer.add(
  {
    id: "ai-core:logout",
    label: Locale("RADIAL_LOGOUT"),
    icon: "users",
    onPressed: () =>
      void callAction(DUTY.logout, [], { fallback: "LOGOUT_ERR_BUSY" }),
  },
  "ai-core",
);
