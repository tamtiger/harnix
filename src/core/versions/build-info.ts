import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

declare const __HARNIX_SOURCE_COMMIT__: string | undefined;

/** Which build of the CLI is running; both fields are absent when it runs from source (tests, `tsx`). */
export interface BuildInfo {
  /** Commit the bundle was built from (`git rev-parse HEAD` at build time), 7 to 40 hex digits. */
  sourceCommit?: string;
  /** SHA-256 of the running bundle file, so two builds of one version still differ. */
  artifactSha256?: string;
}

export const SOURCE_COMMIT_PATTERN = /^[a-f0-9]{7,40}$/u;
export const ARTIFACT_SHA256_PATTERN = /^[a-f0-9]{64}$/u;

let cached: BuildInfo | undefined;

/**
 * Local only: the commit comes from a constant the build injects, the hash from reading this one bundle file. Never a
 * network call, never a path in the result; any failure just leaves a field out.
 */
export function readBuildInfo(): BuildInfo {
  if (cached !== undefined) return cached;
  const info: BuildInfo = {};
  if (typeof __HARNIX_SOURCE_COMMIT__ === "string" && SOURCE_COMMIT_PATTERN.test(__HARNIX_SOURCE_COMMIT__)) {
    info.sourceCommit = __HARNIX_SOURCE_COMMIT__;
    try {
      info.artifactSha256 = createHash("sha256")
        .update(readFileSync(fileURLToPath(import.meta.url)))
        .digest("hex");
    } catch {
      // The bundle cannot be read back; the commit alone still tells builds apart.
    }
  }
  cached = info;
  return info;
}
