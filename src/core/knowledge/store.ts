import { lstat, readdir, readFile, stat, unlink } from "node:fs/promises";
import { join } from "node:path";

import { redactCheckOutput } from "src/core/workflow/output-redaction.js";
import { atomicWriteFile } from "src/utils/atomic-write.js";
import { isMissingPathError } from "src/utils/errno.js";
import { resolveSafeHarnixPath, UnsafeProjectPathError } from "src/utils/paths.js";
import { compareCodeUnits } from "src/utils/order.js";
import {
  assertModuleName,
  KNOWLEDGE_DIRECTORY,
  KnowledgeError,
  MAX_ENTRY_BYTES,
  parseEntry,
  type Confidence,
  type KnowledgeEntry,
  type ScoutReport,
} from "./entry.js";
import { hashSource } from "./hash-sources.js";

const ENTRY_FILE = /^[a-z0-9][a-z0-9-]{0,63}\.json$/u;
const SUMMARY_ENTRIES = 20;
const SUMMARY_NAMES = 10;
const LISTED_PATHS = 5;

export const KNOWLEDGE_HINT =
  "Reusable module knowledge exists: `harnix tool knowledge list` shows each entry. Use a fresh one as a map and reopen its evidence before a decision; read a stale one only after reading its source again.";

export interface SaveOptions {
  /** The instant to record, from the project clock. */
  now: string;
  /** What Git says about the tree at save time; left out when there is no Git. */
  git?: { commitSha: string; dirty: boolean };
}

export type KnowledgeStatus = "fresh" | "stale" | "invalid";

export interface KnowledgeListing {
  module: string;
  status: KnowledgeStatus;
  reason?: "changed-files" | "missing-path" | "invalid-entry";
  path: string;
  savedAt?: string;
  commitSha?: string;
  dirty?: boolean;
  sources?: number;
  facts?: number;
  confidence?: Confidence;
  changed?: string[];
  missing?: string[];
}

export interface KnowledgeSummary {
  fresh: string[];
  stale: string[];
  total: number;
  hint: string;
}

const relativeEntryPath = (module: string): string => `${KNOWLEDGE_DIRECTORY}/${module}.json`;
/** The knowledge folder, refused when a link makes it resolve outside the project. */
async function knowledgeFolder(root: string): Promise<string> {
  try {
    return await resolveSafeHarnixPath(root, "cache/knowledge");
  } catch (error: unknown) {
    if (error instanceof UnsafeProjectPathError) {
      throw new KnowledgeError(
        "The knowledge folder resolves outside the project.",
        "Remove the link at .harnix/cache/knowledge.",
      );
    }
    throw error;
  }
}

/** One entry path inside the knowledge folder; an entry that is itself a link is refused, never written through. */
async function entryFile(root: string, module: string): Promise<string> {
  const file = join(await knowledgeFolder(root), `${module}.json`);
  try {
    if ((await lstat(file)).isSymbolicLink()) {
      throw new KnowledgeError(`The entry ${module} is a link.`, `Delete the link at ${relativeEntryPath(module)}.`);
    }
  } catch (error: unknown) {
    if (!isMissingPathError(error)) throw error;
  }
  return file;
}

function redactAll(report: ScoutReport): { report: ScoutReport; redactions: number } {
  let redactions = 0;
  const clean = (value: string): string => {
    const result = redactCheckOutput(value);
    if (result !== value) redactions += 1;
    return result;
  };
  const masked: ScoutReport = {
    ...report,
    responsibilities: report.responsibilities.map(clean),
    dependencies: report.dependencies.map(clean),
    entryPoints: report.entryPoints.map((point) => ({ path: clean(point.path), symbols: point.symbols.map(clean) })),
    facts: report.facts.map((fact) => ({ claim: clean(fact.claim), evidence: fact.evidence })),
    inferences: report.inferences.map(clean),
    unknowns: report.unknowns.map(clean),
  };
  return { report: masked, redactions };
}

/** Writes one entry atomically; every source path must exist so its hash can be recorded. */
export async function saveKnowledge(
  root: string,
  report: ScoutReport,
  options: SaveOptions,
): Promise<{ module: string; path: string; sources: number; redactions: number }> {
  const masked = redactAll(report);
  const sourceHashes: Record<string, string> = {};
  for (const path of report.sourcePaths) {
    const hash = await hashSource(root, path);
    if (hash === undefined) {
      throw new KnowledgeError(
        `Cannot read source path ${path}.`,
        "List only regular files below the project that are at most 2 MiB.",
      );
    }
    sourceHashes[path] = hash;
  }
  const entry: KnowledgeEntry = { ...masked.report, schemaVersion: 1, savedAt: options.now, sourceHashes };
  if (options.git !== undefined) {
    entry.commitSha = options.git.commitSha;
    entry.dirty = options.git.dirty;
  }
  const body = `${JSON.stringify(entry, null, 2)}\n`;
  if (Buffer.byteLength(body) > MAX_ENTRY_BYTES) {
    throw new KnowledgeError("The entry is larger than 200 KiB.", "Keep the strongest facts and split the module.");
  }
  await atomicWriteFile(await entryFile(root, report.module), body);
  return {
    module: report.module,
    path: relativeEntryPath(report.module),
    sources: report.sourcePaths.length,
    redactions: masked.redactions,
  };
}

async function entryNames(root: string): Promise<string[]> {
  try {
    const entries = await readdir(await knowledgeFolder(root), { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && ENTRY_FILE.test(entry.name))
      .map((entry) => entry.name.slice(0, -".json".length))
      .sort(compareCodeUnits);
  } catch (error: unknown) {
    if (isMissingPathError(error)) return [];
    throw error;
  }
}

async function describeEntry(root: string, module: string): Promise<KnowledgeListing> {
  const path = relativeEntryPath(module);
  let entry: KnowledgeEntry;
  try {
    const file = await entryFile(root, module);
    if ((await stat(file)).size > MAX_ENTRY_BYTES) throw new KnowledgeError("The entry is too large.");
    entry = parseEntry(JSON.parse(await readFile(file, "utf8")));
    if (entry.module !== module) throw new KnowledgeError("The module name differs from the file name.");
  } catch {
    return { module, status: "invalid", reason: "invalid-entry", path };
  }
  const hashes = await Promise.all(entry.sourcePaths.map((source) => hashSource(root, source)));
  const missing = entry.sourcePaths.filter((_, index) => hashes[index] === undefined);
  const changed = entry.sourcePaths.filter(
    (source, index) => hashes[index] !== undefined && hashes[index] !== entry.sourceHashes[source],
  );
  const listing: KnowledgeListing = {
    module,
    status: missing.length + changed.length === 0 ? "fresh" : "stale",
    path,
    savedAt: entry.savedAt,
    sources: entry.sourcePaths.length,
    facts: entry.facts.length,
    confidence: entry.confidence,
  };
  if (entry.commitSha !== undefined) listing.commitSha = entry.commitSha;
  if (entry.dirty !== undefined) listing.dirty = entry.dirty;
  if (missing.length > 0) {
    listing.reason = "missing-path";
    listing.missing = missing.slice(0, LISTED_PATHS);
  }
  if (changed.length > 0) {
    listing.reason ??= "changed-files";
    listing.changed = changed.slice(0, LISTED_PATHS);
  }
  return listing;
}

/** Every entry in name order with its status; read-only, and a broken entry is `invalid`, never an error. */
export async function listKnowledge(root: string, limit = Number.POSITIVE_INFINITY): Promise<KnowledgeListing[]> {
  const names = (await entryNames(root)).slice(0, limit);
  const listing: KnowledgeListing[] = [];
  // One entry at a time: the sources of one entry are read together (at most 30 files), never every entry at once.
  for (const name of names) listing.push(await describeEntry(root, name));
  return listing;
}

/** Deletes exactly one entry file; nothing outside the knowledge directory can be named. */
export async function removeKnowledge(root: string, module: string): Promise<{ removed: string }> {
  assertModuleName(module);
  const names = await entryNames(root);
  if (!names.includes(module)) {
    throw new KnowledgeError(
      `No knowledge entry named ${module}. Existing: ${names.length === 0 ? "none" : names.join(", ")}.`,
      "harnix tool knowledge list",
    );
  }
  await unlink(await entryFile(root, module));
  return { removed: relativeEntryPath(module) };
}

/** Names only, for `workflow --preflight`: undefined without entries or when the store cannot be read. */
export async function knowledgeSummary(root: string): Promise<KnowledgeSummary | undefined> {
  try {
    const total = (await entryNames(root)).length;
    if (total === 0) return undefined;
    const listing = await listKnowledge(root, SUMMARY_ENTRIES);
    const names = (status: (value: KnowledgeStatus) => boolean) =>
      listing
        .filter((item) => status(item.status))
        .map((item) => item.module)
        .slice(0, SUMMARY_NAMES);
    return {
      fresh: names((value) => value === "fresh"),
      stale: names((value) => value !== "fresh"),
      total,
      hint: KNOWLEDGE_HINT,
    };
  } catch {
    return undefined;
  }
}
