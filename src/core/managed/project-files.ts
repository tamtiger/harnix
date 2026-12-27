import { readFile, rm } from "node:fs/promises";
import { ARTIFACT_SHA256_PATTERN, readBuildInfo, SOURCE_COMMIT_PATTERN } from "src/core/versions/build-info.js";
import { decideObsoleteFile, decideWholeFile } from "src/core/managed/decision.js";
import { atomicWriteFile } from "src/utils/atomic-write.js";
import type { AtomicFileSystem } from "src/utils/atomic-write.js";
import { normalizeRepositoryPath, resolveSafeProjectPath } from "src/utils/paths.js";
import { sha256 } from "src/utils/hashing.js";
import { compareCodeUnits } from "src/utils/order.js";
import { isMissingPathError } from "src/utils/errno.js";
import { readOptionalText } from "src/utils/filesystem.js";

export type ManagedScope = "project" | "kiro" | "antigravity" | "codex";
export interface ManagedEntry {
  path: string;
  sourceId: string;
  scope: ManagedScope;
  generatedHash: string;
  generatorVersion: string;
}
export interface ManagedManifest {
  generator: "harnix";
  schemaVersion: 1;
  entries: ManagedEntry[];
  /** Optional: the build that last wrote the manifest; an older manifest has neither field. */
  sourceCommit?: string;
  artifactSha256?: string;
}
export type OwnershipState = "new" | "unchanged" | "modified" | "deleted" | "obsolete-unchanged" | "obsolete-modified";

export class ManagedManifestError extends Error {
  override name = "ManagedManifestError";
}

export function validateManifest(value: unknown): ManagedManifest {
  if (!isRecord(value) || value.generator !== "harnix" || value.schemaVersion !== 1 || !Array.isArray(value.entries))
    throw new ManagedManifestError("Invalid or unsupported managed manifest.");
  let previous = "";
  const entries = value.entries.map((entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.path !== "string" ||
      typeof entry.sourceId !== "string" ||
      typeof entry.scope !== "string" ||
      typeof entry.generatedHash !== "string" ||
      !/^[a-f0-9]{64}$/u.test(entry.generatedHash) ||
      typeof entry.generatorVersion !== "string"
    )
      throw new ManagedManifestError("Invalid managed manifest entry.");
    const path = normalizeRepositoryPath(entry.path, { allowRoot: true });
    if (path !== entry.path || path <= previous || !["project", "kiro", "antigravity", "codex"].includes(entry.scope))
      throw new ManagedManifestError("Managed manifest entries must be safe and sorted.");
    previous = path;
    return entry as unknown as ManagedEntry;
  });
  const { sourceCommit, artifactSha256 } = value;
  if (
    (sourceCommit !== undefined && !(typeof sourceCommit === "string" && SOURCE_COMMIT_PATTERN.test(sourceCommit))) ||
    (artifactSha256 !== undefined &&
      !(typeof artifactSha256 === "string" && ARTIFACT_SHA256_PATTERN.test(artifactSha256)))
  )
    throw new ManagedManifestError("Invalid managed manifest build fields.");
  return {
    generator: "harnix",
    schemaVersion: 1,
    entries,
    ...(sourceCommit === undefined ? {} : { sourceCommit: sourceCommit }),
    ...(artifactSha256 === undefined ? {} : { artifactSha256: artifactSha256 }),
  };
}

export async function readManifest(path: string): Promise<ManagedManifest> {
  const { parse } = await import("yaml");
  return validateManifest(parse(await readFile(path, "utf8")));
}

export async function writeManifest(
  path: string,
  manifest: ManagedManifest,
  options: { filesystem?: AtomicFileSystem; randomSuffix?: () => string } = {},
): Promise<void> {
  const build = readBuildInfo();
  // The stamp always describes the writing build, never a mix with an earlier one.
  const { sourceCommit: oldCommit, artifactSha256: oldHash, ...unstamped } = manifest;
  void oldCommit;
  void oldHash;
  const stamped = validateManifest({ ...unstamped, ...build });
  await atomicWriteFile(path, `${JSON.stringify(stamped, null, 2)}\n`, options);
}

export async function ownershipState(
  projectRoot: string,
  desired: ManagedEntry,
  previous?: ManagedEntry,
): Promise<OwnershipState> {
  const target = await resolveSafeProjectPath(projectRoot, desired.path);
  try {
    const content = await readFile(target, "utf8");
    if (!previous) return "modified";
    return sha256(content) === previous.generatedHash ? "unchanged" : "modified";
  } catch (error: unknown) {
    if (isMissingPathError(error)) return previous ? "deleted" : "new";
    throw error;
  }
}

export async function obsoleteState(projectRoot: string, entry: ManagedEntry): Promise<OwnershipState> {
  return (await ownershipState(projectRoot, entry, entry)) === "unchanged" ? "obsolete-unchanged" : "obsolete-modified";
}

export interface DesiredManagedFile {
  entry: ManagedEntry;
  content: string;
}
export interface ReconcileResult {
  created: string[];
  updated: string[];
  metadataUpdated: string[];
  preserved: string[];
  deleted: string[];
  obsolete: string[];
}

interface FileReconcileContext {
  target: string;
  content: string;
  entry: ManagedEntry;
  previous: ManagedEntry | undefined;
  generatedHash: string;
  dryRun?: boolean | undefined;
}

async function applyFileDecision(
  decision: ReturnType<typeof decideWholeFile>,
  ctx: FileReconcileContext,
  result: ReconcileResult,
  nextEntries: ManagedEntry[],
): Promise<void> {
  const { target, content, entry, previous, generatedHash, dryRun } = ctx;
  switch (decision) {
    case "create":
      if (dryRun !== true) await atomicWriteFile(target, content);
      result.created.push(entry.path);
      nextEntries.push({ ...entry, generatedHash });
      break;
    case "keep-deleted":
      result.deleted.push(entry.path);
      nextEntries.push(previous!);
      break;
    case "collision":
      result.preserved.push(entry.path);
      break;
    case "keep-modified":
      result.preserved.push(entry.path);
      nextEntries.push(previous!);
      break;
    case "update":
      if (dryRun !== true) await atomicWriteFile(target, content);
      result.updated.push(entry.path);
      nextEntries.push({ ...entry, generatedHash });
      break;
    case "unchanged":
      result.preserved.push(entry.path);
      if (
        previous!.generatedHash !== generatedHash ||
        previous!.generatorVersion !== entry.generatorVersion ||
        previous!.sourceId !== entry.sourceId ||
        previous!.scope !== entry.scope
      ) {
        result.metadataUpdated.push(entry.path);
      }
      nextEntries.push({ ...entry, generatedHash });
      break;
  }
}

export async function reconcileManagedFiles(
  projectRoot: string,
  manifest: ManagedManifest,
  desired: DesiredManagedFile[],
  options: {
    generatorVersion: string;
    removeObsolete?: boolean | undefined;
    restoreDeleted?: boolean | undefined;
    dryRun?: boolean | undefined;
  } = {
    generatorVersion: "unknown",
  },
): Promise<{ manifest: ManagedManifest; result: ReconcileResult }> {
  await Promise.all([
    ...manifest.entries.map((entry) => resolveSafeProjectPath(projectRoot, entry.path)),
    ...desired.map((file) => resolveSafeProjectPath(projectRoot, file.entry.path)),
  ]);
  const oldByPath = new Map(manifest.entries.map((entry) => [entry.path, entry]));
  const result: ReconcileResult = {
    created: [],
    updated: [],
    metadataUpdated: [],
    preserved: [],
    deleted: [],
    obsolete: [],
  };
  const nextEntries: ManagedEntry[] = [];
  for (const file of desired.sort((a, b) => compareCodeUnits(a.entry.path, b.entry.path))) {
    const entry = { ...file.entry, generatorVersion: options.generatorVersion };
    const previous = oldByPath.get(entry.path);
    const target = await resolveSafeProjectPath(projectRoot, entry.path);
    const generatedHash = sha256(file.content);
    oldByPath.delete(entry.path);
    const decision = decideWholeFile({
      current: await readOptionalText(target),
      previousHash: previous?.generatedHash,
      desiredHash: generatedHash,
      restoreDeleted: options.restoreDeleted === true,
    });
    await applyFileDecision(
      decision,
      { target, content: file.content, entry, previous, generatedHash, dryRun: options.dryRun },
      result,
      nextEntries,
    );
  }
  for (const obsolete of oldByPath.values()) {
    const target = await resolveSafeProjectPath(projectRoot, obsolete.path);
    const removable =
      decideObsoleteFile(await readOptionalText(target), obsolete.generatedHash) === "remove" &&
      options.removeObsolete === true;
    if (removable) {
      if (options.dryRun !== true) await rm(target, { force: true });
      result.deleted.push(obsolete.path);
    } else {
      result[(await obsoleteState(projectRoot, obsolete)) === "obsolete-unchanged" ? "obsolete" : "preserved"].push(
        obsolete.path,
      );
      nextEntries.push(obsolete);
    }
  }
  return {
    manifest: validateManifest({
      generator: "harnix",
      schemaVersion: 1,
      entries: nextEntries.sort((left, right) => compareCodeUnits(left.path, right.path)),
    }),
    result,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
