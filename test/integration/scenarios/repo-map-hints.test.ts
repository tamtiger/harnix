import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { queryRepoMapInternal, refsRepoMapInternal } from "src/commands/repo-map-internal.js";
import { initializeProject } from "src/commands/init.js";
import { refreshRepoMap } from "src/core/repo-map/service.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-repo-map-hints-");

async function project(): Promise<string> {
  const root = await temporaryRepository();
  await initializeProject({ developer: "tam", root, yes: true });
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(
    join(root, "src", "order.ts"),
    'export function charge() {\n  return "Không tìm thấy giao dịch";\n}\n',
  );
  await refreshRepoMap({ root });
  return root;
}

const cache = (root: string): string => join(root, ".harnix", "cache", "repo-map-v1.json");

describe("repo-map hints", () => {
  it("says a damaged cache is damaged and an old one is old", async () => {
    const root = await project();
    await writeFile(cache(root), "{");
    expect(await queryRepoMapInternal(root, "charge", 5)).toMatchObject({
      status: "invalid",
      hint: expect.stringMatching(/damaged.*repo-map --refresh/u) as string,
    });
    const header = { generator: "harnix", schemaVersion: 1, inventoryFingerprint: "0".repeat(64), extractorVersion: 1 };
    await writeFile(cache(root), JSON.stringify(header));
    expect(await refsRepoMapInternal(root, "charge", 5)).toMatchObject({
      status: "invalid",
      hint: expect.stringMatching(/older extractor.*repo-map --refresh/u) as string,
    });
  });

  it("tells that string text is not indexed when a query finds nothing", async () => {
    const root = await project();
    expect(await queryRepoMapInternal(root, "Không tìm thấy giao dịch", 5)).toMatchObject({
      results: [],
      status: "ready",
      hint: expect.stringMatching(/not string literals or comments/u) as string,
    });
    expect(await queryRepoMapInternal(root, "charge", 5)).not.toHaveProperty("hint");
  });
});
