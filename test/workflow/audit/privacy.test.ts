import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  antigravityTool,
  claudeResult,
  claudeTool,
  codexShell,
  jsonl,
  kiroCall,
  kiroResult,
  makeHome,
} from "test/support/audit-fixtures.js";
import { audit } from "test/support/audit-modules.js";

const SECRET = "sk-live-FAKE0123456789SECRET"; // harnix-ignore-secret: fake value on purpose
const PRIVATE_SKILL = "harnix-private-skill-name";
const PRIVATE_TOPIC = "private-topic-value";
const PRIVATE_FLAG = "--my-private-flag-value";
const PRIVATE_MESSAGE = `exploded while reading ${SECRET} at /very/private/path`;

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

/** A home with a Harnix repository and one hostile session for every agent the audit reads. */
function hostileHome(): { home: string; repo: string } {
  const home = makeHome({});
  directories.push(home);
  const repo = join(home, "company-secret-repo");
  mkdirSync(join(repo, ".harnix"), { recursive: true });
  writeFileSync(join(repo, ".harnix", "config.yaml"), "version: 1\n");
  const put = (relative: string, text: string) => {
    mkdirSync(join(home, relative, ".."), { recursive: true });
    writeFileSync(join(home, relative), text);
  };
  const badCommand = `harnix workflow --set-check c ${PRIVATE_FLAG} --reason ${SECRET}`;
  put(
    ".claude/projects/p/one.jsonl",
    jsonl(
      claudeTool("Bash", { command: badCommand }, "t1", repo),
      claudeResult("t1", `{"ok":false,"error":{"message":"${PRIVATE_MESSAGE}"}}`, true),
      claudeTool("Bash", { command: `harnix skill ${PRIVATE_SKILL} --raw` }, "t2", repo),
      claudeTool("Bash", { command: `harnix skill harnix-plan --reference ${PRIVATE_TOPIC}` }, "t5", repo),
      claudeTool("Edit", { file_path: join(repo, "src", "secret-name.ts") }, "t3", repo),
      claudeTool("Read", { file_path: join(repo, "src", "secret-name.ts") }, "t4", repo),
    ),
  );
  put(
    ".gemini/antigravity-cli/brain/b1/.system_generated/logs/transcript_full.jsonl",
    jsonl(
      antigravityTool([
        { name: "run_command", args: { CommandLine: badCommand } },
        { name: "write_file", args: { Path: join(repo, "src", "secret-name.ts") } },
      ]),
      { type: "GENERIC", source: "MODEL", content: `{"ok":false,"error":{"message":"${PRIVATE_MESSAGE}"}}` },
    ),
  );
  put(
    ".kiro/sessions/h/sess_1/messages.jsonl",
    jsonl(
      kiroCall("execute_pwsh", { command: badCommand, cwd: repo }, "k1"),
      kiroResult("k1", `{"ok":false,"error":{"message":"${PRIVATE_MESSAGE}"}}`, true),
    ),
  );
  put(".codex/sessions/2026/11/30/rollout-1.jsonl", jsonl(codexShell(badCommand)));
  return { home, repo };
}

function outputs(home: string): string[] {
  const texts: string[] = [];
  for (const format of ["json", "markdown"]) {
    let out = "";
    audit.main(["--home", home, "--format", format], (text) => (out += text));
    texts.push(out);
  }
  return texts;
}

describe("the report never repeats what it read", () => {
  it("contains no path, secret, command text, flag value, error message or unknown skill name", () => {
    const { home, repo } = hostileHome();

    for (const text of outputs(home)) {
      for (const leaked of [
        PRIVATE_TOPIC,
        home,
        repo,
        "company-secret-repo",
        "secret-name",
        SECRET,
        PRIVATE_SKILL,
        PRIVATE_FLAG,
        "very/private",
        "exploded",
      ])
        expect(text).not.toContain(leaked);
      expect(text).not.toMatch(/[A-Za-z]:[\\/]/u);
      expect(text).not.toContain("\\\\");
    }
  });

  it("still counts what it saw: the failures fall into the closed kind list and the unknown skill is only counted", () => {
    const { home } = hostileHome();
    let out = "";
    audit.main(["--home", home, "--agent", "claude"], (text) => (out += text));
    const claude = (JSON.parse(out) as { agents: { claude: { counters: Record<string, unknown> } } }).agents.claude;

    expect(claude.counters).toMatchObject({ harnixFailures: 1, errorKinds: { "cli-other": 1 }, unknownSkills: 1 });
  });

  it("does not echo the --compare file path or its content", () => {
    const { home } = hostileHome();
    const earlier = join(home, "earlier-private-name.json");
    writeFileSync(earlier, JSON.stringify({ agents: { claude: { rates: { briefWrites: { rate: SECRET } } } } }));
    let out = "";

    audit.main(["--home", home, "--agent", "claude", "--compare", earlier], (text) => (out += text));

    expect(out).not.toContain("earlier-private-name");
    expect(out).not.toContain(SECRET);
  });
});

describe("the audit stays read-only and local", () => {
  const scripts = join(import.meta.dirname, "..", "..", "..", "scripts");
  const sources = (directory: string): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? sources(join(directory, entry.name))
        : entry.name.endsWith(".mjs") && /audit/u.test(join(directory, entry.name))
          ? [join(directory, entry.name)]
          : [],
    );

  it("uses no API that writes, runs a process or reaches the network", () => {
    const files = [join(scripts, "audit-agent-usage.mjs"), ...sources(join(scripts, "audit"))];
    const forbidden =
      /writeFile|appendFile|mkdirSync|unlinkSync|rmSync|renameSync|copyFile|child_process|spawn|execSync|execFile|fetch\(|node:https?|node:net|node:dgram|WebSocket/u;

    expect(files.length).toBeGreaterThan(8);
    for (const file of files) expect(readFileSync(file, "utf8"), file).not.toMatch(forbidden);
  });
});
