import { agentsBlockHash, ownedBlockHash, planAgentsFile, type AgentsPlan } from "src/core/managed/agents-block.js";
import type { ManagedEntry, OwnershipState } from "src/core/managed/project-files.js";
import { atomicWriteFile } from "src/utils/atomic-write.js";
import { idPrefix } from "src/utils/clock.js";
import { NOT_UTF8_REMEDY, readStrictText } from "src/utils/filesystem.js";
import { resolveSafeProjectPath } from "src/utils/paths.js";

export const AGENTS_PATH = "AGENTS.md";
export const AGENTS_SOURCE_ID = "agents-bootstrap";

export interface AgentsReconcileOptions {
  body: string;
  title: string;
  generatorVersion: string;
  timezone: string;
  dryRun?: boolean | undefined;
  restoreDeleted?: boolean | undefined;
  /** Injected clock for the backup name; defaults to `Date.now`. */
  now?: (() => number) | undefined;
}

export interface AgentsReconcileResult {
  state: AgentsPlan["state"];
  /** The manifest entry to keep, or undefined when the file is not Harnix-owned. */
  entry: ManagedEntry | undefined;
  /** Repository-relative path of the copy taken before an edited legacy file was rewritten. */
  backup?: string;
  hint?: string;
}

/**
 * Reconciles the project `AGENTS.md` by its managed block (see `agents-block.ts`). An edited legacy file is copied to
 * `.harnix/tmp/backups/` (git-ignored) before it is rewritten, because the file may not be tracked by Git; a dry run
 * reports the same decision and writes nothing.
 */
export async function reconcileAgentsFile(
  projectRoot: string,
  previous: ManagedEntry | undefined,
  options: AgentsReconcileOptions,
): Promise<AgentsReconcileResult> {
  const target = await resolveSafeProjectPath(projectRoot, AGENTS_PATH);
  const read = await readStrictText(target);
  if (read.kind === "unreadable") {
    return {
      state: "preserved",
      entry: previous,
      hint: `AGENTS.md is not UTF-8 and was left unchanged; ${NOT_UTF8_REMEDY}.`,
    };
  }
  const current = read.kind === "text" ? read.text : undefined;
  const plan = planAgentsFile({
    current,
    previousHash: previous?.generatedHash,
    body: options.body,
    title: options.title,
    restoreDeleted: options.restoreDeleted,
  });
  const owned: ManagedEntry = {
    path: AGENTS_PATH,
    sourceId: AGENTS_SOURCE_ID,
    scope: "project",
    generatedHash: agentsBlockHash(options.body),
    generatorVersion: options.generatorVersion,
  };
  if (plan.state === "preserved") return { state: plan.state, entry: previous, hint: plan.hint };
  if (plan.state === "deleted") return { state: plan.state, entry: previous };
  if (plan.state === "unchanged") return { state: plan.state, entry: owned };

  let backup: string | undefined;
  if ("backup" in plan && current !== undefined) {
    backup = `.harnix/tmp/backups/${AGENTS_PATH}.${idPrefix((options.now ?? Date.now)(), options.timezone)}`;
    if (options.dryRun !== true) await atomicWriteFile(await resolveSafeProjectPath(projectRoot, backup), current);
  }
  if (options.dryRun !== true) await atomicWriteFile(target, plan.content);
  return {
    state: plan.state,
    entry: owned,
    ...(backup === undefined ? {} : { backup }),
    ...("hint" in plan ? { hint: plan.hint } : {}),
  };
}

/**
 * Why an update would leave an `AGENTS.md` without a manifest entry as it is, or undefined when it would create the
 * file or take its block over. The plan does not depend on the block text here, so none is rendered.
 */
export async function unownedAgentsHint(projectRoot: string): Promise<string | undefined> {
  const read = await readStrictText(await resolveSafeProjectPath(projectRoot, AGENTS_PATH));
  if (read.kind === "unreadable") return `AGENTS.md is not UTF-8; ${NOT_UTF8_REMEDY}.`;
  const current = read.kind === "text" ? read.text : undefined;
  const plan = planAgentsFile({ current, previousHash: undefined, body: "", title: "" });
  return plan.state === "preserved" ? plan.hint : undefined;
}

/**
 * Ownership of the project AGENTS.md for diagnostics: "unchanged" while the managed block still holds what Harnix last
 * wrote, "modified" when the block was edited by hand, is broken, the file is not UTF-8 or has no block yet (a legacy
 * file that the next update migrates), "deleted" when the file is gone.
 */
export async function agentsOwnershipState(projectRoot: string, entry: ManagedEntry): Promise<OwnershipState> {
  const read = await readStrictText(await resolveSafeProjectPath(projectRoot, AGENTS_PATH));
  if (read.kind === "missing") return "deleted";
  return read.kind === "text" && ownedBlockHash(read.text) === entry.generatedHash ? "unchanged" : "modified";
}
