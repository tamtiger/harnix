import { mkdir, realpath, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  UnsafeUserPathError,
  resolveSelectedUserPlatformRoots,
  resolveSafeUserPath,
  resolveSafeUserPaths,
  resolveUserPlatformRoots,
} from "src/core/platform/user-paths.js";
import { useTemporaryUserHomes } from "test/support/temporary-user-home.js";

const temporaryUserHome = useTemporaryUserHomes();

describe("user-global paths", () => {
  it("derives all supported platform roots from an injected home without exposing it in display paths", async () => {
    const home = await temporaryUserHome();
    const roots = await resolveUserPlatformRoots({
      homeResolver: async () => home,
      environment: { CODEX_HOME: join(home, "custom-codex") },
    });

    expect(roots.kiro.path).toBe(join(home, ".kiro"));
    expect(roots.kiro.logicalPath).toBe("~/.kiro");
    expect(roots.antigravityDesktop.path).toBe(join(home, ".gemini", "config", "plugins", "harnix"));
    expect(roots.antigravityDesktop.logicalPath).toBe("~/.gemini/config/plugins/harnix");
    expect(roots.antigravityCli.path).toBe(join(home, ".gemini", "antigravity-cli", "plugins", "harnix"));
    expect(roots.codex.config.path).toBe(join(home, "custom-codex"));
    expect(roots.codex.config.logicalPath).toBe("$CODEX_HOME");
    expect(roots.codex.skills.path).toBe(join(home, ".agents"));
    expect(roots.codex.skills.logicalPath).toBe("~/.agents");
    expect(
      Object.values({ ...roots, codex: undefined }).every(
        (root) => root === undefined || !root.logicalPath.includes(home),
      ),
    ).toBe(true);
  });

  it("derives the Claude root from the injected home and honours CLAUDE_CONFIG_DIR", async () => {
    const home = await temporaryUserHome();
    const derived = await resolveSelectedUserPlatformRoots(["claude"], {
      homeResolver: async () => home,
      environment: {},
    });
    const relocated = await resolveSelectedUserPlatformRoots(["claude"], {
      homeResolver: async () => home,
      environment: { CLAUDE_CONFIG_DIR: join(home, "custom-claude") },
    });

    expect(derived.claude?.path).toBe(join(home, ".claude"));
    expect(derived.claude?.logicalPath).toBe("~/.claude");
    expect(derived.claude?.display("settings.json")).toBe("~/.claude/settings.json");
    expect(relocated.claude?.path).toBe(join(home, "custom-claude"));
    expect(relocated.claude?.logicalPath).toBe("$CLAUDE_CONFIG_DIR");
    expect(derived.kiro).toBeUndefined();
    expect(derived.codex).toBeUndefined();
  });

  it("uses the default Codex root when CODEX_HOME is absent and renders child paths logically", async () => {
    const home = await temporaryUserHome();
    const roots = await resolveUserPlatformRoots({ homeResolver: async () => home, environment: {} });

    expect(roots.codex.config.path).toBe(join(home, ".codex"));
    expect(roots.codex.config.logicalPath).toBe("~/.codex");
    expect(roots.codex.config.display("config.toml")).toBe("~/.codex/config.toml");
  });

  it.each(["", ".", "../outside", "skills/../../outside", "/outside", "C:\\outside"])(
    "rejects unsafe user-relative path %j",
    async (unsafePath) => {
      const home = await temporaryUserHome();
      const roots = await resolveUserPlatformRoots({ homeResolver: async () => home, environment: {} });

      await expect(resolveSafeUserPath(roots.kiro, unsafePath)).rejects.toBeInstanceOf(UnsafeUserPathError);
    },
  );

  it("resolves many paths of one root looking up each directory once, with the same result as one by one", async () => {
    const home = await temporaryUserHome();
    const { claude } = await resolveUserPlatformRoots({ homeResolver: async () => home, environment: {} });
    const paths = Array.from({ length: 30 }, (_, index) => `skills/harnix-plan/references/topic-${index}.md`);
    const lookups: string[] = [];

    const resolved = await resolveSafeUserPaths(claude, paths, async (path) => {
      lookups.push(path);
      return realpath(path);
    });

    expect(resolved).toEqual(await Promise.all(paths.map((path) => resolveSafeUserPath(claude, path))));
    expect(new Set(lookups).size).toBe(lookups.length);
    // The 30 files, their three missing directories, the missing root and the home.
    expect(lookups).toHaveLength(35);
  });

  it("rejects the whole batch when one path escapes through a symbolic link", async () => {
    const home = await temporaryUserHome();
    const outside = await temporaryUserHome();
    const { claude } = await resolveUserPlatformRoots({ homeResolver: async () => home, environment: {} });
    await mkdir(claude.path, { recursive: true });
    await symlink(outside, join(claude.path, "skills"), "junction");

    await expect(resolveSafeUserPaths(claude, ["CLAUDE.md", "skills/a.md"])).rejects.toBeInstanceOf(
      UnsafeUserPathError,
    );
  });

  it("rejects a user-root path that escapes through a symbolic link", async () => {
    const home = await temporaryUserHome();
    const external = await temporaryUserHome();
    const roots = await resolveUserPlatformRoots({ homeResolver: async () => home, environment: {} });
    await symlink(external, roots.kiro.path, process.platform === "win32" ? "junction" : "dir");

    await expect(resolveSafeUserPath(roots.kiro, "skills/harnix-implement/SKILL.md")).rejects.toBeInstanceOf(
      UnsafeUserPathError,
    );
    await expect(resolveSafeUserPath(roots.kiro, "skills/harnix-implement/SKILL.md")).rejects.toThrow(
      /harnix doctor --global.*CLAUDE_CONFIG_DIR, CODEX_HOME, XDG_CONFIG_HOME/u,
    );
  });

  describe("linked entries inside an environment-overridden root", () => {
    const linkType = process.platform === "win32" ? "junction" : "dir";

    it("accepts a child link whose target stays inside the verified home", async () => {
      const home = await temporaryUserHome();
      const profile = join(home, "profile");
      const shared = join(home, ".claude", "skills");
      await mkdir(profile, { recursive: true });
      await mkdir(shared, { recursive: true });
      await symlink(shared, join(profile, "skills"), linkType);
      const roots = await resolveSelectedUserPlatformRoots(["claude"], {
        homeResolver: async () => home,
        environment: { CLAUDE_CONFIG_DIR: profile },
      });

      await expect(resolveSafeUserPath(roots.claude!, "skills/harnix-plan/SKILL.md")).resolves.toBe(
        join(profile, "skills", "harnix-plan", "SKILL.md"),
      );
    });

    it("rejects a child link whose target leaves the verified home", async () => {
      const home = await temporaryUserHome();
      const external = await temporaryUserHome();
      const profile = join(home, "profile");
      await mkdir(profile, { recursive: true });
      await symlink(external, join(profile, "skills"), linkType);
      const roots = await resolveSelectedUserPlatformRoots(["claude"], {
        homeResolver: async () => home,
        environment: { CLAUDE_CONFIG_DIR: profile },
      });

      await expect(resolveSafeUserPath(roots.claude!, "skills/harnix-plan/SKILL.md")).rejects.toBeInstanceOf(
        UnsafeUserPathError,
      );
    });

    it("still rejects a child link that leaves the root of a default (not overridden) platform root", async () => {
      const home = await temporaryUserHome();
      const elsewhere = join(home, "elsewhere");
      await mkdir(join(home, ".claude"), { recursive: true });
      await mkdir(elsewhere, { recursive: true });
      await symlink(elsewhere, join(home, ".claude", "skills"), linkType);
      const roots = await resolveSelectedUserPlatformRoots(["claude"], {
        homeResolver: async () => home,
        environment: {},
      });

      await expect(resolveSafeUserPath(roots.claude!, "skills/harnix-plan/SKILL.md")).rejects.toBeInstanceOf(
        UnsafeUserPathError,
      );
    });
  });

  it("rejects a symbolic-link ancestor while deriving an Antigravity plugin root from home", async () => {
    const home = await temporaryUserHome();
    const external = await temporaryUserHome();
    await symlink(external, join(home, ".gemini"), process.platform === "win32" ? "junction" : "dir");

    await expect(resolveUserPlatformRoots({ homeResolver: async () => home, environment: {} })).rejects.toBeInstanceOf(
      UnsafeUserPathError,
    );
  });

  it("rejects a filesystem root supplied through CODEX_HOME", async () => {
    const home = await temporaryUserHome();
    const filesystemRoot = process.platform === "win32" ? "C:\\" : "/";

    await expect(
      resolveUserPlatformRoots({ homeResolver: async () => home, environment: { CODEX_HOME: filesystemRoot } }),
    ).rejects.toBeInstanceOf(UnsafeUserPathError);
  });

  it("should_reject_a_regular_file_when_CODEX_HOME_is_selected", async () => {
    const home = await temporaryUserHome();
    const codexHome = join(home, "not-a-directory");
    await writeFile(codexHome, "not a directory\n", "utf8");

    await expect(
      resolveSelectedUserPlatformRoots(["codex"], {
        homeResolver: async () => home,
        environment: { CODEX_HOME: codexHome },
      }),
    ).rejects.toBeInstanceOf(UnsafeUserPathError);
  });

  it("accepts platform roots that do not exist yet but resolves writes below the verified home", async () => {
    const home = await temporaryUserHome();
    const roots = await resolveUserPlatformRoots({ homeResolver: async () => home, environment: {} });

    await expect(resolveSafeUserPath(roots.antigravityCli, "skills/harnix-check/SKILL.md")).resolves.toBe(
      join(home, ".gemini", "antigravity-cli", "plugins", "harnix", "skills", "harnix-check", "SKILL.md"),
    );
    await mkdir(join(home, ".gemini"), { recursive: true });
  });
});
