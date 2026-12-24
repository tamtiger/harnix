import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runCli } from "src/cli-program.js";
import { initializeProject } from "src/commands/init.js";
import { AGENTS_MARKERS } from "src/core/managed/agents-block.js";
import { encodeForeign, FOREIGN_ENCODINGS, reencodeFile } from "test/support/encodings.js";
import { output } from "test/support/integration-fixtures.js";
import { buildLearningEntry, writeJournalFile } from "test/support/learning-fixtures.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { useTemporaryUserHomes } from "test/support/temporary-user-home.js";

const originalCwd = process.cwd();
const originalExitCode = process.exitCode;
const temporaryUserHome = useTemporaryUserHomes("harnix-encoding-home-");
const temporaryRepository = useTemporaryRepositories("harnix-encoding-project-");

afterEach(() => {
  process.chdir(originalCwd);
  process.exitCode = originalExitCode;
  vi.restoreAllMocks();
});

interface Run {
  code: number;
  out: string;
  err: string;
}

/** The public CLI from argument parsing to exit code, against an injected home. */
async function harnix(home: string, ...argv: string[]): Promise<Run> {
  const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  const code = await runCli(["node", "harnix", ...argv], {
    commandLookup: async () => true,
    environment: { CODEX_HOME: join(home, ".codex") },
    homeResolver: async () => home,
  });
  const run = { code, out: output(stdout.mock.calls), err: output(stderr.mock.calls) };
  stdout.mockRestore();
  stderr.mockRestore();
  return run;
}

async function put(path: string, content: string | Buffer): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}

const SHARED_FILES = [
  ["claude", ".claude/CLAUDE.md", "# My rules\n"],
  ["claude", ".claude/settings.json", '{ "model": "x" }\n'],
  ["codex", ".codex/AGENTS.md", "# My rules\n"],
  ["codex", ".codex/config.toml", 'model = "x"\n'],
  ["opencode", ".config/opencode/AGENTS.md", "# My rules\n"],
] as const;

describe.sequential("user files that are not UTF-8", () => {
  it.each(SHARED_FILES)("setup --%s refuses %s in every foreign encoding", async (platform, path, text) => {
    for (const encoding of FOREIGN_ENCODINGS) {
      const home = await temporaryUserHome();
      const bytes = encodeForeign(text, encoding);
      await put(join(home, path), bytes);

      const run = await harnix(home, "setup", `--${platform}`);

      expect((await readFile(join(home, path))).equals(bytes), encoding).toBe(true);
      expect(run.code, encoding).toBe(1);
      const [result] = (JSON.parse(run.out) as { platforms: { preserved: string[]; warnings: string[] }[] }).platforms;
      expect(result?.preserved.join("\n")).toContain(path.split("/").at(-1));
      expect(result?.warnings.join("\n")).toContain("save it as UTF-8");
      expect(run.err).toContain(path.split("/").at(-1));
      expect(run.out + run.err).not.toContain(home);
    }
  });

  it("setup keeps the BOM and every byte outside its own block of a UTF-8 file", async () => {
    const home = await temporaryUserHome();
    const path = join(home, ".claude", "CLAUDE.md");
    const original = Buffer.from("\ufeff# Quy tắc của tôi\r\n", "utf8");
    await put(path, original);

    const run = await harnix(home, "setup", "--claude");

    expect(run.code).toBe(0);
    const written = await readFile(path);
    expect(written.subarray(0, original.length).equals(original)).toBe(true);
    expect(written.length).toBeGreaterThan(original.length);
  });

  it.each(FOREIGN_ENCODINGS)(
    "update, doctor and uninstall keep an installed file that became %s, and uninstall works after it is saved as UTF-8",
    async (encoding) => {
      const home = await temporaryUserHome();
      const path = join(home, ".claude", "CLAUDE.md");
      await put(path, "# My rules\n");
      // `doctor --global` also inspects the project it stands in: never this repository.
      process.chdir(await temporaryRepository());
      expect((await harnix(home, "setup", "--claude")).code).toBe(0);
      const text = await readFile(path, "utf8");
      const bytes = await reencodeFile(path, encoding);

      const update = await harnix(home, "update", "--global", "--claude");
      const doctor = await harnix(home, "doctor", "--global");
      const fix = await harnix(home, "doctor", "--fix", "--global");
      const uninstall = await harnix(home, "uninstall", "--global", "--claude", "--yes");

      expect((await readFile(path)).equals(bytes)).toBe(true);
      expect(update.code).toBe(1);
      expect(update.out).toContain("save it as UTF-8");
      for (const run of [doctor, fix]) expect(run.out).toContain("global-fragment-malformed");
      const [removed] = (JSON.parse(uninstall.out) as { platforms: { preserved: string[]; removed: string[] }[] })
        .platforms;
      expect(removed?.preserved.join("\n")).toContain("~/.claude/CLAUDE.md");
      expect(removed?.removed.join("\n")).not.toContain("CLAUDE.md");

      await writeFile(path, text);
      expect((await harnix(home, "uninstall", "--global", "--claude", "--yes")).code).toBe(0);
      const cleaned = await readFile(path, "utf8");
      expect(cleaned).toContain("# My rules");
      expect(cleaned).not.toContain("HARNIX");
    },
  );

  it.each(FOREIGN_ENCODINGS)(
    "project update, doctor, learning, --run-check and --tick keep %s project files",
    async (encoding) => {
      const home = await temporaryUserHome();
      const root = await temporaryRepository();
      await initializeProject({ developer: "tam", root, yes: true });
      process.chdir(root);
      const init = ["workflow", "--init", "--mode", "full", "--title", "Encoding", "--slug", "encoding"];
      const created = await harnix(home, ...init, "--command", "node -e process.exit(0)", "--input", "AGENTS.md");
      expect(created.code).toBe(0);
      const { taskDir } = JSON.parse(created.out) as { taskDir: string };
      const agentsPath = join(root, "AGENTS.md");
      const planPath = join(root, taskDir, "plan.md");
      // An outdated block is what `update` rewrites, so an unprotected read would corrupt the user's text here.
      const outdated = (await readFile(agentsPath, "utf8")).replace(
        AGENTS_MARKERS.begin,
        `${AGENTS_MARKERS.begin}\nold`,
      );
      const agents = encodeForeign(`# Mine\n${outdated}`, encoding);
      const plan = encodeForeign("- [ ] [check-1] Slice\n", encoding);
      await writeFile(agentsPath, agents);
      await writeFile(planPath, plan);
      const learnedPath = join(root, ".harnix", "spec", "learned.md");
      const learned = encodeForeign("# Learned rules\n", encoding);
      await put(learnedPath, learned);
      const statement = "Inject the clock into every unit test for determinism";
      const recordedAt = new Date().toISOString();
      await writeJournalFile(join(root, ".harnix", "workspace", "tam", "journal"), "2099-01-01.jsonl", [
        buildLearningEntry({ id: "obs-a", status: "candidate", statement }, { id: "a-1", recordedAt }),
      ]);

      const update = await harnix(home, "update");
      const doctor = await harnix(home, "doctor");
      const promote = await harnix(home, "learning", "--promote", "obs-a", "--apply");
      const runCheck = await harnix(home, "workflow", "--run-check", "check-1");
      const tick = await harnix(home, "workflow", "--tick", "all");

      expect((await readFile(agentsPath)).equals(agents)).toBe(true);
      expect((await readFile(planPath)).equals(plan)).toBe(true);
      expect((await readFile(learnedPath)).equals(learned)).toBe(true);
      expect(promote.code).toBe(2);
      expect(promote.err).toContain(".harnix/spec/learned.md is not UTF-8");
      // The pass is still recorded; only the tick is skipped.
      expect(JSON.parse(runCheck.out)).toMatchObject({ result: "pass", exitCode: 0 });
      expect(runCheck.code).toBe(0);
      expect(update.code).toBe(0);
      expect((JSON.parse(update.out) as { agentsFile: unknown }).agentsFile).toEqual({
        state: "preserved",
        hint: expect.stringContaining("UTF-8"),
      });
      await expect(readdir(join(root, ".harnix", "tmp", "backups"))).rejects.toMatchObject({ code: "ENOENT" });
      expect(JSON.parse(doctor.out)).toMatchObject({ generator: "harnix", project: { status: "ready" } });
      expect(tick.code).toBe(2);
      expect(tick.err).toContain("plan.md is not UTF-8");
    },
  );
});
