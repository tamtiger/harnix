import { describe, expect, it } from "vitest";

import { refreshRepoMapInternal, statusRepoMapInternal } from "src/commands/repo-map-maintenance.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";
import { initializeUtcProject, writeProjectSource } from "test/support/workflow-fixtures.js";

const temporaryRepository = useTemporaryRepositories("harnix-repo-map-maintenance-");

describe("repo-map maintenance actions", () => {
  it("rebuilds the cache and then reports it ready", async () => {
    const root = await temporaryRepository();
    await initializeUtcProject(root);
    await writeProjectSource(root);
    await expect(refreshRepoMapInternal(root)).resolves.toMatchObject({ status: "refreshed", scope: "project" });
    await expect(statusRepoMapInternal(root)).resolves.toMatchObject({ status: "ready", scope: "project" });
  });
});
