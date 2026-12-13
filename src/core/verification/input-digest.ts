import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

import { globby } from "globby";

import { selectLatestEvidence, type TaskRecordV3, type ValidationCheckV3 } from "src/core/tasks/task.js";
import {
  buildGlobIgnores,
  createGuardedDirectoryFilter,
  targetedSegments,
} from "src/core/verification/transient-directories.js";
import { isLineEndingSensitive, normalizeLineEndings } from "src/core/verification/line-endings.js";
import { taskPhysicalPaths } from "src/core/tasks/task-location.js";
import { missingInputHint } from "src/core/verification/input-hint.js";
import { normalizeRepositoryPath, resolveSafeProjectPath } from "src/utils/paths.js";
import { errorCode } from "src/utils/errno.js";
import { compareCodeUnits } from "src/utils/order.js";

export interface InputDigestEntry {
  path: string;
  sha256: string;
}

/** Returned by `workflow --snapshot`; never persisted, so a task carries no sidecar file. */
export interface InputDigestSnapshot {
  generator: "harnix";
  schemaVersion: 3;
  taskId: string;
  checkId: string;
  /** Hash of the contract of this one check: its own definition and the criteria it covers. */
  taskContractHash: string;
  /** Per-file hashes of the content with CRLF read as LF in text files, so line-ending conversion keeps the digest. */
  entries: InputDigestEntry[];
  inputDigest: string;
  /** The same formula over the raw bytes; only used to recognise evidence recorded before line endings were normalized. */
  rawInputDigest: string;
  /** Digest under the former whole-task-contract formula; only used to recognise evidence recorded before. */
  legacyInputDigest: string;
}

const HASH_CONCURRENCY = 16;

/**
 * Digest of the contract and declared inputs for one v3 check. Evidence stores
 * only the resulting digest; freshness is decided by recomputing it, so there
 * is no snapshot file to write, diff, or keep in sync.
 */
export async function computeInputDigest(
  projectRoot: string,
  task: TaskRecordV3,
  checkId: string,
): Promise<InputDigestSnapshot> {
  const check = task.validationPlan.find((candidate) => candidate.id === checkId);
  if (check === undefined) throw new Error(`Verification input check ${checkId} is not declared.`);
  const workflowOwned = new Set(
    ["task.json", "review.md", "verification-inputs.json"].flatMap((file) => taskPhysicalPaths(task.id, file)),
  );
  const paths = new Set<string>();
  const isKept = createGuardedDirectoryFilter(projectRoot);
  for (const input of check.inputs) {
    const targeted = targetedSegments(input);
    const matches = await globby(input, {
      absolute: false,
      cwd: projectRoot,
      dot: true,
      followSymbolicLinks: false,
      gitignore: true,
      ignore: buildGlobIgnores(targeted),
      onlyFiles: true,
    });
    if (matches.length === 0)
      throw new Error(
        `Verification input pattern "${input}" for check ${checkId} matched no files.${await missingInputHint(projectRoot, input)}`,
      );
    let kept = 0;
    for (const match of matches) {
      const normalized = normalizeRepositoryPath(match);
      if (!(await isKept(normalized, targeted))) continue;
      kept += 1;
      if (!workflowOwned.has(normalized)) paths.add(normalized);
    }
    if (kept === 0)
      throw new Error(
        `Verification input pattern "${input}" for check ${checkId} matched no files after filtering transient directories.${await missingInputHint(projectRoot, input)}`,
      );
  }
  const { entries, rawEntries } = await hashEntries(projectRoot, [...paths].sort(compareCodeUnits), checkId);
  const taskContractHash = hashText(canonicalCheckContract(task, check));
  return {
    generator: "harnix",
    schemaVersion: 3,
    taskId: task.id,
    checkId,
    taskContractHash,
    entries,
    inputDigest: hashText(JSON.stringify({ digest: 4, taskId: task.id, checkId, taskContractHash, entries })),
    rawInputDigest: hashText(
      JSON.stringify({ digest: 4, taskId: task.id, checkId, taskContractHash, entries: rawEntries }),
    ),
    legacyInputDigest: hashText(
      JSON.stringify({
        digest: 3,
        taskId: task.id,
        checkId,
        taskContractHash: hashText(legacyTaskContract(task)),
        entries: rawEntries,
      }),
    ),
  };
}

/** True when `recorded` is the current digest of the check, or the same inputs under an earlier formula (contract unchanged). */
export function digestMatches(snapshot: InputDigestSnapshot, recorded: string | undefined): boolean {
  return (
    recorded !== undefined &&
    (recorded === snapshot.inputDigest ||
      recorded === snapshot.rawInputDigest ||
      recorded === snapshot.legacyInputDigest)
  );
}

/** Save-time gate: a newly appended pass (or digest-carrying fail) must describe the inputs as they are right now. */
export async function assertNewEvidenceDigests(
  projectRoot: string,
  previousEvidence: readonly { id: string }[],
  candidate: TaskRecordV3,
): Promise<void> {
  const previousIds = new Set(previousEvidence.map((evidence) => evidence.id));
  const requiredChecks = new Set(candidate.validationPlan.filter((check) => check.required).map((check) => check.id));
  for (const evidence of candidate.evidence) {
    if (previousIds.has(evidence.id) || evidence.checkId === undefined || !requiredChecks.has(evidence.checkId))
      continue;
    if (evidence.result !== "pass" && !(evidence.result === "fail" && evidence.inputDigest !== undefined)) continue;
    const snapshot = await computeInputDigest(projectRoot, candidate, evidence.checkId);
    if (!digestMatches(snapshot, evidence.inputDigest))
      throw new Error(
        `Verification input digest does not match the current snapshot for check ${evidence.checkId}.\n` +
          `Gợi ý: chạy harnix workflow --run-check ${evidence.checkId} (tự chụp digest rồi ghi evidence), hoặc lấy digest hiện tại bằng harnix workflow --snapshot --check ${evidence.checkId} rồi truyền qua --digest.`,
      );
  }
}

/** Finish-time gate: every required check's latest pass must still match the current inputs. */
export async function assertInputDigestsFresh(projectRoot: string, task: TaskRecordV3): Promise<void> {
  for (const check of task.validationPlan.filter((candidate) => candidate.required)) {
    const latest = selectLatestEvidence(task.evidence, check.id);
    if (latest?.result !== "pass") continue;
    const current = await computeInputDigest(projectRoot, task, check.id);
    if (!digestMatches(current, latest.inputDigest)) {
      throw new Error(
        `Verification inputs are stale for check ${check.id}: evidence ${latest.id} recorded at ${latest.recordedAt} no longer matches current content. ` +
          `Its inputs changed after the evidence was recorded — usually because a build or other command ran between recording and finish. ` +
          `Re-run it last with: harnix workflow --run-check ${check.id} -- <command>, and run no input-touching command after it before --finish.`,
      );
    }
  }
}

/**
 * The contract one check's digest binds: the task id and mode, the check's own definition and the id and text of the
 * criteria it covers. Other checks and other criteria stay outside, so changing them cannot make this check's evidence stale.
 * Review-only fields (decisions, residual risks) and evidence stay outside on purpose.
 */
function canonicalCheckContract(task: TaskRecordV3, check: ValidationCheckV3): string {
  const covered = new Set(check.criterionIds);
  return JSON.stringify({
    schemaVersion: 3,
    taskId: task.id,
    mode: task.mode,
    check: canonicalCheck(check),
    criteria: task.acceptanceCriteria
      .filter((criterion) => covered.has(criterion.id))
      .map((criterion) => ({ id: criterion.id, text: criterion.text }))
      .sort((left, right) => compareCodeUnits(left.id, right.id)),
  });
}

/** The whole-task contract the former formula bound into every check's digest. */
function legacyTaskContract(task: TaskRecordV3): string {
  return JSON.stringify({
    schemaVersion: 3,
    taskId: task.id,
    mode: task.mode,
    acceptanceCriteria: [...task.acceptanceCriteria]
      .map((criterion) => ({ id: criterion.id, text: criterion.text }))
      .sort((left, right) => compareCodeUnits(left.id, right.id)),
    validationPlan: [...task.validationPlan]
      .map(canonicalCheck)
      .sort((left, right) => compareCodeUnits(left.id, right.id)),
  });
}

function canonicalCheck(check: ValidationCheckV3) {
  return {
    id: check.id,
    description: check.description,
    command: check.command ?? null,
    scope: check.scope,
    required: check.required,
    criterionIds: [...check.criterionIds].sort(compareCodeUnits),
    inputs: [...check.inputs],
    ...(check.cwd === undefined ? {} : { cwd: check.cwd }),
  };
}

async function hashEntries(
  projectRoot: string,
  paths: readonly string[],
  checkId: string,
): Promise<{ entries: InputDigestEntry[]; rawEntries: InputDigestEntry[] }> {
  const entries: (InputDigestEntry | undefined)[] = paths.map(() => undefined);
  const rawEntries: (InputDigestEntry | undefined)[] = paths.map(() => undefined);
  const failures: (string | undefined)[] = paths.map(() => undefined);
  let next = 0;
  const worker = async (): Promise<void> => {
    for (let index = next++; index < paths.length; index = next++) {
      const path = paths[index] as string;
      try {
        const content = await readFile(await resolveSafeProjectPath(projectRoot, path));
        entries[index] = {
          path,
          sha256: hashBytes(isLineEndingSensitive(path) ? content : normalizeLineEndings(content)),
        };
        rawEntries[index] = { path, sha256: hashBytes(content) };
      } catch (error: unknown) {
        // Reported below in path order so the failing file is deterministic; the code says why it failed.
        failures[index] = errorCode(error) ?? "unknown";
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(HASH_CONCURRENCY, paths.length) }, worker));
  const missing = entries.findIndex((entry) => entry === undefined);
  if (missing >= 0)
    throw new Error(
      `Verification input for check ${checkId} is missing or unreadable (${failures[missing] ?? "unknown"}): ${paths[missing]}`,
    );
  return { entries: entries as InputDigestEntry[], rawEntries: rawEntries as InputDigestEntry[] };
}

function hashBytes(content: Uint8Array): string {
  return createHash("sha256").update(content).digest("hex");
}
function hashText(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}
