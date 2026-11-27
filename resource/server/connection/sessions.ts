import { eventSource } from "@aicore8/lib/server";
import { coreLog } from "../logs";

/**
 * Two sessions on one account (WHIP devtools.lua "2 SESSIONS", LGPL-3.0): a player joining with a license, license2
 * or FiveM id another connected player already has is logged on the `login` channel with both server ids, for an
 * admin to look at. Not refused: a crashed client's old session can linger a moment.
 */
const TYPES = ["license", "license2", "fivem"];

function keysOf(source: number): string[] {
  return getPlayerIdentifiers(String(source)).filter((id) =>
    TYPES.includes(id.slice(0, id.indexOf(":"))),
  );
}

on("playerJoining", () => {
  const source = eventSource();
  const mine = keysOf(source);
  if (mine.length === 0) return;
  for (const id of getPlayers()) {
    const other = Number(id);
    if (other === source) continue;
    const shared = keysOf(other).filter((k) => mine.includes(k));
    if (shared.length === 0) continue;
    coreLog(
      "login",
      `two sessions on one account: ${GetPlayerName(String(source))} (${source}) and ${GetPlayerName(id)} (${other})`,
      {
        level: "warn",
        source,
        target: other,
        metadata: { shared: shared.map((k) => k.slice(0, k.indexOf(":"))) },
      },
    );
  }
});
