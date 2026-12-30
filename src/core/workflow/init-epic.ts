import { readProjectTimezone } from "src/core/config/config.js";
import type { EpicRecord } from "src/core/epics/epic.js";
import type { EpicMember } from "src/core/epics/members.js";
import type { TaskMode, TaskRecord } from "src/core/tasks/task.js";
import { formatInstant, idPrefix } from "src/utils/clock.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";
import { epicInitAdvisories, readLiveEpicMembers, unstartedEpicAdvisories } from "./epic-init-advisory.js";
import { epicSizeAdvisories } from "./epic-size-advisory.js";
import { flagIssueError } from "./flag-issues.js";
import { asciiFold, slugOrIssue } from "./init-issues.js";
import { prepareInitTask, type PreparedInitTask } from "./init-task.js";
import { saveWorkflow } from "./save.js";
import { currentInstant } from "./support.js";

export interface InitEpicOptions {
  title: string | undefined;
  slug?: string | undefined;
  goal?: string | undefined;
  /** One `<title>|<english-slug>[|cwd=<dir>][|command=<cmd>]` per member task, in run order. */
  members: string[] | undefined;
  /** `lite` (default) or `full`, for every member. */
  mode?: string | undefined;
  command?: string | undefined;
  input?: string[] | undefined;
  dryRun?: boolean | undefined;
  injectedNow?: string | undefined;
}

export interface InitEpicResult {
  dryRun: boolean;
  epic: { id: string; title: string; goal: string };
  members: { id: string; title: string; checks: string[] }[];
  /** Advice printed in the result and as `notice:` on stderr, since a caller may read only one of them. */
  advisories: string[];
  /** The first member, now active; absent for a dry run. */
  task?: TaskRecord;
}

interface MemberSpec {
  title: string;
  slug: string;
  cwd?: string;
  command?: string;
}

const MEMBER_OPTIONS = /\|(?=(?:cwd|command)=)/u;

/** `[|cwd=<dir>][|command=<cmd>]` after the slug; the command comes last and keeps every later `|`. */
function memberOptions(spec: string): { head: string; cwd?: string; command?: string; issue?: string } {
  const start = spec.search(MEMBER_OPTIONS);
  if (start < 0) return { head: spec };
  const tail = spec.slice(start + 1);
  const match = /^(?:cwd=([^|]*)(?:\||$))?(?:command=(.*))?$/su.exec(tail);
  const head = spec.slice(0, start);
  if (match === null) return { head, issue: `--member "${spec}": options are cwd=<dir> then command=<cmd>.` };
  const cwd = match[1]?.trim();
  const command = match[2]?.trim();
  return { head, ...(cwd ? { cwd } : {}), ...(command ? { command } : {}) };
}

const EXAMPLE =
  'harnix workflow --init-epic --title "<epic title>" --slug <english-slug> --member "<title A>|<slug-a>" --member "<title B>|<slug-b>"';

/** Every problem of the `--member` specs and the epic title at once, so one call fixes them all. */
function parseMembers(raw: readonly string[]): { members: MemberSpec[]; issues: string[] } {
  const issues: string[] = [];
  const members: MemberSpec[] = [];
  for (const spec of raw) {
    const { head, issue, ...own } = memberOptions(spec);
    if (issue !== undefined) {
      issues.push(issue);
      continue;
    }
    const cut = head.lastIndexOf("|");
    const title = (cut < 0 ? head : head.slice(0, cut)).trim();
    const slug = cut < 0 ? undefined : head.slice(cut + 1).trim();
    if (title === "" || slug === undefined || slug === "") {
      issues.push(`--member "${spec}" must be "<title>|<english-slug>" with both parts.`);
      continue;
    }
    const resolved = slugOrIssue(title, slug);
    if (resolved.slug === undefined) issues.push(`--member "${title}": ${resolved.issue ?? "invalid slug."}`);
    else members.push({ title, slug: resolved.slug, ...own });
  }
  const seen = new Set<string>();
  for (const { slug } of members) {
    if (seen.has(slug)) issues.push(`--member slug ${slug} is used twice; each member needs its own slug.`);
    seen.add(slug);
  }
  return { members, issues };
}

function checkParams(options: InitEpicOptions) {
  const issues: string[] = [];
  const title = options.title?.trim() ?? "";
  if (title === "") issues.push("workflow --init-epic requires a non-empty --title.");
  const epicSlug = slugOrIssue(title, options.slug);
  if (title !== "" && epicSlug.slug === undefined) issues.push(epicSlug.issue ?? "invalid --slug.");
  const rawMembers = options.members ?? [];
  if (rawMembers.length < 2)
    issues.push('an epic groups at least 2 tasks: pass --member "<title>|<english-slug>" twice or more.');
  const parsed = parseMembers(rawMembers);
  issues.push(...parsed.issues);
  if (issues.length > 0) {
    const hintSlug = epicSlug.slug ?? (asciiFold(title) || "epic");
    throw flagIssueError("workflow --init-epic", issues, EXAMPLE.replace("<english-slug>", hintSlug));
  }
  return { title, slug: epicSlug.slug as string, members: parsed.members };
}

/** The member view the advisories read, taken from a task that is not saved yet. */
function asMember(task: TaskRecord): EpicMember {
  return {
    id: task.id,
    status: task.status,
    mode: task.mode,
    title: task.title,
    goal: task.goal,
    acceptanceCriteriaCount: task.acceptanceCriteria.length,
    requiredChecks: task.validationPlan.flatMap((check) =>
      check.required && check.command !== undefined
        ? [{ command: check.command, ...(check.cwd === undefined ? {} : { cwd: check.cwd }), scope: check.scope }]
        : [],
    ),
  };
}

const MISSING_GOAL =
  'The epic goal only copies its title, so epic.md says nothing about why: pass --goal "<what the user gets when the epic is done>".';

/**
 * Creates an epic and all its member tasks in one save: IDs take the clock prefix, one second apart so the members run
 * in the order given, the first member becomes active and the rest stay in planning. A dry run only reports the plan.
 */
export async function initEpicWorkflow(root: string, options: InitEpicOptions): Promise<InitEpicResult> {
  const { title, slug, members } = checkParams(options);
  const goal = options.goal?.trim() || title;
  const now = await currentInstant(root, options.injectedNow);
  const harnixRoot = await resolveSafeHarnixPath(root);
  const timezone = await readProjectTimezone(harnixRoot);
  const baseMs = Date.parse(now);
  const epicId = `${idPrefix(baseMs, timezone)}-${slug}`;
  const prepared: PreparedInitTask[] = [];
  for (const [index, member] of members.entries()) {
    prepared.push(
      await prepareInitTask(root, {
        title: member.title,
        slug: member.slug,
        ...(options.mode === undefined ? {} : { mode: options.mode as TaskMode }),
        command: member.command ?? options.command,
        ...(member.cwd === undefined ? {} : { cwd: member.cwd }),
        input: options.input,
        epicPending: epicId,
        injectedNow: formatInstant(baseMs + (index + 1) * 1000, timezone),
      }),
    );
  }
  const epic: EpicRecord = {
    generator: "harnix",
    schemaVersion: 1,
    id: epicId,
    title,
    goal,
    createdAt: now,
    updatedAt: now,
  };
  const summary = {
    epic: { id: epicId, title, goal },
    members: prepared.map(({ candidate }) => ({
      id: candidate.id,
      title: candidate.title,
      checks: candidate.validationPlan.map(({ id }) => id),
    })),
  };
  const advisories = [
    ...(goal === title ? [MISSING_GOAL] : []),
    ...epicSizeAdvisories(prepared.length),
    ...epicInitAdvisories(prepared.map(({ candidate }) => asMember(candidate))),
    ...unstartedEpicAdvisories(await readLiveEpicMembers(harnixRoot), baseMs),
  ];
  if (options.dryRun === true) return { dryRun: true, ...summary, advisories };
  const [first, ...rest] = prepared as [PreparedInitTask, ...PreparedInitTask[]];
  const task = await saveWorkflow(root, {
    epic,
    task: first.candidate,
    epicMembers: rest.map(({ candidate }) => candidate),
    ...(first.artifacts ? { artifacts: first.artifacts } : {}),
  });
  return { dryRun: false, ...summary, advisories, task };
}
