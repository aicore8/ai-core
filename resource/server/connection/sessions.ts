import { eventSource } from "@aicore8/lib/server";
import { coreLog } from "../logs";

/**
 * Two sessions on one account (WHIP devtools.lua "2 SESSIONS", LGPL-3.0): a player joining with a license, license2
 * or FiveM id another connected player already has is logged on the `login` channel with both server ids, for an
 * admin to look at. Not refused: a crashed client's old session can linger a moment. One map from identifier to
 * player keeps a join at a few lookups however many are online.
 */
const TYPES = ["license", "license2", "fivem"];
const owners = new Map<string, number>();
const keysBy = new Map<number, string[]>();

const keysOf = (source: number): string[] =>
  getPlayerIdentifiers(String(source)).filter((id) =>
    TYPES.includes(id.slice(0, id.indexOf(":"))),
  );

function add(source: number): void {
  const mine = keysOf(source);
  keysBy.set(source, mine);
  const others = new Map<number, string[]>();
  for (const key of mine) {
    const other = owners.get(key);
    if (other !== undefined && other !== source)
      others.set(other, [...(others.get(other) ?? []), key]);
    owners.set(key, source);
  }
  for (const [other, shared] of others)
    coreLog(
      "login",
      `two sessions on one account: ${GetPlayerName(String(source))} (${source}) and ${GetPlayerName(String(other))} (${other})`,
      {
        level: "warn",
        source,
        target: other,
        metadata: { shared: shared.map((k) => k.slice(0, k.indexOf(":"))) },
      },
    );
}

on("playerJoining", () => add(eventSource()));
on("playerDropped", () => {
  const source = eventSource();
  for (const key of keysBy.get(source) ?? [])
    if (owners.get(key) === source) owners.delete(key);
  keysBy.delete(source);
});
// Players already here when ai-core (re)starts.
for (const id of getPlayers()) add(Number(id));
