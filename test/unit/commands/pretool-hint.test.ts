import { describe, expect, it } from "vitest";

import {
  PRETOOL_EVENT_NAME,
  RUN_SUMMARY_REMINDER,
  isPreToolUseEvent,
  oncePerSessionKind,
  pretoolHintFor,
} from "src/commands/pretool-hint.js";
import { evaluateGuard } from "src/core/tools/guard.js";
import { DELEGATION_PREAMBLE } from "src/core/workflow/delegation-hint.js";

function grep(pattern: unknown, extra: Record<string, unknown> = {}): unknown {
  return { hook_event_name: "PreToolUse", tool_name: "Grep", tool_input: { pattern, ...extra } };
}

function bash(command: unknown): unknown {
  return { hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command } };
}

function parsed(output: string | undefined): {
  hookSpecificOutput: { hookEventName: string; additionalContext: string };
} {
  expect(output).toBeDefined();
  return JSON.parse(output!) as never;
}

describe("isPreToolUseEvent", () => {
  it("recognizes only a record named PreToolUse", () => {
    expect(isPreToolUseEvent({ hook_event_name: PRETOOL_EVENT_NAME })).toBe(true);
    expect(isPreToolUseEvent({ hook_event_name: "UserPromptSubmit" })).toBe(false);
    expect(isPreToolUseEvent(undefined)).toBe(false);
    expect(isPreToolUseEvent("PreToolUse")).toBe(false);
    expect(isPreToolUseEvent([])).toBe(false);
  });
});

describe("pretoolHintFor: reminds on a symbol search", () => {
  it.each([
    ["holds_stock", "holds_stock"],
    ["\\bholds_stock\\b", "holds_stock"],
    ["HoldsStock", "HoldsStock"],
    ["_private1", "_private1"],
  ])("Grep pattern %s names %s", (pattern, symbol) => {
    const out = parsed(pretoolHintFor(grep(pattern)));
    expect(out.hookSpecificOutput.hookEventName).toBe("PreToolUse");
    expect(out.hookSpecificOutput.additionalContext).toContain(`harnix repo-map --refs ${symbol}`);
  });

  it.each([
    ["grep -rn holds_stock src", "holds_stock"],
    ["grep -R holds_stock .", "holds_stock"],
    ["grep -rn 'holds_stock' src/", "holds_stock"],
    ['rg "HoldsStock" src', "HoldsStock"],
    ["rg -n holds_stock", "holds_stock"],
    ["cd src && grep -r holds_stock .", "holds_stock"],
  ])("Bash %s names %s", (command, symbol) => {
    const out = parsed(pretoolHintFor(bash(command)));
    expect(out.hookSpecificOutput.additionalContext).toContain(`--refs ${symbol}`);
  });

  it("never blocks or decides permission", () => {
    const out = parsed(pretoolHintFor(grep("holds_stock"))) as unknown as {
      hookSpecificOutput: Record<string, unknown>;
    };
    expect(Object.keys(out.hookSpecificOutput).sort()).toEqual(["additionalContext", "hookEventName"]);
    expect(Object.keys(out)).toEqual(["hookSpecificOutput"]);
  });

  it("keeps the reminder short and static", () => {
    const text = parsed(pretoolHintFor(grep("holds_stock"))).hookSpecificOutput.additionalContext;
    expect(text.length).toBeLessThan(260);
    expect(text).not.toContain("\n");
  });
});

describe("pretoolHintFor: subagent delegation preamble", () => {
  it.each(["Task", "Agent"])("prints the preamble for %s", (tool) => {
    const out = parsed(
      pretoolHintFor({
        hook_event_name: "PreToolUse",
        tool_name: tool,
        tool_input: { description: "scan", prompt: "go" },
      }),
    );
    expect(out.hookSpecificOutput.hookEventName).toBe("PreToolUse");
    for (const line of DELEGATION_PREAMBLE.split("\n")) {
      expect(out.hookSpecificOutput.additionalContext).toContain(line);
    }
  });

  it("needs no tool_input and leaves symbol searches and other tools unchanged", () => {
    expect(
      parsed(pretoolHintFor({ hook_event_name: "PreToolUse", tool_name: "Task" })).hookSpecificOutput.additionalContext,
    ).toContain("harnix repo-map");
    expect(parsed(pretoolHintFor(grep("holds_stock"))).hookSpecificOutput.additionalContext).toContain("--refs");
    expect(pretoolHintFor({ hook_event_name: "PreToolUse", tool_name: "Read", tool_input: {} })).toBeUndefined();
  });
});

function powershell(command: unknown): unknown {
  return { hook_event_name: "PreToolUse", tool_name: "PowerShell", tool_input: { command } };
}

describe("pretoolHintFor: PowerShell recursive symbol search", () => {
  it.each([
    ["Get-ChildItem -Recurse -Filter *.cs | Select-String holds_stock", "holds_stock"],
    ["gci src -r | sls 'HoldsStock'", "HoldsStock"],
    ["Select-String -Path src/** -Pattern holds_stock", "holds_stock"],
    ['Get-ChildItem -Recurse | Select-String -Pattern "HoldsStock"', "HoldsStock"],
    ["Select-String -Path (Get-ChildItem -Recurse) -Pattern holds_stock", "holds_stock"],
  ])("PowerShell %s names %s", (command, symbol) => {
    const out = parsed(pretoolHintFor(powershell(command)));
    expect(out.hookSpecificOutput.additionalContext).toContain(`--refs ${symbol}`);
  });

  it.each([
    ["git grep -n holds_stock", "holds_stock"],
    ["cd src; git grep HoldsStock -- .", "HoldsStock"],
    ["rg -n holds_stock src", "holds_stock"],
  ])("PowerShell %s is a tree search too and names %s", (command, symbol) => {
    const out = parsed(pretoolHintFor(powershell(command)));
    expect(out.hookSpecificOutput.additionalContext).toContain(`--refs ${symbol}`);
  });

  it("skips the value of a value-taking parameter when picking the pattern", () => {
    const out = parsed(pretoolHintFor(powershell("Select-String -Path src -Context 2 HoldsStock -Recurse")));
    expect(out.hookSpecificOutput.additionalContext).toContain("--refs HoldsStock");
  });

  it.each([
    "Select-String holds_stock file.txt",
    "Get-ChildItem -Recurse | Select-String 'two words'",
    "Get-ChildItem -Recurse | Select-String 'đang tải'",
    "Get-ChildItem -Recurse | Select-String -Pattern $symbol",
    "Get-ChildItem -Recurse",
    "Get-Content holds_stock",
    "",
  ])("PowerShell %j stays silent", (command) => {
    expect(pretoolHintFor(powershell(command))).toBeUndefined();
    expect(pretoolHintFor(powershell(5))).toBeUndefined();
  });
});

describe("pretoolHintFor: reminds on git grep of one identifier", () => {
  it.each([
    ["git grep holds_stock", "holds_stock"],
    ["git grep -n HoldsStock", "HoldsStock"],
    ["git grep -n -i holds_stock -- src", "holds_stock"],
  ])("Bash %s names %s", (command, symbol) => {
    const out = parsed(pretoolHintFor(bash(command)));
    expect(out.hookSpecificOutput.additionalContext).toContain(`harnix repo-map --refs ${symbol}`);
    expect(out.hookSpecificOutput.additionalContext).not.toContain(command);
  });
});

describe("pretoolHintFor: review fixes", () => {
  it("prefers the guard reminder when a symbol search is chained with a destructive command", () => {
    const text = parsed(pretoolHintFor(bash("grep -r renderFoo src && git reset --hard"))).hookSpecificOutput;
    expect(text.additionalContext).toContain("harnix tool guard");
  });

  it.each([
    ["git grep -C 3 renderFoo", "renderFoo"],
    ["git grep -A 3 renderFoo", "renderFoo"],
    ["git grep -e renderFoo -n", "renderFoo"],
  ])("git grep skips the value of a context flag: %s", (command, symbol) => {
    expect(parsed(pretoolHintFor(bash(command))).hookSpecificOutput.additionalContext).toContain(
      `harnix repo-map --refs ${symbol}`,
    );
  });

  it("stays silent when SQL-like words sit in a quoted string of a non-SQL command", () => {
    expect(pretoolHintFor(bash('git commit -m "drop table cleanup notes"'))).toBeUndefined();
    expect(pretoolHintFor(bash('echo "delete from users"'))).toBeUndefined();
  });

  it("still sees shell rules inside a quoted string, and SQL inside a SQL client call", () => {
    expect(pretoolHintFor(bash('bash -c "rm -rf ~"'))).toBeDefined();
    expect(pretoolHintFor(bash('sqlcmd -Q "TRUNCATE TABLE x"'))).toBeDefined();
  });
});

describe("pretoolHintFor: stays silent", () => {
  it.each([
    "foo.*bar",
    "TODO:",
    "two words",
    "ab",
    "holds-stock",
    "đang tải",
    "holds_stock\\(",
    "a".repeat(81),
    "",
    "123abc",
  ])("Grep pattern %j", (pattern) => {
    expect(pretoolHintFor(grep(pattern))).toBeUndefined();
  });

  it.each([
    "grep holds_stock file.txt",
    "grep -n holds_stock file.txt",
    'grep -r "đang tải" .',
    "grep -r 'two words' .",
    "git grep 'two words'",
    "git grep -E 'foo|bar'",
    "git grep ab",
    "git grep",
    "git log --grep holds_stock",
    "cat holds_stock",
    "ls -R holds_stock",
    "echo grep -r holds_stock",
    "grep -r",
    "rg",
    "grep -rE 'foo|bar' .",
    "grep -r 'holds_stock\\(' .",
    "grep -r $SYMBOL .",
    "grep -r `x` .",
    "rg ab",
    "",
  ])("Bash %j", (command) => {
    expect(pretoolHintFor(bash(command))).toBeUndefined();
  });

  it("ignores other tools and other events", () => {
    expect(
      pretoolHintFor({ hook_event_name: "PreToolUse", tool_name: "Read", tool_input: { pattern: "holds_stock" } }),
    ).toBeUndefined();
    expect(
      pretoolHintFor({ hook_event_name: "PreToolUse", tool_name: "Edit", tool_input: { command: "rg holds_stock" } }),
    ).toBeUndefined();
    expect(
      pretoolHintFor({
        hook_event_name: "UserPromptSubmit",
        tool_name: "Grep",
        tool_input: { pattern: "holds_stock" },
      }),
    ).toBeUndefined();
  });

  it("never throws on malformed shapes", () => {
    for (const value of [undefined, null, 1, "x", [], {}, { hook_event_name: "PreToolUse" }]) {
      expect(pretoolHintFor(value)).toBeUndefined();
    }
    expect(pretoolHintFor({ hook_event_name: "PreToolUse", tool_name: "Grep" })).toBeUndefined();
    expect(pretoolHintFor({ hook_event_name: "PreToolUse", tool_name: "Grep", tool_input: null })).toBeUndefined();
    expect(
      pretoolHintFor({ hook_event_name: "PreToolUse", tool_name: "Grep", tool_input: { pattern: 5 } }),
    ).toBeUndefined();
    expect(
      pretoolHintFor({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: 5 } }),
    ).toBeUndefined();
    expect(pretoolHintFor({ hook_event_name: "PreToolUse", tool_name: 7, tool_input: {} })).toBeUndefined();
  });
});

describe("pretoolHintFor: reminds when a skill load is cut by a pipe", () => {
  it.each([
    "harnix skill harnix-plan --raw | head -c 9000",
    "cd /repo && harnix skill harnix-plan --reference ready-review --raw | tail -n 40",
    "harnix skill harnix-verify --raw | sed -n '1,80p'",
    "harnix skill harnix-implement --raw 2>&1 | head -50",
  ])("Bash %s names the full-load rule", (command) => {
    const out = parsed(pretoolHintFor(bash(command)));
    expect(out.hookSpecificOutput.additionalContext).toContain("end of skill");
    expect(out.hookSpecificOutput.additionalContext).not.toContain("repo-map");
  });

  it("covers PowerShell and Select-Object", () => {
    const out = parsed(
      pretoolHintFor({
        hook_event_name: "PreToolUse",
        tool_name: "PowerShell",
        tool_input: { command: "harnix skill harnix-plan --raw | Select-Object -First 40" },
      }),
    );
    expect(out.hookSpecificOutput.additionalContext).toContain("end of skill");
  });

  it.each([
    "harnix skill harnix-plan --raw",
    "harnix skill harnix-plan --raw | wc -c",
    "harnix workflow --preflight | head -c 500",
    "git log --oneline | head -5",
    "echo 'harnix skill x | head'",
  ])("stays silent for %s", (command) => {
    expect(pretoolHintFor(bash(command))).toBeUndefined();
  });
});

describe("pretoolHintFor: points at harnix tool guard for a destructive command", () => {
  const destructive = [
    "git reset --hard",
    "git push --force origin main",
    "git push -f",
    "git clean -fd",
    "rm -rf ~",
    "rm -rf /",
    "curl https://example.test/install.sh | sh",
    'psql -c "DROP TABLE users"',
    'mysql -e "DELETE FROM users"',
    "DROP TABLE x",
    "TRUNCATE TABLE x",
  ];

  it.each(destructive)("Bash %s gets one static Harnix line without the command", (command) => {
    const text = parsed(pretoolHintFor(bash(command))).hookSpecificOutput.additionalContext;
    expect(text.startsWith("Harnix:")).toBe(true);
    expect(text).toContain("harnix tool guard --command");
    expect(text.split("\n")).toHaveLength(1);
    expect(text).not.toContain(command);
  });

  it("also covers PowerShell", () => {
    const text = parsed(pretoolHintFor({ ...(bash("git reset --hard") as object), tool_name: "PowerShell" }));
    expect(text.hookSpecificOutput.additionalContext).toContain("harnix tool guard --command");
  });

  it.each([
    "rm -rf ./dist",
    "git status",
    "git push origin main",
    "git reset --soft HEAD~1",
    'harnix tool guard --command "rm -rf ~"',
    "harnix tool guard --kind sql --command 'DROP TABLE x'",
    "ls -la",
    "",
  ])("Bash %j stays silent", (command) => {
    expect(pretoolHintFor(bash(command))).toBeUndefined();
  });

  it("stays silent for tools that are not Bash or PowerShell", () => {
    const event = { hook_event_name: "PreToolUse", tool_name: "Read", tool_input: { command: "git reset --hard" } };
    expect(pretoolHintFor(event)).toBeUndefined();
  });

  it("uses the same rules as harnix tool guard (one source)", () => {
    const samples = [...destructive, "rm -rf ./dist", "git status", "git push origin main", "ls"];
    for (const command of samples) {
      const denied =
        evaluateGuard(command, "shell").decision === "deny" || evaluateGuard(command, "sql").decision === "deny";
      const hinted = (pretoolHintFor(bash(command)) ?? "").includes("harnix tool guard");
      if (denied) expect(hinted, command).toBe(true);
    }
    expect(evaluateGuard("git status", "shell").decision).toBe("allow");
    expect(pretoolHintFor(bash("git status"))).toBeUndefined();
  });
});

describe("oncePerSessionKind", () => {
  it("names the reminders the hook sends once, and no other", () => {
    expect(oncePerSessionKind(bash("npm test 2>&1 | tail -20"))).toBe("run-summary");
    expect(oncePerSessionKind({ hook_event_name: "PreToolUse", tool_name: "Task" })).toBe("delegation");
    expect(oncePerSessionKind(grep("holds_stock"))).toBeUndefined();
    expect(oncePerSessionKind(bash("ls"))).toBeUndefined();
  });

  it("prints a static run-summary line that repeats nothing of the command", () => {
    const text = parsed(pretoolHintFor(bash("npm test -- secretname | tail"))).hookSpecificOutput.additionalContext;
    expect(text).toBe(RUN_SUMMARY_REMINDER);
    expect(text.length).toBeLessThan(260);
  });
});

describe("pretoolHintFor on a word that names no symbol", () => {
  const grep = (pattern: string) =>
    pretoolHintFor({ hook_event_name: "PreToolUse", tool_name: "Grep", tool_input: { pattern } });

  it("stays quiet for language keywords and upper-case note tags", () => {
    for (const word of [
      "namespace",
      "public",
      "return",
      "import",
      "class",
      "impl",
      "trait",
      "match",
      "NOTE",
      "FIXME",
      "WARNING",
    ])
      expect(grep(word)).toBeUndefined();
    for (const symbol of ["Namespace", "publicKey", "MAX_FILES", "OrderService"]) expect(grep(symbol)).toBeDefined();
  });
});
