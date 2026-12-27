import { describe, expect, it } from "vitest";

import { writeFile } from "node:fs/promises";
import { join } from "node:path";

import { assertCommandShape, assertFlagGroups } from "src/commands/workflow-flags.js";
import type { TaskRecordV3 } from "src/core/tasks/task.js";
import { saveWorkflow } from "src/core/workflow/save.js";
import { WORKFLOW_HANDLERS, type WorkflowContext } from "src/commands/workflow-handlers.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import {
  implementingTaskV3,
  initializeUtcProject,
  loadPersistedTask,
  taskV3,
  writeProjectSource,
} from "test/support/workflow-fixtures.js";

const temporaryRepository = useTemporaryRepositories();
const BYTE_ORDER_MARK = String.fromCharCode(0xfeff);

function context(root: string, input: string | undefined, flags: WorkflowContext["flags"] = {}): WorkflowContext {
  return { root, flags, operands: [], options: { workflowInput: () => Promise.resolve(input ?? "") } };
}

describe("workflow handlers", () => {
  it("has one handler per workflow action", () => {
    expect(Object.keys(WORKFLOW_HANDLERS).sort()).toEqual(
      [
        "addCriterion",
        "addDecision",
        "addRisk",
        "batch",
        "cancel",
        "criterion",
        "epicOrder",
        "evidence",
        "finish",
        "init",
        "initEpic",
        "inspect",
        "learn",
        "migrate",
        "preflight",
        "removeCheck",
        "removeCriterion",
        "removeDecision",
        "removeRisk",
        "replaceCheck",
        "resetBreaker",
        "runCheck",
        "runChecks",
        "save",
        "scaffoldDocs",
        "schema",
        "setBaseline",
        "setCheck",
        "setCriterion",
        "setGoal",
        "setMode",
        "setPaths",
        "setTitle",
        "snapshot",
        "tick",
        "transition",
      ].sort(),
    );
  });

  it("strips a leading byte order mark from piped JSON before parsing it", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeProjectSource(root);

    const result = (await WORKFLOW_HANDLERS.save!(
      context(root, `${BYTE_ORDER_MARK}${JSON.stringify({ task: taskV3("planning", "planning") })}`, { brief: true }),
    )) as { status: string };

    expect(result.status).toBe("planning");
  });

  it("rejects an empty stdin body for a required envelope and an invalid JSON body", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);

    await expect(WORKFLOW_HANDLERS.save!(context(root, ""))).rejects.toThrow("requires a bounded JSON envelope");
    await expect(WORKFLOW_HANDLERS.batch!(context(root, "{not json"))).rejects.toThrow("requires valid JSON");
  });

  it("creates and activates a task from --init flags and returns the brief projection", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeProjectSource(root);

    const result = (await WORKFLOW_HANDLERS.init!(
      context(root, undefined, {
        title: "Init handler task",
        mode: "lite",
        brief: true,
        command: "pnpm test",
        input: ["src/**/*.{ts,tsx}, My Dir/**", "test/**"],
      }),
    )) as { id: string; status: string; checkpoint: string };

    expect(result).toMatchObject({ status: "planning", checkpoint: "planning" });
    expect(result.id).toMatch(/^\d{8}-\d{6}-init-handler-task$/u);
    const persisted = (await loadPersistedTask(root, result.id)) as { validationPlan: { inputs: string[] }[] };
    expect(persisted.validationPlan[0]?.inputs).toEqual(["My Dir/**", "src/**/*.{ts,tsx}", "test/**"]);
    const inspected = (await WORKFLOW_HANDLERS.inspect!(context(root, undefined))) as { activeTask: { id: string } };
    expect(inspected.activeTask.id).toBe(result.id);
  });

  it("requires exactly two check ids for --replace-check", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);

    await expect(WORKFLOW_HANDLERS.replaceCheck!(context(root, "", { replaceCheck: ["only-one"] }))).rejects.toThrow(
      "requires exactly two check IDs",
    );
  });

  it("accepts --set-paths with only --file and applies the paths from the payload", async () => {
    const root = await temporaryRepository();
    const task = await implementingTaskV3(root);
    await writeFile(join(root, "paths.json"), JSON.stringify({ paths: ["src/a.ts", "src/b.ts"] }));
    const flags = { setPaths: true, file: "paths.json" };

    expect(() => assertCommandShape("setPaths", flags, [])).not.toThrow();
    expect(() => assertFlagGroups("setPaths", flags)).not.toThrow();
    await WORKFLOW_HANDLERS.setPaths!({ root, flags, operands: [], options: {} });

    expect(((await loadPersistedTask(root, task.id)) as { relevantPaths: string[] }).relevantPaths).toEqual([
      "src/a.ts",
      "src/b.ts",
    ]);
  });

  it("addRisk keeps the mitigation inside the risk text", async () => {
    const root = await temporaryRepository();
    const task = await implementingTaskV3(root);

    await WORKFLOW_HANDLERS.addRisk!(
      context(root, undefined, {
        addRisk: "r1",
        text: "Có thể mất dữ liệu",
        mitigation: "Sao lưu trước",
        severity: "high",
      }),
    );

    const persisted = (await loadPersistedTask(root, task.id)) as {
      residualRisks: { text: string; severity: string }[];
    };
    expect(persisted.residualRisks).toEqual([
      expect.objectContaining({ text: "Có thể mất dữ liệu (Mitigation: Sao lưu trước)", severity: "high" }),
    ]);
  });

  it("presentTask returns brief projection by default and full task with --full", async () => {
    const root = await temporaryRepository();
    const task = await implementingTaskV3(root);

    const briefResult = (await WORKFLOW_HANDLERS.setTitle!(
      context(root, undefined, { setTitle: "Tiêu đề mới ngắn gọn" }),
    )) as Record<string, unknown>;

    expect(briefResult).toEqual({
      id: task.id,
      status: task.status,
      checkpoint: task.checkpoint,
      updatedAt: expect.any(String),
    });
    expect(briefResult.title).toBeUndefined();

    const fullResult = (await WORKFLOW_HANDLERS.setTitle!(
      context(root, undefined, { setTitle: "Tiêu đề mới đầy đủ", full: true }),
    )) as Record<string, unknown>;

    expect(fullResult.id).toBe(task.id);
    expect(fullResult.title).toBe("Tiêu đề mới đầy đủ");
    expect(fullResult.acceptanceCriteria).toBeDefined();
  });

  it("transition supports --reason and --note with Vietnamese UTF-8 for replan", async () => {
    const root = await temporaryRepository();
    const task = await implementingTaskV3(root);

    const replanResult = (await WORKFLOW_HANDLERS.transition!(
      context(root, undefined, {
        transition: "in_progress/replan",
        reason: "Điều chỉnh yêu cầu nghiệp vụ theo quyết định kiến trúc mới",
        note: "Ghi chú tiến độ tiếng Việt",
      }),
    )) as { status: string; checkpoint: string };

    expect(replanResult.status).toBe("in_progress");
    expect(replanResult.checkpoint).toBe("replan");

    const persisted = (await loadPersistedTask(root, task.id)) as {
      checkpoint: string;
    };
    expect(persisted.checkpoint).toBe("replan");
  });

  it("handles resetBreaker action through WORKFLOW_HANDLERS", async () => {
    const root = await temporaryRepository();
    await implementingTaskV3(root);

    const resetResult = (await WORKFLOW_HANDLERS.resetBreaker!(
      context(root, undefined, {
        resetBreaker: "check",
        reason: "Reset circuit breaker cho check sau khi sửa lỗi",
        brief: true,
      }),
    )) as { status: string };

    expect(resetResult.status).toBe("in_progress");
  });
});

describe("workflow handler input fixes", () => {
  it("keeps braces and spaces in the --input of --set-check, like --init", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeProjectSource(root);
    const task = taskV3("planning", "planning");
    await saveWorkflow(root, { task });

    await WORKFLOW_HANDLERS.setCheck!(
      context(root, "", {
        setCheck: "check",
        input: ["src/{a,b}/**,My Dir/**"],
        reason: "Giữ nguyên glob có ngoặc nhọn.",
      }),
    );

    const persisted = (await loadPersistedTask(root, task.id)) as { validationPlan: { inputs: string[] }[] };
    expect(persisted.validationPlan[0]?.inputs).toEqual(["My Dir/**", "src/{a,b}/**"]);
  });

  it("refuses --evidence --criterion with a JSON envelope instead of silently ignoring the criteria", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);

    await expect(
      WORKFLOW_HANDLERS.evidence!(context(root, JSON.stringify({ checkId: "check" }), { criterion: "a", met: true })),
    ).rejects.toThrow("--criterion");
  });

  it("refuses a --file payload larger than the stdin limit with a clear message", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeFile(join(root, "big.json"), JSON.stringify({ filler: "x".repeat(70_000) }));

    await expect(
      WORKFLOW_HANDLERS.save!({ root, flags: { file: "big.json" }, operands: [], options: {} }),
    ).rejects.toThrow("larger than 65536 bytes");
  });
});

describe("--add-criterion with --with-check", () => {
  const SPEC = "id=second;command=pnpm test:unit;input=src/**";
  async function planning() {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeProjectSource(root);
    const task = taskV3("planning", "planning");
    await saveWorkflow(root, { task });
    const add = (withCheck: string[], more: WorkflowContext["flags"] = {}) =>
      WORKFLOW_HANDLERS.addCriterion!(
        context(root, "", { addCriterion: "b", text: "Tiêu chí mới", withCheck, ...more }),
      );
    const saved = async () => (await loadPersistedTask(root, task.id)) as TaskRecordV3;
    return { root, add, saved };
  }

  it("follows the hint of an unknown criterion to a saved criterion and check", async () => {
    const { root, add, saved } = await planning();
    const refused = await WORKFLOW_HANDLERS.setCheck!(
      context(root, "", { setCheck: "second", description: "n", scope: "focused", criteria: "b", input: ["src/**"] }),
    ).then(
      () => "",
      (error: unknown) => String(error),
    );
    expect(refused).toContain('--add-criterion b --text "<text>" --with-check "id=second;command=<cmd>;input=<glob>"');

    await add([SPEC]);

    const task = await saved();
    expect(task.acceptanceCriteria.map((item) => item.id)).toEqual(["a", "b"]);
    expect(task.validationPlan.find((check) => check.id === "second")).toEqual({
      id: "second",
      description: "second",
      command: "pnpm test:unit",
      scope: "focused",
      required: true,
      criterionIds: ["b"],
      inputs: ["src/**"],
    });
  });

  it("keeps the criteria a spec names, and refuses a spec that leaves the new one out", async () => {
    const { add, saved } = await planning();
    await expect(add([`${SPEC};criteria=a`])).rejects.toThrow(/second.*must cover b/u);
    await add([`${SPEC};criteria=a+b`]);
    expect((await saved()).validationPlan.find((check) => check.id === "second")?.criterionIds).toEqual(["a", "b"]);
  });

  it.each([
    ["a broken spec", ["id=second;input=src/**"], /missing key command/u],
    ["an id that is taken", ["id=check;command=x;input=src/**"], /check already exists/u],
    ["the same id twice", [SPEC, SPEC], /second already exists/u],
    ["an unknown second criterion", [`${SPEC};criteria=b+zz`], /unknown criterion zz/u],
  ])("saves neither part for %s", async (_name, specs, reason) => {
    const { add, saved } = await planning();
    const before = await saved();
    await expect(add(specs)).rejects.toThrow(reason);
    expect(await saved()).toEqual(before);
  });

  it("does not take --check and --with-check together", async () => {
    const { add } = await planning();
    await expect(add([SPEC], { check: "check" })).rejects.toThrow(/--check or --with-check/u);
  });

  it("names both ways when the criterion has no check", async () => {
    const { add } = await planning();
    await expect(add([])).rejects.toThrow(/--check <check-id>[\s\S]*--with-check "id=/u);
  });

  it("needs --reason once the obligations are frozen", async () => {
    const root = await temporaryRepository();
    const task = await implementingTaskV3(root);
    const add = (flags: WorkflowContext["flags"]) =>
      WORKFLOW_HANDLERS.addCriterion!(
        context(root, "", { addCriterion: "b", text: "Tiêu chí mới", withCheck: [SPEC], ...flags }),
      );

    await expect(add({})).rejects.toThrow(/--reason/u);
    await add({ reason: "Thêm tiêu chí người dùng vừa nêu" });

    expect(await loadPersistedTask(root, task.id)).toMatchObject({ checkpoint: "replan" });
  });
});
