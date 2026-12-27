import { describe, expect, it } from "vitest";

import { lockfileFindings, manifestFindings, resolvedFindings } from "src/core/tools/lockfile-sources.js";

describe("lockfile and manifest sources", () => {
  it("accepts registry entries with integrity and ignores deprecated lines", () => {
    const lock =
      "  a@1.0.0:\n    resolution: {integrity: sha512-abc, registry: https://registry.npmjs.org}\n    deprecated: git+https://x\n";
    expect(lockfileFindings(lock)).toEqual([]);
  });

  it("names each kind of foreign source with its line", () => {
    const lock = [
      "tarball: x",
      "type: git",
      "http://a.test",
      "https://user:pw@host/x",
      "resolution: {x}",
      "registry: https://r.test",
    ].join("\n");
    expect(lockfileFindings(lock).map((finding) => `${finding.line}:${finding.rule}`)).toEqual([
      "1:lockfile-tarball",
      "2:lockfile-git-source",
      "3:lockfile-http-url",
      "4:lockfile-credentials",
      "5:lockfile-no-integrity",
      "6:lockfile-foreign-registry",
    ]);
  });

  it("reads the resolved sources of npm and yarn lockfiles, old and new", () => {
    const npm = [
      '"resolved": "https://registry.npmjs.org/a/-/a-1.0.0.tgz"',
      '"resolved": "git+ssh://git@github.com/x/y.git#abc"',
      '"version": "github:x/y#abc"',
      '"resolved": "http://registry.npmjs.org/a.tgz"',
      '"resolved": "https://evil.example/a.tgz"',
      '"resolved": "https://user:pw@host.example/a.tgz"',
      '"resolved": "packages/app"',
      '"resolved": "file:../b.tgz"',
      '"version": "1.2.3"',
    ].join("\n");
    const yarn = [
      'resolved "https://registry.yarnpkg.com/a/-/a-1.0.0.tgz#hash"',
      '  resolved "https://codeload.github.com/x/y/tar.gz/abc"',
      '  resolution: "@scope/a@npm:1.0.0"',
      '  resolution: "app@workspace:packages/app"',
      '  resolution: "b@https://github.com/x/y.git#commit=abc"',
    ].join("\n");
    const named = (text: string) => resolvedFindings(text).map((finding) => `${finding.line}:${finding.rule}`);
    expect(named(npm)).toEqual([
      "2:lockfile-git-source",
      "3:lockfile-git-source",
      "4:lockfile-http-url",
      "5:lockfile-tarball",
      "6:lockfile-credentials",
    ]);
    expect(named(yarn)).toEqual(["2:lockfile-tarball", "5:lockfile-git-source"]);
  });

  it("flags only dependency specs that are not a plain registry range and survives bad JSON", () => {
    const manifest = JSON.stringify({ dependencies: { ok: "^1.2.3" }, devDependencies: { bad: "file:../x" } }, null, 2);
    expect(manifestFindings(manifest)).toEqual([{ line: 6, rule: "manifest-non-registry-dependency" }]);
    expect(manifestFindings("{ not json")).toEqual([]);
  });

  it("does not blow up on a line of colons after the scheme", () => {
    const started = Date.now();
    lockfileFindings(`://${":".repeat(200_000)}\n`);
    expect(Date.now() - started).toBeLessThan(1500);
  });
});
