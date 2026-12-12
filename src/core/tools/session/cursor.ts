import type { PlatformReport } from "src/core/tools/session/types.js";

/** Cursor keeps no transcript format Harnix has verified; saying so is the report. */
export function readCursor(): PlatformReport {
  return {
    platform: "cursor",
    supported: false,
    reason: "No readable Cursor transcript format has been verified, so nothing is counted for Cursor.",
  };
}
