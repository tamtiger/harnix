import type { LearnedRule } from "src/core/journal/learned-spec.js";
import { observationTokens } from "src/core/journal/learning-similarity.js";
import { compareCodeUnits } from "src/utils/order.js";

/** A promoted rule shares at least this share of the note's words with it. */
export const OVERLAP_THRESHOLD = 0.6;
const MAX_OVERLAPS = 5;

export interface LearnedOverlap {
  id: string;
  /** Share of the note's words the rule also contains, rounded to two decimals. */
  score: number;
}

/** What to do with a note that a promoted rule already covers; the reviewer chooses, nothing is applied. */
export const OVERLAP_HINT =
  "A promoted rule already covers most of this note. Choose one: Save (it adds something new), Improve (reword it), Absorb into the existing rule, or Drop (--reject).";

/**
 * Promoted rules whose words cover at least {@link OVERLAP_THRESHOLD} of the note's words (accents, case and
 * punctuation ignored), best first. A hint for the reviewer only; it never blocks `--promote`.
 */
export function learnedOverlaps(rules: readonly LearnedRule[], statement: string): LearnedOverlap[] {
  const tokens = observationTokens(statement);
  if (tokens.size === 0) return [];
  const overlaps: LearnedOverlap[] = [];
  for (const rule of rules) {
    const other = observationTokens(rule.statement);
    let shared = 0;
    for (const token of tokens) if (other.has(token)) shared += 1;
    const score = Math.round((shared / tokens.size) * 100) / 100;
    if (score >= OVERLAP_THRESHOLD) overlaps.push({ id: rule.id, score });
  }
  return overlaps
    .sort((left, right) => right.score - left.score || compareCodeUnits(left.id, right.id))
    .slice(0, MAX_OVERLAPS);
}
