import { access } from "src/utils/fs-access.js";

import { migrateLegacyEpics } from "src/core/epics/migrate.js";
import { migrateStorageLayout, type LayoutMigrationResult } from "src/core/tasks/layout-migration.js";
import { effectiveTimezone, migrateConfig, readConfig, type HarnixConfigV2 } from "src/core/config/config.js";
import { refreshProjectConfig, type ConfigRefreshResult } from "src/core/config/refresh.js";
import { guideOutputPath, selectGuideSources } from "src/guides/catalog.js";
import { workflowTemplate } from "src/templates/harnix/workflow.js";
import {
  HARNIX_GITATTRIBUTES_PATH,
  HARNIX_GITIGNORE_PATH,
  gitattributesTemplate,
  gitignoreTemplate,
} from "src/templates/harnix/git-files.js";
import {
  reconcileManagedFiles,
  readManifest,
  writeManifest,
  type DesiredManagedFile,
  type ManagedManifest,
} from "src/core/managed/project-files.js";
import { PROJECT_FACTS_PATH, writeProjectFacts } from "src/core/spec/project-facts.js";
import { sha256 } from "src/utils/hashing.js";
import { packageVersion } from "src/version.js";
import { AGENTS_TITLE, renderAgentsBody } from "src/templates/harnix/agents.js";
import {
  AGENTS_PATH,
  AGENTS_SOURCE_ID,
  reconcileAgentsFile,
  type AgentsReconcileResult,
} from "src/core/managed/agents-file.js";
import { agentsBlockHash, renderAgentsFile } from "src/core/managed/agents-block.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";
import { missingProjectError } from "src/utils/project-discovery.js";
import { compareCodeUnits } from "src/utils/order.js";
import { isMissingPathError } from "src/utils/errno.js";

async function isPresent(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch (error: unknown) {
    if (isMissingPathError(error)) return false;
    throw error;
  }
}

export interface UpdateProjectOptions {
  root: string;
  restoreDeleted?: boolean | undefined;
  dryRun?: boolean | undefined;
  /** Injected clock for the AGENTS.md backup name. */
  now?: (() => number) | undefined;
}
export interface UpdateProjectResult {
  created: string[];
  updated: string[];
  metadataUpdated: string[];
  preserved: string[];
  deleted: string[];
  obsolete: string[];
  /** What re-detection added to config.yaml (only added, never removed); a dry run only previews it. */
  configRefreshed: ConfigRefreshResult;
  /** Task and epic folders moved into month buckets (a dry run previews them); absent when there was nothing to do. */
  layout?: LayoutMigrationResult;
  /** How the managed block of AGENTS.md was handled, with the backup path and hint when there are any. */
  agentsFile?: Pick<AgentsReconcileResult, "state" | "backup" | "hint">;
}

/** Reconciles complete, Harnix-owned files only. Injection surfaces stay user-owned. */
export async function updateProject(options: UpdateProjectOptions): Promise<UpdateProjectResult> {
  const configPath = await resolveSafeHarnixPath(options.root, "config.yaml");
  if (!(await isPresent(configPath))) throw await missingProjectError("Update", options.root);
  const manifestPath = await resolveSafeHarnixPath(options.root, ".template-hashes.json");
  const migrated = (await migrateConfig(configPath)).config;
  const { config, refreshed } = await refreshProjectConfig(options.root, configPath, migrated, options.dryRun === true);
  const manifest = await loadManifest(manifestPath);
  const desired = desiredFiles(config).filter((file) => file.entry.path !== AGENTS_PATH);
  const legacyEntries = manifest.entries.filter((entry) => entry.scope !== "project");
  const agentsPrevious = manifest.entries.find((entry) => entry.scope === "project" && entry.path === AGENTS_PATH);
  const reconciled = await reconcileManagedFiles(
    options.root,
    {
      ...manifest,
      entries: manifest.entries.filter((entry) => entry.scope === "project" && entry.path !== AGENTS_PATH),
    },
    desired,
    {
      generatorVersion: packageVersion,
      removeObsolete: true,
      restoreDeleted: options.restoreDeleted,
      dryRun: options.dryRun,
    },
  );
  const agents = await reconcileAgentsFile(options.root, agentsPrevious, {
    body: renderAgentsBody({ ...config, version: packageVersion }),
    title: AGENTS_TITLE,
    generatorVersion: packageVersion,
    timezone: effectiveTimezone(config),
    dryRun: options.dryRun,
    restoreDeleted: options.restoreDeleted,
    now: options.now,
  });
  if (options.dryRun !== true) {
    const agentEntries = agents.entry === undefined ? [] : [agents.entry];
    await writeManifest(manifestPath, mergeManifestEntries(reconciled.manifest, [...legacyEntries, ...agentEntries]));
  }
  const epics =
    options.dryRun === true
      ? { created: [], updated: [], deleted: [], preserved: [] }
      : await migrateLegacyEpics(options.root);
  const layout = await migrateStorageLayout(await resolveSafeHarnixPath(options.root), {
    dryRun: options.dryRun === true,
  });
  // Derived, never user-owned: always rewritten when the confirmed stack or the detected commands changed.
  const facts = options.dryRun === true ? "unchanged" : await writeProjectFacts(options.root);
  return {
    ...reconciled.result,
    configRefreshed: refreshed,
    created: [
      ...reconciled.result.created,
      ...(agents.state === "create" ? [AGENTS_PATH] : []),
      ...epics.created,
      ...(facts === "created" ? [PROJECT_FACTS_PATH] : []),
    ],
    updated: [
      ...reconciled.result.updated,
      ...(["update", "migrate-pristine", "migrate-edited", "append"].includes(agents.state) ? [AGENTS_PATH] : []),
      ...(facts === "updated" ? [PROJECT_FACTS_PATH] : []),
    ],
    deleted: [...reconciled.result.deleted, ...(agents.state === "deleted" ? [AGENTS_PATH] : []), ...epics.deleted],
    preserved: [
      ...reconciled.result.preserved,
      ...(agents.state === "unchanged" || agents.state === "preserved" ? [AGENTS_PATH] : []),
      ...epics.preserved,
    ],
    agentsFile: {
      state: agents.state,
      ...(agents.backup === undefined ? {} : { backup: agents.backup }),
      ...(agents.hint === undefined ? {} : { hint: agents.hint }),
    },
    ...(layout.tasks + layout.epics + layout.skipped.length > 0 ? { layout } : {}),
  };
}

/** Records files immediately after setup has written the exact packaged templates. */
export async function baselineManagedTemplates(root: string): Promise<void> {
  const configPath = await resolveSafeHarnixPath(root, "config.yaml");
  const manifestPath = await resolveSafeHarnixPath(root, ".template-hashes.json");
  const config = await readConfig(configPath);
  const current = await loadManifest(manifestPath);
  const desired = desiredFiles(config).filter((file) => file.entry.path !== AGENTS_PATH);
  const paths = new Set([...desired.map((file) => file.entry.path), AGENTS_PATH]);
  const agentsEntry = {
    path: AGENTS_PATH,
    sourceId: AGENTS_SOURCE_ID,
    scope: "project" as const,
    generatedHash: agentsBlockHash(renderAgentsBody({ ...config, version: packageVersion })),
    generatorVersion: packageVersion,
  };
  const entries = [
    ...current.entries.filter((entry) => entry.scope !== "project" || !paths.has(entry.path)),
    ...desired.map(({ entry, content }) => ({
      ...entry,
      generatedHash: sha256(content),
      generatorVersion: packageVersion,
    })),
    agentsEntry,
  ].sort((left, right) => compareCodeUnits(left.path, right.path));
  await writeManifest(manifestPath, { generator: "harnix", schemaVersion: 1, entries });
}

/**
 * Phase 6 deliberately ignores platform selection: project update owns project
 * data and the root AGENTS bootstrap, never legacy project-local platform surfaces.
 */
export function desiredFiles(
  config: Pick<HarnixConfigV2, "languages" | "technologies" | "packages">,
): DesiredManagedFile[] {
  return [
    // Path list only: the block is reconciled by `reconcileAgentsFile`, never as a whole file.
    managed(
      AGENTS_PATH,
      AGENTS_SOURCE_ID,
      "project",
      renderAgentsFile(AGENTS_TITLE, renderAgentsBody({ ...config, version: packageVersion })),
    ),
    managed(".harnix/workflow.md", "workflow", "project", workflowTemplate),
    managed(HARNIX_GITIGNORE_PATH, "git-ignore", "project", gitignoreTemplate),
    managed(HARNIX_GITATTRIBUTES_PATH, "git-attributes", "project", gitattributesTemplate),
    ...selectGuideSources(config).map((source) =>
      managed(guideOutputPath(source), `guide-${source.descriptor.id}`, "project", source.content),
    ),
  ];
}

function managed(
  path: string,
  sourceId: string,
  scope: "project" | "kiro" | "antigravity" | "codex",
  content: string,
): DesiredManagedFile {
  return { entry: { path, sourceId, scope, generatedHash: "0".repeat(64), generatorVersion: packageVersion }, content };
}

function mergeManifestEntries(
  projectManifest: ManagedManifest,
  legacyEntries: ManagedManifest["entries"],
): ManagedManifest {
  return {
    generator: "harnix",
    schemaVersion: 1,
    entries: [...projectManifest.entries, ...legacyEntries].sort((left, right) =>
      compareCodeUnits(left.path, right.path),
    ),
  };
}

async function loadManifest(path: string): Promise<ManagedManifest> {
  try {
    await access(path);
    return await readManifest(path);
  } catch (error: unknown) {
    if (isMissingPathError(error)) return { generator: "harnix", schemaVersion: 1, entries: [] };
    throw error;
  }
}
