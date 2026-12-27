import { runGit } from "src/utils/git.js";

/**
 * Paths Git reports as changed, relative to `projectRoot` (Git prints them from its top level, so the part of the
 * path above `projectRoot` is cut and files outside it are dropped); NUL-separated, so a space or quote in a name
 * survives. Undefined when Git cannot say.
 */
export async function changedFiles(projectRoot: string): Promise<string[] | undefined> {
  try {
    // runGit turns off repository-configured programs (core.fsmonitor) and bounds time and output.
    const prefix = (await runGit(projectRoot, ["rev-parse", "--show-prefix"])).trim();
    const stdout = await runGit(projectRoot, ["status", "--porcelain", "-z"], 10_000);
    const entries = stdout.split("\0").filter((entry) => entry !== "");
    const files: string[] = [];
    for (let index = 0; index < entries.length; index += 1) {
      const entry = entries[index] as string;
      const path = entry.slice(3);
      // An untracked directory that is the whole Harnix root reports as the prefix itself.
      if (path.startsWith(prefix)) files.push(path.slice(prefix.length) || ".");
      // A rename or copy is followed by its original path, which is not a changed file of its own.
      if (/[RC]/u.test(entry.slice(0, 2))) index += 1;
    }
    return files;
  } catch {
    return undefined;
  }
}
