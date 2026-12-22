import {
  buildMultiWorkspaceEventMatrix,
  buildProjectEventMatrix,
  buildWorkspaceEventMatrix,
} from "src/core/repo-map/event-matrix.js";
import { initializedRoot } from "src/commands/repo-map-root.js";
import { refreshRepoMap } from "src/core/repo-map/service.js";
import { refreshWorkspaceRepoMap, statusWorkspaceRepoMap } from "src/core/repo-map/workspace.js";
import { readRepoMap } from "src/core/repo-map/store.js";
import { summarizeSkipped } from "src/core/repo-map/refresh-summary.js";
import { repoMapRefreshHint } from "src/core/repo-map/types.js";
import { resolveWorkspaceRoot } from "src/core/workspace/resolve-root.js";
import { isMissingPathError } from "src/utils/errno.js";

/** The repo-map actions that report on or rebuild the cache and event matrix, not the ones that search it. */
export async function statusWorkspaceRepoMapInternal(cwd: string, workspacePath?: string): Promise<unknown> {
  const root = await resolveWorkspaceRoot(cwd, workspacePath);
  return statusWorkspaceRepoMap(root);
}

export async function statusRepoMapInternal(cwd: string): Promise<unknown> {
  const root = await initializedRoot(cwd);
  try {
    const map = await readRepoMap(root);
    return {
      generator: "harnix",
      inventoryFingerprint: map.inventoryFingerprint,
      records: map.records.length,
      schemaVersion: 1,
      scope: "project",
      status: "ready",
    };
  } catch (error: unknown) {
    const missing = isMissingPathError(error);
    return {
      generator: "harnix",
      hint: repoMapRefreshHint,
      schemaVersion: 1,
      scope: "project",
      status: missing ? "missing" : "invalid",
    };
  }
}

export async function eventsWorkspaceRepoMapInternal(cwd: string, workspacePath?: string | string[]): Promise<unknown> {
  const rawList = Array.isArray(workspacePath)
    ? workspacePath
    : workspacePath
      ? workspacePath
          .split(/[,\s]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
  if (rawList.length > 1) {
    const roots = await Promise.all(rawList.map((p) => resolveWorkspaceRoot(cwd, p)));
    return buildMultiWorkspaceEventMatrix(roots);
  }
  const root = await resolveWorkspaceRoot(cwd, rawList[0]);
  return buildWorkspaceEventMatrix(root);
}

export async function eventsRepoMapInternal(cwd: string): Promise<unknown> {
  const root = await initializedRoot(cwd);
  return buildProjectEventMatrix(root);
}

export async function refreshWorkspaceRepoMapInternal(cwd: string, workspacePath?: string): Promise<unknown> {
  const root = await resolveWorkspaceRoot(cwd, workspacePath);
  return refreshWorkspaceRepoMap(root);
}

export async function refreshRepoMapInternal(cwd: string): Promise<unknown> {
  const root = await initializedRoot(cwd);
  const result = await refreshRepoMap({ root });
  return {
    records: result.map.records.length,
    scope: "project",
    ...summarizeSkipped(result.skipped),
    status: "refreshed",
  };
}
