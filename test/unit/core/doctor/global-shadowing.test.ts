import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { inspectShadowingFiles } from "src/core/doctor/global-shadowing.js";
import { getPlatform } from "src/core/platform/registry.js";
import { resolveSelectedUserPlatformRoots } from "src/core/platform/user-paths.js";
import { useTemporaryUserHomes } from "test/support/temporary-user-home.js";

const temporaryUserHome = useTemporaryUserHomes("harnix-global-shadowing-");

async function inspect(home: string) {
  const roots = await resolveSelectedUserPlatformRoots(["codex"], {
    homeResolver: async () => home,
    environment: { CODEX_HOME: join(home, "codex-home") },
  });
  return inspectShadowingFiles("codex", roots);
}

describe("inspectShadowingFiles", () => {
  it("is silent without a shadowing file and for an empty one", async () => {
    const home = await temporaryUserHome();
    const [shadow] = getPlatform("codex").shadowingFiles;
    expect(shadow).toBeDefined();
    expect(await inspect(home)).toEqual([]);

    await mkdir(join(home, "codex-home"), { recursive: true });
    await writeFile(join(home, "codex-home", shadow?.path ?? ""), "  \n");
    expect(await inspect(home)).toEqual([]);
  });

  it("warns that a non-empty shadowing file takes precedence over the Harnix block", async () => {
    const home = await temporaryUserHome();
    const [shadow] = getPlatform("codex").shadowingFiles;
    await mkdir(join(home, "codex-home"), { recursive: true });
    await writeFile(join(home, "codex-home", shadow?.path ?? ""), "my override\n");

    expect(await inspect(home)).toEqual([
      expect.objectContaining({ code: `${shadow?.code}-shadowed`, severity: "warning", fixable: false }),
    ]);
  });
});
