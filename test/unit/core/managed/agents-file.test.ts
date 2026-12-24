import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { initializeProject } from "src/commands/init.js";
import { updateProject } from "src/commands/update.js";
import { AGENTS_MARKERS, agentsBlockHash } from "src/core/managed/agents-block.js";
import { readManifest, writeManifest } from "src/core/managed/project-files.js";
import {
  AGENTS_PATH,
  AGENTS_SOURCE_ID,
  agentsOwnershipState,
  reconcileAgentsFile,
} from "src/core/managed/agents-file.js";
import { sha256 } from "src/utils/hashing.js";
import { encodeForeign, FOREIGN_ENCODINGS } from "test/support/encodings.js";
import { useTemporaryRepositories } from "test/support/temporary-repository.js";

const temporaryRepository = useTemporaryRepositories("harnix-agents-file-");
const options = {
  body: "Harnix version: 9.9.9.\n\n## Project profile\n\n- x\n\n## Harnix\n\n1. Rule.",
  title: "# Title",
  generatorVersion: "9.9.9",
  timezone: "UTC",
};

describe("reconcileAgentsFile", () => {
  it("creates the file and returns a manifest entry that hashes the block body", async () => {
    const root = await temporaryRepository();
    const result = await reconcileAgentsFile(root, undefined, options);
    expect(result.state).toBe("create");
    expect(result.entry).toEqual({
      path: AGENTS_PATH,
      sourceId: AGENTS_SOURCE_ID,
      scope: "project",
      generatedHash: agentsBlockHash(options.body),
      generatorVersion: "9.9.9",
    });
    expect(await readFile(join(root, "AGENTS.md"), "utf8")).toContain(AGENTS_MARKERS.end);
  });

  it("does not own a file it never wrote and keeps the previous entry for a preserved one", async () => {
    const root = await temporaryRepository();
    await writeFile(join(root, "AGENTS.md"), "# Mine\n");
    const unowned = await reconcileAgentsFile(root, undefined, options);
    expect(unowned).toMatchObject({ state: "preserved", entry: undefined });
    expect(await readFile(join(root, "AGENTS.md"), "utf8")).toBe("# Mine\n");
  });

  it.each(FOREIGN_ENCODINGS)("leaves a %s file byte for byte, takes no backup and explains why", async (encoding) => {
    const root = await temporaryRepository();
    const created = await reconcileAgentsFile(root, undefined, options);
    const path = join(root, "AGENTS.md");
    const bytes = encodeForeign(await readFile(path, "utf8"), encoding);
    await writeFile(path, bytes);

    const result = await reconcileAgentsFile(root, created.entry, { ...options, body: "## Harnix\n\n1. Newer." });

    expect(result).toEqual({ state: "preserved", entry: created.entry, hint: expect.stringContaining("UTF-8") });
    expect((await readFile(path)).equals(bytes)).toBe(true);
    expect(await readdir(root)).toEqual(["AGENTS.md"]);
    expect(await agentsOwnershipState(root, created.entry!)).toBe("modified");
  });

  it("names the backup from the injected clock and never writes it on a dry run", async () => {
    const root = await temporaryRepository();
    await writeFile(join(root, "AGENTS.md"), "# Mine\n\n- keep me\n");
    const previous = {
      path: AGENTS_PATH,
      sourceId: AGENTS_SOURCE_ID,
      scope: "project" as const,
      generatedHash: agentsBlockHash("something else"),
      generatorVersion: "1.0.0",
    };
    const dry = await reconcileAgentsFile(root, previous, { ...options, dryRun: true, now: () => 0 });
    expect(dry.backup).toBe(".harnix/tmp/backups/AGENTS.md.19700101-000000");
    expect(await readFile(join(root, "AGENTS.md"), "utf8")).toBe("# Mine\n\n- keep me\n");
    const real = await reconcileAgentsFile(root, previous, { ...options, now: () => 0 });
    expect(real.state).toBe("append");
    expect(await readFile(join(root, ...(real.backup ?? "").split("/")), "utf8")).toBe("# Mine\n\n- keep me\n");
  });
});

const OLD_BODY =
  "Harnix version: 2.10.0.\n\n## Project profile\n\n- Languages: PHP.\n\n## Harnix\n\n1. Target: old rule.";
const MINE = "## Debug Reference\n\nRead AGENTS_DEBUG.md first.\n\n## Branching\n\n- Do not push.\n";

async function fixture(): Promise<{ root: string; agents: string }> {
  const root = await temporaryRepository();
  await initializeProject({ developer: "tam", root, yes: true });
  return { root, agents: join(root, "AGENTS.md") };
}

async function setManifestHash(root: string, hash: string): Promise<void> {
  const path = join(root, ".harnix", ".template-hashes.json");
  const manifest = await readManifest(path);
  await writeManifest(path, {
    ...manifest,
    entries: manifest.entries.map((entry) => (entry.path === "AGENTS.md" ? { ...entry, generatedHash: hash } : entry)),
  });
}

describe("updateProject AGENTS.md block", () => {
  it("creates the block at init and leaves the file byte-identical on the next update", async () => {
    const { root, agents } = await fixture();
    const first = await readFile(agents, "utf8");
    expect(first.startsWith("# Project agent instructions\n\n")).toBe(true);
    expect(first).toContain(AGENTS_MARKERS.begin);
    const result = await updateProject({ root });
    expect(result.agentsFile).toEqual({ state: "unchanged" });
    expect(result.preserved).toContain("AGENTS.md");
    expect(await readFile(agents, "utf8")).toBe(first);
  });

  it("replaces only an outdated clean block and keeps the repository's own text", async () => {
    const { root, agents } = await fixture();
    const current = await readFile(agents, "utf8");
    const start = current.indexOf(AGENTS_MARKERS.begin);
    const outdated = `${current.slice(0, start)}${MINE}\n${AGENTS_MARKERS.begin}\n${OLD_BODY}\n${AGENTS_MARKERS.end}\n\nTeam tail.\n`;
    await writeFile(agents, outdated);
    await setManifestHash(root, agentsBlockHash(OLD_BODY));
    const result = await updateProject({ root });
    expect(result.updated).toContain("AGENTS.md");
    const next = await readFile(agents, "utf8");
    expect(next).toContain(MINE);
    expect(next.endsWith("\n\nTeam tail.\n")).toBe(true);
    expect(next).not.toContain("old rule");
    expect(next).toContain("1. Target:");
    expect(await updateProject({ root })).toMatchObject({ agentsFile: { state: "unchanged" } });
  });

  it("migrates an edited legacy file like the repo his: keeps user sections, backs up, one H1", async () => {
    const { root, agents } = await fixture();
    const legacy = `# Project agent instructions\n\nHarnix version: 2.10.0.\n\n${MINE}\n## Project profile\n\n- Languages: PHP.\n\n## Harnix\n\n1. Target: old rule.\n2. Route: old.\n`;
    await writeFile(agents, legacy);
    await setManifestHash(root, sha256("an older generated whole file"));
    const result = await updateProject({ root, now: () => Date.parse("2026-12-17T14:00:00Z") });
    expect(result.updated).toContain("AGENTS.md");
    expect(result.agentsFile?.state).toBe("migrate-edited");
    const backup = result.agentsFile?.backup ?? "";
    expect(backup).toMatch(/^\.harnix\/tmp\/backups\/AGENTS\.md\.\d{8}-\d{6}$/u);
    expect(await readFile(join(root, ...backup.split("/")), "utf8")).toBe(legacy);
    const next = await readFile(agents, "utf8");
    expect(next).toContain("Read AGENTS_DEBUG.md first.");
    expect(next.match(/^# Project agent instructions$/gmu)).toHaveLength(1);
    expect(next).not.toContain("2.10.0");
    expect(next).toContain(AGENTS_MARKERS.begin);
  });

  it("keeps a hand-edited block untouched and says why; a dry run writes nothing at all", async () => {
    const { root, agents } = await fixture();
    const edited = (await readFile(agents, "utf8")).replace("## Harnix\n", "## Harnix\n\nMy own rule inside.\n");
    await writeFile(agents, edited);
    const kept = await updateProject({ root });
    expect(kept.agentsFile?.state).toBe("preserved");
    expect(kept.agentsFile?.hint).toContain("outside the markers");
    expect(await readFile(agents, "utf8")).toBe(edited);

    const legacy = `# Mine\n\n${MINE}`;
    await writeFile(agents, legacy);
    await setManifestHash(root, sha256("other"));
    const dry = await updateProject({ root, dryRun: true });
    expect(dry.agentsFile?.state).toBe("append");
    expect(dry.agentsFile?.backup).toBeDefined();
    expect(await readFile(agents, "utf8")).toBe(legacy);
    await expect(readdir(join(root, ".harnix", "tmp", "backups"))).rejects.toThrow();
  });
});
