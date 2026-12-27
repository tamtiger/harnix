import { readFile, stat } from "node:fs/promises";

import { parse } from "yaml";

import { isMissingPathError } from "src/utils/errno.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";

/** The user's own rules: Harnix reads this file and never creates or changes it. */
export const PROJECT_RULES_PATH = ".harnix/spec/rules.yaml";
export const PROJECT_RULES_COMMAND = "harnix tool rules";

const MAX_RULES = 100;
const MAX_PATTERNS = 50;
const MAX_FILE_BYTES = 256 * 1024;
const MAX_VALUE = 300;
const RULE_FIELDS = ["id", "reason", "files", "except", "forbidImport", "forbidText"] as const;
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export interface ProjectRule {
  id: string;
  reason: string;
  files: string[];
  except: string[];
  /** Exactly one of the two is present. */
  forbidImport?: string[];
  forbidText?: string[];
}

/** The rules file is wrong; the message names the rule and the field. */
export class ProjectRulesError extends Error {
  override name = "ProjectRulesError";
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function rejectUnknown(value: Record<string, unknown>, known: readonly string[], where: string): void {
  const extra = Object.keys(value).find((key) => !known.includes(key));
  if (extra !== undefined)
    throw new ProjectRulesError(`${where}: unknown field "${extra.slice(0, 60)}" (known: ${known.join(", ")}).`);
}

function textList(value: unknown, where: string): string[] {
  if (!Array.isArray(value) || value.length === 0) throw new ProjectRulesError(`${where}: must be a non-empty list.`);
  if (value.length > MAX_PATTERNS) throw new ProjectRulesError(`${where}: at most ${MAX_PATTERNS} entries.`);
  for (const item of value)
    if (typeof item !== "string" || item.trim() === "" || item.length > MAX_VALUE || /[\r\n\0]/u.test(item))
      throw new ProjectRulesError(`${where}: every entry is one line of text, at most ${MAX_VALUE} characters.`);
  return value as string[];
}

/** Only `*` and `**` are wildcards; the others would match nothing without a word, so they are refused. */
function rejectWildcards(patterns: readonly string[], where: string): void {
  const wrong = patterns.find((pattern) => /[?{}]|^!/u.test(pattern));
  if (wrong !== undefined)
    throw new ProjectRulesError(`${where}: "${wrong}" uses a wildcard other than * and **; write one entry per case.`);
}

function globList(value: unknown, where: string): string[] {
  const patterns = textList(value, where);
  rejectWildcards(patterns, where);
  const outside = patterns.find(
    (pattern) => /^(?:[/~]|[A-Za-z]:)/u.test(pattern) || pattern.includes("\\") || pattern.split("/").includes(".."),
  );
  if (outside !== undefined)
    throw new ProjectRulesError(`${where}: "${outside}" must be a path inside the repository, written with /.`);
  return patterns.map((pattern) => pattern.replace(/^(?:\.\/)+/u, ""));
}

function parseRule(value: unknown, index: number, ids: Set<string>): ProjectRule {
  const position = `rules[${index}]`;
  if (!isRecord(value)) throw new ProjectRulesError(`${position}: must be an object.`);
  if (typeof value.id !== "string" || value.id.length > 60 || !ID.test(value.id))
    throw new ProjectRulesError(
      `${position}: id must be lower-case words joined by hyphens, such as core-no-commands.`,
    );
  const where = `${position} (${value.id})`;
  if (ids.has(value.id)) throw new ProjectRulesError(`${where}: id is used twice.`);
  ids.add(value.id);
  rejectUnknown(value, RULE_FIELDS, where);
  const reason = value.reason;
  if (typeof reason !== "string" || reason.trim() === "" || reason.length > MAX_VALUE)
    throw new ProjectRulesError(`${where}: reason must say why, in at most ${MAX_VALUE} characters.`);
  if ((value.forbidImport === undefined) === (value.forbidText === undefined))
    throw new ProjectRulesError(`${where}: needs exactly one of forbidImport and forbidText.`);
  const rule: ProjectRule = {
    id: value.id,
    reason: reason.trim(),
    files: globList(value.files, `${where}.files`),
    except: value.except === undefined ? [] : globList(value.except, `${where}.except`),
  };
  if (value.forbidText !== undefined) return { ...rule, forbidText: textList(value.forbidText, `${where}.forbidText`) };
  const forbidImport = textList(value.forbidImport, `${where}.forbidImport`);
  rejectWildcards(forbidImport, `${where}.forbidImport`);
  return { ...rule, forbidImport };
}

export function parseProjectRules(text: string): ProjectRule[] {
  let document: unknown;
  try {
    // No alias: a few nested ones expand to gigabytes, and a rules file has no use for them.
    document = parse(text, { maxAliasCount: 0 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message.split("\n")[0]! : "unreadable";
    throw new ProjectRulesError(`not valid YAML: ${message.slice(0, 200)}`);
  }
  if (!isRecord(document)) throw new ProjectRulesError("must hold schemaVersion and rules.");
  rejectUnknown(document, ["schemaVersion", "rules"], "file");
  if (document.schemaVersion !== 1) throw new ProjectRulesError("schemaVersion must be 1.");
  if (!Array.isArray(document.rules) || document.rules.length === 0)
    throw new ProjectRulesError("rules must be a non-empty list.");
  if (document.rules.length > MAX_RULES) throw new ProjectRulesError(`rules: at most ${MAX_RULES}.`);
  const ids = new Set<string>();
  return document.rules.map((rule, index) => parseRule(rule, index, ids));
}

/** The rules of the project, or `undefined` when it keeps none. */
export async function readProjectRules(projectRoot: string): Promise<ProjectRule[] | undefined> {
  const path = await resolveSafeHarnixPath(projectRoot, "spec/rules.yaml");
  let text: string;
  try {
    if ((await stat(path)).size > MAX_FILE_BYTES) throw new ProjectRulesError("is larger than 256 KiB.");
    text = await readFile(path, "utf8");
  } catch (error: unknown) {
    if (isMissingPathError(error)) return undefined;
    if (error instanceof ProjectRulesError) throw error;
    throw new ProjectRulesError("cannot be read.");
  }
  return parseProjectRules(text);
}

/** The command that checks the rules when the project keeps a rules file; never reads its content. */
export async function findProjectRulesCommand(projectRoot: string): Promise<string | undefined> {
  try {
    const found = await stat(await resolveSafeHarnixPath(projectRoot, "spec/rules.yaml"));
    return found.isFile() ? PROJECT_RULES_COMMAND : undefined;
  } catch {
    return undefined;
  }
}
