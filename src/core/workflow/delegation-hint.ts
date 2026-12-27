/**
 * The one fixed line preflight prints for every task. The cheapest-model subagent tool exists on several platforms but
 * no instruction tells an agent to use it for bulk collection, so this names the work and the reference to load.
 */
export const DELEGATION_HINT =
  "Delegate bulk collection (reading, searching, long check runs) to the cheapest-model subagent with `harnix skill harnix-plan --reference delegation`; the main model synthesizes, decides and writes workflow state. A subagent prompt names its first `harnix repo-map` command.";

/**
 * The four-line preamble to paste into a subagent prompt. The `delegation` reference opens with these exact lines and
 * the `PreToolUse` hook prints them when a subagent tool is about to run, so both point at repo-map, stay read-only and carry
 * the user's own limits, which a subagent never sees unless the brief repeats them.
 */
export const DELEGATION_PREAMBLE = [
  "Use `harnix repo-map --query`, `--refs <symbol>`, or `--outline <path> --symbol <name> --body` before reading whole files.",
  "Stay read-only unless this brief asks for an edit.",
  "User limits, word for word: <copy every limit and prohibition the user gave that applies here, or `none`>.",
  "Return verified facts as `file:line`, then inferences, then unknowns.",
].join("\n");
