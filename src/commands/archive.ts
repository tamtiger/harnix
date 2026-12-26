import { planArchiveTask } from "src/core/tasks/archive-one.js";
import { readConfig } from "src/core/config/config.js";
import {
  applyArchive,
  planArchive,
  restoreFromArchive,
  type ArchivePlan,
  type ArchiveSkip,
} from "src/core/tasks/archive.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";
import { findInitializedProject, missingProjectError } from "src/utils/project-discovery.js";

export interface ArchiveCommandOptions {
  readonly days?: number | undefined;
  readonly apply?: boolean | undefined;
  readonly restore?: string | undefined;
  /** Archive only this finished task, whatever its age. */
  readonly task?: string | undefined;
  /** Epoch milliseconds; injectable for tests, the system clock otherwise. */
  readonly now?: number | undefined;
}

export interface ArchiveCommandResult {
  readonly generator: "harnix";
  readonly schemaVersion: 1;
  readonly mode: "dry-run" | "apply" | "restore";
  readonly days: number;
  /** Standalone tasks planned (dry run) or moved (apply). */
  readonly tasks: readonly string[];
  readonly epics: readonly string[];
  /** The members that travel with each archived epic. */
  readonly epicMembers: Readonly<Record<string, readonly string[]>>;
  readonly skipped: {
    /** Items left alone, counted by reason. */
    readonly counts: Readonly<Record<string, number>>;
    /** Every skipped item except those merely too recent, which would flood the output. */
    readonly items: readonly ArchiveSkip[];
  };
  /** Task folders whose record could not be read; they are never moved. */
  readonly invalid: readonly string[];
  /** Moves that did not happen. */
  readonly failed: readonly string[];
  readonly restored?: { readonly kind: "task" | "epic"; readonly ids: readonly string[] };
}

export const DEFAULT_ARCHIVE_DAYS = 30;

export async function archiveProject(cwd: string, options: ArchiveCommandOptions): Promise<ArchiveCommandResult> {
  const project = await findInitializedProject({ cwd });
  if (project.kind !== "ready") throw await missingProjectError("Archive", cwd);
  const harnixRoot = await resolveSafeHarnixPath(project.root);
  await readConfig(await resolveSafeHarnixPath(project.root, "config.yaml"));
  const days = options.days ?? (options.task === undefined ? DEFAULT_ARCHIVE_DAYS : 0);
  const empty = { counts: {}, items: [] };
  const base = { generator: "harnix", schemaVersion: 1, days, tasks: [], epics: [], epicMembers: {}, skipped: empty };

  if (options.restore !== undefined) {
    if (options.apply === true || options.days !== undefined || options.task !== undefined)
      throw new Error(
        "--restore restores one archived task or epic and cannot be combined with --apply, --days or --task.",
      );
    const restored = await restoreFromArchive(harnixRoot, options.restore);
    return {
      ...base,
      mode: "restore",
      invalid: [],
      failed: [],
      restored: { kind: restored.kind, ids: restored.restored },
    } as ArchiveCommandResult;
  }

  const { task } = options;
  if (task !== undefined && options.days !== undefined)
    throw new Error("--task archives one finished task whatever its age and cannot be combined with --days.");
  const makePlan = (): Promise<ArchivePlan> =>
    task === undefined
      ? planArchive(harnixRoot, { days, now: options.now ?? Date.now() })
      : planArchiveTask(harnixRoot, task);
  const plan = await makePlan();
  const counts: Record<string, number> = {};
  for (const { reason } of plan.skipped) counts[reason] = (counts[reason] ?? 0) + 1;
  const skipped = { counts, items: plan.skipped.filter((item) => item.reason !== "too-recent") };
  if (options.apply !== true)
    return {
      ...base,
      mode: "dry-run",
      tasks: plan.tasks,
      epics: plan.epics,
      epicMembers: plan.epicMembers,
      skipped,
      invalid: plan.invalid,
      failed: [],
    } as ArchiveCommandResult;
  const moved = await applyArchive(harnixRoot, plan, { replan: makePlan });
  const epicMembers = Object.fromEntries(moved.epics.map((id) => [id, plan.epicMembers[id] ?? []]));
  return {
    ...base,
    mode: "apply",
    tasks: moved.tasks,
    epics: moved.epics,
    epicMembers,
    skipped,
    invalid: plan.invalid,
    failed: moved.failed,
  } as ArchiveCommandResult;
}
