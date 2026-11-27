/**
 * Server exports. All synchronous and small (callers mirror what they need and follow the local events);
 * typed in @aicore8/shared `AiCoreExports`. Amounts are whole numbers; `reason` is a short lang key or tag.
 */
import { registerExport } from "@aicore8/lib/server";
import { settings } from "../content";
import "./players";
import "./definitions";
import "./money";
import "./characters";
import "./bans";

/** The panel switch for qb-core's client vehicle callbacks by players who are not admins (the QB bridge reads it). */
registerExport("QbPlayerSpawns", () => settings.qbPlayerSpawns);
