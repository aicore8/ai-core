import { onClientEvent } from "@aicore8/lib/server";
import { logSafe } from "@aicore8/lib/shared";
import { CORE } from "@aicore8/shared";
import { noteClientError } from "./diagnostics";
import { coreLog } from "./logs";
import { sourceMaps } from "./sourceMaps";

/**
 * Client script errors go to the log system (channel `clientErrors`), with who got them. Each client sends a line
 * once; the rate only stops a broken or hostile client from flooding the console.
 */
onClientEvent(
  CORE.clientErrorEvent,
  {
    args: ([resource, text]) =>
      typeof resource === "string" && typeof text === "string"
        ? [resource, text]
        : null,
    rate: { count: 30, windowMs: 60_000 },
  },
  (source, resource, text) => {
    // Client text: one line, no colour codes, so it cannot forge other log lines.
    const line = logSafe(sourceMaps.resolve(text.slice(0, 4000)), 4000);
    noteClientError(logSafe(resource, 64), line.slice(0, 500));
    coreLog(
      "clientErrors",
      `[client error] ${logSafe(resource, 64)}: ${line}`,
      { level: "error", source },
    );
  },
);
