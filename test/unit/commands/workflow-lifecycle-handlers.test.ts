import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { LIFECYCLE_HANDLERS } from "src/commands/workflow-lifecycle-handlers.js";
import type { WorkflowContext } from "src/commands/workflow-handlers.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject, writeProjectSource } from "test/support/workflow-fixtures.js";

const temporaryRepository = useTemporaryRepositories();

const context = (root: string, flags: WorkflowContext["flags"]): WorkflowContext => ({
  root,
  flags,
  operands: [],
  options: {},
});

describe("workflow lifecycle handlers", () => {
  it("exposes init, scaffoldDocs, setBaseline, setMode and epicOrder", () => {
    expect(Object.keys(LIFECYCLE_HANDLERS).sort()).toEqual([
      "epicOrder",
      "init",
      "initEpic",
      "scaffoldDocs",
      "setBaseline",
      "setMode",
    ]);
  });

  it("init creates a task from flags and --brief reports only its state", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeProjectSource(root);

    const result = await LIFECYCLE_HANDLERS.init!(
      context(root, { title: "Plain title", command: "pnpm test", brief: true }),
    );

    expect(result).toMatchObject({ status: "planning", checkpoint: "planning" });
  });

  it("initEpic creates the epic from flags, and its dry run writes nothing", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeProjectSource(root);
    const flags = {
      title: "Epic plain",
      slug: "plain-epic",
      member: ["First|first-one", "Second|second-one"],
      command: "pnpm test",
    };

    const plan = await LIFECYCLE_HANDLERS.initEpic!(context(root, { ...flags, dryRun: true }));
    const created = await LIFECYCLE_HANDLERS.initEpic!(context(root, { ...flags, brief: true }));

    expect(plan).toMatchObject({ dryRun: true, members: [{ title: "First" }, { title: "Second" }] });
    expect(plan).not.toHaveProperty("task");
    expect(created).toMatchObject({ dryRun: false, task: { status: "planning", checkpoint: "planning" } });
  });

  it("epicOrder splits the epic id from the task ids and reports an unknown epic", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);

    await expect(
      LIFECYCLE_HANDLERS.epicOrder!(context(root, { epicOrder: ["missing-epic", "20260928-100000-a"] })),
    ).rejects.toThrow(/No epic found/u);
  });
});

describe("workflow lifecycle --file payload", () => {
  it("reports a --file that is not JSON as an ordinary error with the file named, not a raw SyntaxError", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeFile(join(root, "bad.json"), "{ not json");

    await expect(LIFECYCLE_HANDLERS.init!(context(root, { file: "bad.json" }))).rejects.toThrow(
      "The --file payload is not valid JSON.",
    );
  });

  it.each([
    ["checks", '{ "checks": "zz" }'],
    ["criteria", '{ "criteria": [1, 2] }'],
  ])(
    "rejects a --file whose %s is not an array of strings with a hint instead of an internal error",
    async (field, body) => {
      const root = await temporaryRepository();
      await initializeUtcProject(root);
      await writeFile(join(root, "payload.json"), body);

      const failure = LIFECYCLE_HANDLERS.init!(context(root, { title: "T", file: "payload.json" }));

      await expect(failure).rejects.toThrow(new RegExp(`field "${field}" must be an array of strings`, "u"));
      await expect(failure).rejects.toThrow(/Gợi ý: ví dụ/u);
    },
  );
});
