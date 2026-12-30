/**
 * Recognizes `harnix` in the text of a shell call, for counting only: the command itself never leaves a reader. A call
 * counts when `harnix` is in command position, so a search for the word does not.
 */
const INVOCATION = /(?:^|[;&|\n(]\s*)harnix(?:\.cmd|\.ps1)?[ \t]+([^;&|\n]*)/gu;

/** These run another command, so their failure is that command's, usually a red test. */
const WRAPPERS = /^tool[ \t]+(?:run-summary|with-server|prove-test)\b|--run-checks?\b/u;

const invocations = (command: string): string[] => [...command.matchAll(INVOCATION)].map((match) => match[1] ?? "");

/** Whole skills loaded through the CLI: `harnix skill <name> --raw`. */
export function cliSkillLoadsIn(command: string): number {
  return invocations(command).filter((rest) => /^skill[ \t].*--raw\b/u.test(rest)).length;
}

/** Whether the call runs a harnix command of its own, so a failure is Harnix's refusal or finding. */
export function runsHarnix(command: string): boolean {
  return invocations(command).some((rest) => !WRAPPERS.test(rest));
}

/** Follows the shell calls of one transcript: what each loads, and which failed ones were harnix commands. */
export function harnixCounter(): {
  call: (id: string, command: unknown) => void;
  failed: (id: string) => void;
  counts: () => { cliSkillLoads: number; harnixErrors: number };
} {
  const harnixCalls = new Set<string>();
  let cliSkillLoads = 0;
  let harnixErrors = 0;
  return {
    call: (id, command) => {
      if (typeof command !== "string") return;
      cliSkillLoads += cliSkillLoadsIn(command);
      if (runsHarnix(command)) harnixCalls.add(id);
    },
    failed: (id) => {
      if (harnixCalls.has(id)) harnixErrors += 1;
    },
    counts: () => ({ cliSkillLoads, harnixErrors }),
  };
}
