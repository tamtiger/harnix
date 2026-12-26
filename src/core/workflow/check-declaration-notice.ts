import type { ValidationCheckV3 } from "src/core/tasks/task.js";
import { readInputFiles } from "src/core/verification/input-files.js";

type DeclaredCheck = Pick<ValidationCheckV3, "id" | "inputs"> & { command?: string | undefined };

/** `src/**+test/**`: globs joined as in a `--with-check` spec. A lone `+page.svelte` is an ordinary file name. */
function joinedGlobs(input: string): string[] | undefined {
  const parts = input.split("+");
  return parts.length > 1 && parts.every((part) => /[*/]/u.test(part) && !part.endsWith("/")) ? parts : undefined;
}

/** Whether the command holds a shell operator outside quotes; `a|b` without spaces is left alone (a test name filter). */
export function hasShellOperator(command: string): boolean {
  const bare = command.replace(/"[^"]*"|'[^']*'/gu, "_");
  return /&&|\|\||;(?=\s|$)|(?:^|\s)\|(?=\s|$)/u.test(bare);
}

/**
 * What will go wrong with a check that was just declared, said now rather than at its first run: an input that matches
 * no file and a command that needs a shell. Information only: a test file often does not exist yet while planning.
 */
export async function declarationNotices(root: string, checks: readonly DeclaredCheck[]): Promise<string[]> {
  const files = readInputFiles(root);
  const notices: string[] = [];
  for (const check of checks) {
    for (const input of check.inputs) {
      if ((await files.match(input)).length > 0) continue;
      const parts = joinedGlobs(input);
      const fix =
        parts === undefined
          ? "check the spelling, or create the file before the check runs"
          : `one --input takes one glob, so repeat the flag: ${parts.map((part) => `--input "${part}"`).join(" ")}`;
      notices.push(`check ${check.id}: input "${input}" matches no file yet; ${fix}.`);
    }
    if (check.command !== undefined && hasShellOperator(check.command))
      notices.push(
        `check ${check.id}: the command runs without a shell, so its operator (&&, ||, | or ;) would be passed as an argument; declare one check per command, or --command 'bash -c "<commands>"'.`,
      );
  }
  return notices;
}

/** Prints the notices on stderr; a problem while looking never fails the save that already happened. */
export async function noteDeclaredChecks(root: string, checks: readonly DeclaredCheck[]): Promise<void> {
  const notices = await declarationNotices(root, checks).catch(() => []);
  for (const notice of notices) process.stderr.write(`notice: ${notice}\n`);
}
