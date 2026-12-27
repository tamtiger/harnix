import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  eventsRepoMapInternal,
  eventsWorkspaceRepoMapInternal,
  refreshRepoMapInternal,
  statusRepoMapInternal,
} from "src/commands/repo-map-maintenance.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject, writeProjectSource } from "test/support/workflow-fixtures.js";

const temporaryRepository = useTemporaryRepositories("harnix-repo-map-maintenance-");

interface Matrix {
  matrix: { topic: string }[];
}

async function eventProject(name: string): Promise<string> {
  const root = await temporaryRepository();
  await initializeUtcProject(root);
  await writeProjectSource(root);
  await writeFile(
    join(root, "src", "events.ts"),
    `producer.send({ topic: "${name}.created", messages: [] });\nconsumer.subscribe({ topic: "${name}.created" });\n`,
  );
  return root;
}

describe("repo-map maintenance actions", () => {
  it("rebuilds the cache and then reports it ready", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeProjectSource(root);
    await expect(refreshRepoMapInternal(root)).resolves.toMatchObject({ status: "refreshed", scope: "project" });
    await expect(statusRepoMapInternal(root)).resolves.toMatchObject({ status: "ready", scope: "project" });
  });
});

describe("repo-map event matrix", () => {
  it("lists the publishers and subscribers of one project", async () => {
    const root = await eventProject("orders");
    await expect(eventsRepoMapInternal(root)).resolves.toMatchObject({
      matrix: [{ topic: "orders.created", publishers: [{ line: 1 }], subscribers: [{ line: 2 }] }],
    });
  });

  it("reads one workspace, or several named together with a comma", async () => {
    const [one, two] = [await eventProject("one"), await eventProject("two")];
    const single = (await eventsWorkspaceRepoMapInternal(one)) as Matrix;
    expect(single.matrix.map((item) => item.topic)).toEqual(["one.created"]);
    const both = (await eventsWorkspaceRepoMapInternal(one, `${one},${two}`)) as Matrix;
    expect(both.matrix.map((item) => item.topic).sort()).toEqual(["one.created", "two.created"]);
  });
});
