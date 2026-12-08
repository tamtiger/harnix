import { analyzeLearningStatement } from "src/core/journal/learning-safety.js";
import { compareCodeUnits } from "src/utils/order.js";

export const MIN_TASKS_FOR_SUGGESTION = 3;
export const MAX_TOOL_SUGGESTIONS = 10;
const MAX_SHAPES_PER_TASK = 10;
const MAX_SHAPE_CHARACTERS = 120;
const MIXED_WORD_LENGTH = 8;
const SHELL_METACHARACTERS = /[|&;<>`$(){}]/u;
const WORD = /^[A-Za-z][A-Za-z0-9:_-]*$/u;
const FLAG = /^--?[A-Za-z][A-Za-z0-9_-]*$/u;
const UNSAFE_KINDS: ReadonlySet<string> = new Set(["credential-like", "instruction-override", "path-like"]);
const PACKAGE_MANAGERS = new Set(["pnpm", "npm", "yarn", "bun"]);

export interface TaskCommands {
  taskId: string;
  commands: readonly string[];
}

export interface ToolSuggestion {
  kind: "script" | "skill";
  /** The normalized command (script) or the first step (skill). */
  shape: string;
  /** How many different tasks ran it. */
  tasks: number;
  /** The ordered shapes of a `skill` suggestion. */
  steps?: string[];
  /** What to do with it; advice only, nothing is written. */
  hint: string;
  /** Ids of the promoted rules a skill suggestion would gather; present when it comes from `learned.md`. */
  evolvedFrom?: string[];
  /** A skeleton a person can save as a project skill; present for `skill`. */
  draft?: string;
}

export interface SuggestToolsOptions {
  /** `package.json` script names; a shape that only runs one of them is already a tool. */
  knownScripts?: ReadonlySet<string> | undefined;
}

/**
 * The command with its paths and values replaced by `<arg>`: words and flags stay, so two runs of the same tool on
 * different files share one shape. A shell chain, redirect or substitution, an empty command and one that trips the
 * learning safety scan (a credential, an instruction override, a download piped to a shell) have no shape.
 */
export function commandShape(command: string): string | undefined {
  const text = command.replace(/\s+/gu, " ").trim();
  if (text === "" || SHELL_METACHARACTERS.test(text)) return undefined;
  if (analyzeLearningStatement(text).findings.some((kind) => UNSAFE_KINDS.has(kind))) return undefined;
  const shape: string[] = [];
  let previous = "";
  for (const token of text.split(" ")) {
    // A word right after a flag is that flag's value, and a long word mixing letters and digits reads like a token.
    const isValue = FLAG.test(previous) && !FLAG.test(token);
    const isLongMixedWord = token.length >= MIXED_WORD_LENGTH && /\d/u.test(token);
    const kept = (WORD.test(token) && !isValue && !isLongMixedWord) || FLAG.test(token) ? token : "<arg>";
    if (kept !== "<arg>" || shape[shape.length - 1] !== "<arg>") shape.push(kept);
    previous = token;
  }
  const joined = shape.join(" ");
  return joined.length > MAX_SHAPE_CHARACTERS ? undefined : joined;
}

function invokesKnownScript(shape: string, known: ReadonlySet<string>): boolean {
  const [tool, first, second] = shape.split(" ");
  if (tool === undefined || !PACKAGE_MANAGERS.has(tool) || first === undefined) return false;
  return known.has(first === "run" && second !== undefined ? second : first);
}

function draftSkill(steps: readonly string[]): string {
  const lines = steps.map((step, index) => `${index + 1}. \`${step}\``);
  return [
    "---",
    "name: <short-kebab-name>",
    "description: Use when <the situation that starts this routine>.",
    "---",
    "",
    "# <Title>",
    "",
    "These steps ran together in earlier tasks (reorder them as needed); stop at the first failure:",
    "",
    ...lines,
    "",
  ].join("\n");
}

/** Shapes repeated across tasks as script suggestions, and pairs of shapes that travel together as skill suggestions. */
export function suggestTools(tasks: readonly TaskCommands[], options: SuggestToolsOptions = {}): ToolSuggestion[] {
  const known = options.knownScripts ?? new Set<string>();
  const byShape = new Map<string, Set<string>>();
  const pairs = new Map<string, Set<string>>();
  for (const task of tasks) {
    const shapes = [...new Set(task.commands.map(commandShape).filter((shape): shape is string => shape !== undefined))]
      .filter((shape) => !invokesKnownScript(shape, known))
      .sort(compareCodeUnits)
      .slice(0, MAX_SHAPES_PER_TASK);
    for (const shape of shapes) byShape.set(shape, (byShape.get(shape) ?? new Set()).add(task.taskId));
    for (let left = 0; left < shapes.length; left += 1)
      for (let right = left + 1; right < shapes.length; right += 1) {
        const key = `${shapes[left]}\n${shapes[right]}`;
        pairs.set(key, (pairs.get(key) ?? new Set()).add(task.taskId));
      }
  }
  const suggestions: ToolSuggestion[] = [];
  for (const [shape, ids] of byShape) {
    if (ids.size < MIN_TASKS_FOR_SUGGESTION) continue;
    suggestions.push({
      kind: "script",
      shape,
      tasks: ids.size,
      hint: `Add a package.json script for \`${shape}\` (run by ${ids.size} tasks) so one short command replaces it.`,
    });
  }
  for (const [key, ids] of pairs) {
    if (ids.size < MIN_TASKS_FOR_SUGGESTION) continue;
    const steps = key.split("\n");
    suggestions.push({
      kind: "skill",
      shape: steps[0] ?? key,
      tasks: ids.size,
      steps,
      hint: `These steps ran together in ${ids.size} tasks; save them as a project skill under .harnix/spec/skills/<name>/SKILL.md.`,
      draft: draftSkill(steps),
    });
  }
  return suggestions
    .sort(
      (left, right) =>
        right.tasks - left.tasks ||
        compareCodeUnits(left.kind, right.kind) ||
        compareCodeUnits(left.shape, right.shape),
    )
    .slice(0, MAX_TOOL_SUGGESTIONS);
}
