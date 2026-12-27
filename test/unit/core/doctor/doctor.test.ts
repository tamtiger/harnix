import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { initializeProject } from "src/commands/init.js";
import { recordHookSeen } from "src/core/context/hook-seen.js";
import { runDoctor, type DoctorDeps } from "src/core/doctor/doctor.js";
import { doctorExitCode } from "src/core/doctor/exit-code.js";
import { GlobalManagedTransactionError } from "src/core/global/managed-files.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { useTemporaryUserHomes } from "test/support/temporary-user-home.js";

const temporaryRepository = useTemporaryRepositories("harnix-doctor-run-");
const temporaryUserHome = useTemporaryUserHomes("harnix-doctor-run-home-");

interface Calls {
  project: number;
  global: number;
}

function deps(calls: Calls, overrides: Partial<DoctorDeps> = {}): DoctorDeps {
  return {
    plans: { desired: () => [], memberMatchers: () => undefined },
    generatorVersion: "2.0.0",
    defaultCommandLookup: () => Promise.resolve(true),
    desiredPaths: () => [],
    fixProject: () => {
      calls.project += 1;
      return Promise.resolve(2);
    },
    fixGlobal: () => {
      calls.global += 1;
      return Promise.resolve({ platforms: [{ created: ["a"], updated: ["b", "c"] }] });
    },
    ...overrides,
  };
}

async function setup() {
  const root = await temporaryRepository();
  const home = await temporaryUserHome();
  await initializeProject({ developer: "tam", root, yes: true });
  return { root, home, homeResolver: () => Promise.resolve(home), commandLookup: () => Promise.resolve(true) };
}

describe("doctor run", () => {
  it("says when each context hook last ran, without a finding or another exit code for one never seen", async () => {
    const { root, homeResolver, commandLookup } = await setup();
    const run = (global = false) =>
      runDoctor({ root, homeResolver, commandLookup, environment: {}, global }, deps({ project: 0, global: 0 }));
    const before = await run();
    expect(before.hooks?.map((hook) => hook.lastSeen)).toEqual([null, null, null, null]);

    await recordHookSeen(root, "codex");
    const after = await run();

    expect(after.hooks?.filter((hook) => hook.lastSeen !== null).map((hook) => hook.platform)).toEqual(["codex"]);
    expect(after.summary).toEqual(before.summary);
    expect(doctorExitCode(after)).toBe(doctorExitCode(before));
    expect(await run(true)).not.toHaveProperty("hooks");
    const empty = await runDoctor(
      { root: await temporaryRepository(), homeResolver, commandLookup, environment: {} },
      deps({ project: 0, global: 0 }),
    );
    expect(empty).not.toHaveProperty("hooks");
  });

  it("reports project and global sections without fixing anything by default", async () => {
    const { root, homeResolver, commandLookup } = await setup();
    const calls = { project: 0, global: 0 };

    const report = await runDoctor({ root, homeResolver, commandLookup, environment: {} }, deps(calls));

    expect(report).toMatchObject({ schemaVersion: 2, generator: "harnix" });
    expect(report.globalIntegrations).toHaveLength(6);
    expect(report.summary.fixed).toBe(0);
    expect(calls).toEqual({ project: 0, global: 0 });
  });

  it("adds a score only with the score option and leaves the rest of the report unchanged", async () => {
    const { root, homeResolver, commandLookup } = await setup();
    const run = (score: boolean) =>
      runDoctor({ root, homeResolver, commandLookup, environment: {}, score }, deps({ project: 0, global: 0 }));

    const plain = await run(false);
    const scored = await run(true);
    const { score, ...rest } = scored;

    expect(plain).not.toHaveProperty("score");
    expect(rest).toEqual(plain);
    expect(score?.max).toBeGreaterThan(0);
    expect(score?.categories).toHaveLength(6);
    expect(score?.overall).toBeLessThanOrEqual(score?.max ?? 0);
    expect((await run(true)).score).toEqual(score);
  });

  it("reports the missing exercise runbook as info that never adds to the warning count or the exit code", async () => {
    const { root, homeResolver, commandLookup } = await setup();
    await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { test: "vitest" } }));
    const baseline = await runDoctor(
      { root, homeResolver, commandLookup, environment: {} },
      deps({ project: 0, global: 0 }),
    );
    await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { start: "node a.js" } }));

    const report = await runDoctor(
      { root, homeResolver, commandLookup, environment: {} },
      deps({ project: 0, global: 0 }),
    );

    expect(report.project.findings).toContainEqual(
      expect.objectContaining({ code: "exercise-runbook-missing", severity: "info" }),
    );
    expect(report.summary).toEqual(baseline.summary);
    expect(report.ok).toBe(baseline.ok);
    expect(doctorExitCode(report)).toBe(doctorExitCode(baseline));
  });

  it("fixes only project state on a project-only --fix", async () => {
    const { root, homeResolver, commandLookup } = await setup();
    const calls = { project: 0, global: 0 };

    const report = await runDoctor({ root, fix: true, homeResolver, commandLookup, environment: {} }, deps(calls));

    expect(calls).toEqual({ project: 1, global: 0 });
    expect(report.summary.fixed).toBeGreaterThanOrEqual(2);
  });

  it("fixes only global integrations on --fix --global", async () => {
    const { root, homeResolver, commandLookup } = await setup();
    const calls = { project: 0, global: 0 };

    const report = await runDoctor(
      { root, fix: true, global: true, homeResolver, commandLookup, environment: {} },
      deps(calls),
    );

    expect(calls).toEqual({ project: 0, global: 1 });
    expect(report.summary.fixed).toBe(3);
  });

  it("keeps diagnosing when a fix fails and reports a partial rollback on its platform", async () => {
    const { root, homeResolver, commandLookup } = await setup();
    const calls = { project: 0, global: 0 };
    const failing = deps(calls, {
      fixGlobal: () =>
        Promise.reject(
          new GlobalManagedTransactionError(
            "failed",
            { restored: [], partial: ["~/.claude/CLAUDE.md"] },
            new Error("x"),
          ),
        ),
    });

    const report = await runDoctor(
      { root, fix: true, global: true, homeResolver, commandLookup, environment: {} },
      failing,
    );

    const claude = report.globalIntegrations.find((item) => item.platform === "claude");
    expect(claude?.findings).toContainEqual(
      expect.objectContaining({ code: "global-partial-rollback", path: "~/.claude/CLAUDE.md" }),
    );
    expect(claude?.status).toBe("drifted");
  });

  it("swallows a failing project fix and still reports", async () => {
    const { root, homeResolver, commandLookup } = await setup();
    const calls = { project: 0, global: 0 };

    const report = await runDoctor(
      { root, fix: true, homeResolver, commandLookup, environment: {} },
      deps(calls, { fixProject: () => Promise.reject(new Error("boom")) }),
    );

    expect(report.project.status).toBeDefined();
  });
});

describe("doctor --fix reports a failing step", () => {
  it("adds a fix-step-failed warning, without the project path, when the project fix throws", async () => {
    const { root, homeResolver, commandLookup } = await setup();
    const calls = { project: 0, global: 0 };

    const report = await runDoctor(
      { root, fix: true, homeResolver, commandLookup, environment: {} },
      deps(calls, { fixProject: () => Promise.reject(new Error(`cannot write ${root}`)) }),
    );

    const failed = report.project.findings.filter((item) => item.code === "fix-step-failed");
    expect(failed).toHaveLength(1);
    expect(failed[0]).toMatchObject({ severity: "warning" });
    expect(failed[0]?.message).toContain("cannot write [PROJECT]");
    expect(failed[0]?.message).not.toContain(root);
    expect(report.ok).toBe(false);
  });
});
