import { mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { inspectPlatform, type DoctorTarget } from "src/core/doctor/global-inspect.js";
import { setupGlobal } from "src/core/global/setup.js";
import { globalTargets } from "src/core/global/targets.js";
import { resolveUserPlatformRoots } from "src/core/platform/user-paths.js";
import { acquireHarnixFileLock } from "src/utils/file-lock.js";
import { reencodeFile } from "test/support/encodings.js";
import { useTemporaryUserHomes } from "test/support/temporary-user-home.js";

const temporaryUserHome = useTemporaryUserHomes("harnix-inspect-");

const desired = (content: string) => [
  { path: "skills/harnix-plan/SKILL.md", sourceId: "s", kind: "file" as const, content },
];
const plans = (content: string) => ({ desired: () => desired(content), memberMatchers: () => undefined });

async function install(platform: "claude" | "codex", content: string) {
  const home = await temporaryUserHome();
  const homeResolver = () => Promise.resolve(home);
  await setupGlobal({
    platforms: [platform],
    plans: plans(content),
    generatorVersion: "2.0.0",
    commandLookup: () => Promise.resolve(true),
    lockAcquirer: acquireHarnixFileLock,
    homeResolver,
    environment: {},
  });
  const roots = await resolveUserPlatformRoots({ homeResolver, environment: {} });
  return { home, roots };
}

const targetsOf = (
  platform: "claude" | "codex",
  roots: Awaited<ReturnType<typeof install>>["roots"],
  content: string,
) => globalTargets([platform], roots).map((target): DoctorTarget => ({ ...target, desired: desired(content) }));

describe("global integration inspection", () => {
  it("reports an owned file that is not UTF-8 as malformed instead of failing", async () => {
    const { home, roots } = await install("claude", "x");
    await reencodeFile(join(home, ".claude", "skills", "harnix-plan", "SKILL.md"), "utf16-bom");

    const result = await inspectPlatform("claude", targetsOf("claude", roots, "x"), roots, "2.0.0");

    expect(result.findings).toContainEqual(
      expect.objectContaining({
        code: "global-fragment-malformed",
        path: "~/.claude/skills/harnix-plan/SKILL.md",
        message: expect.stringContaining("UTF-8"),
      }),
    );
  });

  it("reports not-installed when no target carries a valid sidecar", async () => {
    const home = await temporaryUserHome();
    const roots = await resolveUserPlatformRoots({ homeResolver: () => Promise.resolve(home), environment: {} });

    const result = await inspectPlatform("claude", targetsOf("claude", roots, "x"), roots, "2.0.0");

    expect(result.state).toBe("not-installed");
    expect(result.findings.map((item) => item.code)).toContain("global-not-installed");
  });

  it("reports an unchanged install as healthy", async () => {
    const { roots } = await install("claude", "v1");

    const result = await inspectPlatform("claude", targetsOf("claude", roots, "v1"), roots, "2.0.0");

    expect(result).toMatchObject({ platform: "claude", state: "healthy", findings: [] });
  });

  it("reports an outdated install as drifted with a fixable finding", async () => {
    const { roots } = await install("claude", "v1");

    const result = await inspectPlatform("claude", targetsOf("claude", roots, "v2"), roots, "2.0.0");

    expect(result.state).toBe("drifted");
    expect(result.findings).toContainEqual(expect.objectContaining({ code: "global-managed-outdated", fixable: true }));
  });

  it("reports a user edit as modified and an obsolete owned file as obsolete", async () => {
    const { home, roots } = await install("claude", "v1");
    await writeFile(join(home, ".claude", "skills", "harnix-plan", "SKILL.md"), "user edit");

    const modified = await inspectPlatform("claude", targetsOf("claude", roots, "v2"), roots, "2.0.0");
    expect(modified.findings.map((item) => item.code)).toContain("global-managed-modified");

    const retired = await inspectPlatform(
      "claude",
      globalTargets(["claude"], roots).map((target): DoctorTarget => ({ ...target, desired: [] })),
      roots,
      "2.0.0",
    );
    expect(retired.findings.map((item) => item.code)).toContain("global-managed-obsolete");
  });

  it("warns when an owned file of a relocated root really lives outside it through a junction", async () => {
    const home = await temporaryUserHome();
    const profile = join(home, "profile");
    const shared = join(home, ".claude", "skills");
    await mkdir(profile, { recursive: true });
    await mkdir(shared, { recursive: true });
    await symlink(shared, join(profile, "skills"), process.platform === "win32" ? "junction" : "dir");
    const homeResolver = () => Promise.resolve(home);
    const environment = { CLAUDE_CONFIG_DIR: profile };
    await setupGlobal({
      platforms: ["claude"],
      plans: plans("v1"),
      generatorVersion: "2.0.0",
      commandLookup: () => Promise.resolve(true),
      lockAcquirer: acquireHarnixFileLock,
      homeResolver,
      environment,
    });
    const roots = await resolveUserPlatformRoots({ homeResolver, environment });

    const result = await inspectPlatform("claude", targetsOf("claude", roots, "v1"), roots, "2.0.0");

    expect(result.findings).toContainEqual(
      expect.objectContaining({ code: "global-managed-linked-outside-root", severity: "warning", fixable: false }),
    );
  });

  it("flags a non-empty shadowing file from the registry", async () => {
    const { home, roots } = await install("codex", "v1");
    await mkdir(join(home, ".codex"), { recursive: true });
    await writeFile(join(home, ".codex", "AGENTS.override.md"), "override");

    const result = await inspectPlatform("codex", targetsOf("codex", roots, "v1"), roots, "2.0.0");

    expect(result.findings).toContainEqual(
      expect.objectContaining({ code: "codex-agents-override-shadowed", severity: "warning" }),
    );
  });
});

describe("a platform root with nothing left in it", () => {
  it("is one missing-surface finding for the root, not one per file", async () => {
    const home = await temporaryUserHome();
    const homeResolver = () => Promise.resolve(home);
    const two = [
      ...desired("x"),
      { path: "skills/harnix-debug/SKILL.md", sourceId: "d", kind: "file" as const, content: "y" },
    ];
    await setupGlobal({
      platforms: ["antigravity"],
      plans: { desired: () => two, memberMatchers: () => undefined },
      generatorVersion: "2.0.0",
      commandLookup: () => Promise.resolve(true),
      lockAcquirer: acquireHarnixFileLock,
      homeResolver,
      environment: {},
    });
    await rm(join(home, ".gemini", "config"), { force: true, recursive: true });
    const roots = await resolveUserPlatformRoots({ homeResolver, environment: {} });
    const targets = globalTargets(["antigravity"], roots).map((target): DoctorTarget => ({ ...target, desired: two }));

    const result = await inspectPlatform("antigravity", targets, roots, "2.0.0");

    expect(result.state).toBe("drifted");
    const missing = result.findings.filter((item) => item.code === "global-managed-missing");
    expect(missing).toEqual([expect.objectContaining({ severity: "warning", fixable: true })]);
    expect(missing[0]?.message).toMatch(/None of the 2 Harnix surfaces/u);
  });
});
