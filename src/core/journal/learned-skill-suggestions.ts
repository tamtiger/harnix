import type { LearnedRule } from "src/core/journal/learned-spec.js";
import { observationTokens } from "src/core/journal/learning-similarity.js";
import type { ToolSuggestion } from "src/core/journal/tool-suggestions.js";
import { compareCodeUnits } from "src/utils/order.js";

export const MIN_RULES_FOR_SKILL = 3;
const MAX_SKILL_SUGGESTIONS = 3;
const MIN_KEYWORD_CHARACTERS = 6;

function draft(scope: string, ids: readonly string[]): string {
  return [
    "---",
    "name: <short-kebab-name>",
    `description: Use when working on ${scope}.`,
    "---",
    "",
    `# ${scope}`,
    "",
    "Gather these promoted rules into one routine (read each in .harnix/spec/learned.md, then reword):",
    "",
    ...ids.map((id) => `- ${id}`),
    "",
  ].join("\n");
}

function suggestion(scope: string, label: string, ids: string[]): ToolSuggestion {
  const sorted = [...ids].sort(compareCodeUnits);
  return {
    kind: "skill",
    shape: `${label}: ${scope}`,
    tasks: sorted.length,
    evolvedFrom: sorted,
    hint: `${sorted.length} promoted rules share ${label} ${scope}; consider one project skill under .harnix/spec/skills/<name>/SKILL.md instead of ${sorted.length} separate rules.`,
    draft: draft(scope, sorted),
  };
}

/**
 * Three or more promoted rules that share a path scope (the first path prefix of a block), or else a keyword (a word
 * of {@link MIN_KEYWORD_CHARACTERS}+ characters in at least three statements), could be one project skill. A rule is
 * used by one suggestion only, paths first. Advice only: the draft is printed, never written.
 */
export function suggestSkillsFromRules(rules: readonly LearnedRule[]): ToolSuggestion[] {
  const used = new Set<string>();
  const suggestions: ToolSuggestion[] = [];
  const byPath = new Map<string, string[]>();
  for (const rule of rules) {
    const [scope] = rule.paths;
    if (scope !== undefined) byPath.set(scope, [...(byPath.get(scope) ?? []), rule.id]);
  }
  for (const [scope, ids] of [...byPath].sort((a, b) => b[1].length - a[1].length || compareCodeUnits(a[0], b[0]))) {
    if (ids.length < MIN_RULES_FOR_SKILL) continue;
    suggestions.push(suggestion(scope, "path scope", ids));
    for (const id of ids) used.add(id);
  }
  const byWord = new Map<string, string[]>();
  for (const rule of rules) {
    if (used.has(rule.id)) continue;
    for (const word of observationTokens(rule.statement))
      if (word.length >= MIN_KEYWORD_CHARACTERS) byWord.set(word, [...(byWord.get(word) ?? []), rule.id]);
  }
  for (const [word, ids] of [...byWord].sort((a, b) => b[1].length - a[1].length || compareCodeUnits(a[0], b[0]))) {
    const free = ids.filter((id) => !used.has(id));
    if (free.length < MIN_RULES_FOR_SKILL) continue;
    suggestions.push(suggestion(word, "keyword", free));
    for (const id of free) used.add(id);
  }
  return suggestions.slice(0, MAX_SKILL_SUGGESTIONS);
}
