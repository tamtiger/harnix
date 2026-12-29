import { describe, expect, it } from "vitest";

import { validateRepoMapOptions } from "src/cli-repo-map-options.js";

describe("validateRepoMapOptions with --workspace", () => {
  const refs = { refs: "Order", workspace: true };

  it("accepts --refs and refuses the flags that need one project", () => {
    expect(() => validateRepoMapOptions(refs)).not.toThrow();
    expect(() => validateRepoMapOptions({ ...refs, path: "src" })).toThrow(/neither --path nor --offset/u);
    expect(() => validateRepoMapOptions({ impact: "a.ts", workspace: true })).toThrow(/--workspace requires/u);
  });
});
