export const KNOWLEDGE_DIRECTORY = ".harnix/cache/knowledge";
export const MODULE_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/u;
export const MAX_SOURCE_PATHS = 30;
export const MAX_ENTRY_BYTES = 200 * 1024;

const MAX_ITEMS = 100;
const MAX_TEXT = 500;
const EVIDENCE = /^(.+):(\d+)(?:-(\d+))?$/u;
const HEX_SHA256 = /^[0-9a-f]{64}$/u;
const CONFIDENCE = ["high", "medium", "low"] as const;

export type Confidence = (typeof CONFIDENCE)[number];

/** What a scout reports; every other field of an entry is filled by the tool, never by the model. */
export interface ScoutReport {
  module: string;
  sourcePaths: string[];
  responsibilities: string[];
  dependencies: string[];
  entryPoints: { path: string; symbols: string[] }[];
  facts: { claim: string; evidence: string }[];
  inferences: string[];
  unknowns: string[];
  confidence: Confidence;
}

export interface KnowledgeEntry extends ScoutReport {
  schemaVersion: 1;
  savedAt: string;
  commitSha?: string;
  dirty?: boolean;
  sourceHashes: Record<string, string>;
}

/** A problem the caller can fix; `hint` names the corrected form. */
export class KnowledgeError extends Error {
  constructor(
    message: string,
    readonly hint?: string,
  ) {
    super(message);
  }
}

/** An entry file name: a module slug plus `.json`; anything else in the folder is not an entry. */
export const ENTRY_FILE = /^[a-z0-9][a-z0-9-]{0,63}\.json$/u;

/** Names Windows treats as devices whatever the extension, so `nul.json` would silently discard what is written. */
const RESERVED_DEVICE_NAME = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/u;

export function assertModuleName(name: unknown): asserts name is string {
  if (typeof name !== "string" || !MODULE_PATTERN.test(name) || RESERVED_DEVICE_NAME.test(name)) {
    throw new KnowledgeError(
      "module must be a lowercase slug of letters, digits and hyphens, at most 64 characters, and not a reserved device name.",
      "Use a name such as repo-map-freshness.",
    );
  }
}

/** A repository-relative POSIX file path: no empty, `.` or `..` segment, no backslash, not absolute. */
export function assertSourcePath(path: unknown): asserts path is string {
  const valid =
    typeof path === "string" &&
    path.length > 0 &&
    path.length <= 300 &&
    !path.includes("\0") &&
    !path.includes("\\") &&
    !path.startsWith("/") &&
    !/^[A-Za-z]:/u.test(path) &&
    path.split("/").every((segment) => segment !== "" && segment !== "." && segment !== "..");
  if (!valid) {
    throw new KnowledgeError(
      "sourcePaths must hold repository-relative POSIX file paths with no .. segment.",
      "Use src/core/a.ts, not an absolute path or a path that leaves the project.",
    );
  }
}

function record(value: unknown, name: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new KnowledgeError(`${name} must be a JSON object.`);
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, name: string): string {
  if (typeof value !== "string" || value.trim() === "" || value.length > MAX_TEXT || value.includes("\0")) {
    throw new KnowledgeError(`${name} must be a non-empty string of at most ${MAX_TEXT} characters.`);
  }
  return value;
}

function list<T>(value: unknown, name: string, item: (entry: unknown, index: number) => T): T[] {
  if (!Array.isArray(value)) throw new KnowledgeError(`${name} must be an array.`);
  if (value.length > MAX_ITEMS) throw new KnowledgeError(`${name} may hold at most ${MAX_ITEMS} items.`);
  return value.map((entry, index) => item(entry, index));
}

function parseFacts(value: unknown, sources: ReadonlySet<string>): ScoutReport["facts"] {
  return list(value, "facts", (entry) => {
    const fact = record(entry, "each fact");
    const claim = text(fact.claim, "a fact claim");
    const evidence = text(fact.evidence, "a fact evidence");
    const match = EVIDENCE.exec(evidence);
    if (match === null || Number(match[2]) < 1) {
      throw new KnowledgeError(`evidence "${evidence}" must be path:line.`, "Use src/a.ts:14 or src/a.ts:14-20.");
    }
    if (!sources.has(match[1]!)) {
      throw new KnowledgeError(
        `evidence "${evidence}" names a file that is not in sourcePaths.`,
        "Add the file to sourcePaths.",
      );
    }
    return { claim, evidence };
  });
}

/** Checks a scout report and returns only its known fields, so nothing the model adds reaches the store. */
export function parseScoutReport(value: unknown): ScoutReport {
  const input = record(value, "The report");
  assertModuleName(input.module);
  const sourcePaths = list(input.sourcePaths, "sourcePaths", (path) => {
    assertSourcePath(path);
    return path;
  });
  if (sourcePaths.length === 0) throw new KnowledgeError("sourcePaths must name at least one file.");
  if (sourcePaths.length > MAX_SOURCE_PATHS) {
    throw new KnowledgeError(`sourcePaths may hold at most ${MAX_SOURCE_PATHS} files.`, "Split the module in two.");
  }
  const sources = new Set(sourcePaths);
  const strings = (field: unknown, name: string) => list(field, name, (entry) => text(entry, name));
  if (!CONFIDENCE.includes(input.confidence as Confidence)) {
    throw new KnowledgeError(`confidence must be one of ${CONFIDENCE.join(", ")}.`);
  }
  return {
    module: input.module,
    sourcePaths: [...sources],
    responsibilities: strings(input.responsibilities, "responsibilities"),
    dependencies: strings(input.dependencies, "dependencies"),
    entryPoints: list(input.entryPoints, "entryPoints", (entry) => {
      const point = record(entry, "each entry point");
      return { path: text(point.path, "an entry point path"), symbols: strings(point.symbols, "entry point symbols") };
    }),
    facts: parseFacts(input.facts, sources),
    inferences: strings(input.inferences, "inferences"),
    unknowns: strings(input.unknowns, "unknowns"),
    confidence: input.confidence as Confidence,
  };
}

/** Reads a stored entry; a wrong version or a hash that does not match the source paths is an invalid entry. */
export function parseEntry(value: unknown): KnowledgeEntry {
  const input = record(value, "The entry");
  if (input.schemaVersion !== 1) throw new KnowledgeError("schemaVersion must be 1.");
  const report = parseScoutReport(input);
  const hashes = record(input.sourceHashes, "sourceHashes");
  const sourceHashes: Record<string, string> = {};
  for (const path of report.sourcePaths) {
    const hash = hashes[path];
    if (typeof hash !== "string" || !HEX_SHA256.test(hash)) {
      throw new KnowledgeError("sourceHashes must hold a sha256 for every source path.");
    }
    sourceHashes[path] = hash;
  }
  const entry: KnowledgeEntry = {
    ...report,
    schemaVersion: 1,
    savedAt: text(input.savedAt, "savedAt"),
    sourceHashes,
  };
  if (typeof input.commitSha === "string" && input.commitSha !== "") entry.commitSha = input.commitSha.slice(0, 64);
  if (typeof input.dirty === "boolean") entry.dirty = input.dirty;
  return entry;
}
