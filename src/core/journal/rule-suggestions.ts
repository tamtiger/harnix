import { compareCodeUnits } from "src/utils/order.js";

export const MIN_INCIDENTS = 3;
export const MAX_RULE_DRAFTS = 5;
export const MAX_COUPLING_DRAFTS = 5;
/** A commit touching more files than this is a sweep (rename, format, release), not a signal about two files. */
const MAX_FILES_PER_COMMIT = 30;
const MAX_FILES_PER_DAY = 40;
const AREA_SEGMENTS = 2;
const DATE = /^\d{4}-\d{2}-\d{2}$/u;
const REVERT_SUBJECT = /^(?:revert\b|fixup!|squash!)/iu;
const FIX_SUBJECT = /^(?:fix|hotfix|bugfix)(?:\(|:|\s|!)|^(?:sửa lỗi|sua loi)\b/iu;
/** Files every release or install touches; they say nothing about what else must change. */
const NOISE =
  /(?:^|\/)(?:CHANGELOG\.md|README\.md|package\.json|pnpm-lock\.yaml|package-lock\.json|yarn\.lock)$|^\.harnix\//u;

export interface HistoryCommit {
  /** Author date as `YYYY-MM-DD`. */
  date: string;
  subject: string;
  files: readonly string[];
}

export interface RuleDraft {
  kind: "revert-chain" | "fix-hotspot";
  /** Repository-relative directory the incidents share. */
  area: string;
  /** Different days with an incident there; several on one day count once. */
  evidence: number;
  /** One imperative sentence without a commit id or a date; the reviewer rewords it before promoting. */
  statement: string;
}

export interface CouplingDraft {
  files: [string, string];
  /** Days on which both files changed. */
  days: number;
  /** Of those days, how many had no single commit holding both. */
  splitDays: number;
  statement: string;
}

export interface RuleSuggestions {
  rules: RuleDraft[];
  coupling: CouplingDraft[];
}

function areaOf(path: string): string | undefined {
  const segments = path.split("/");
  if (segments.length < 2) return undefined;
  return segments.slice(0, Math.min(AREA_SEGMENTS, segments.length - 1)).join("/");
}

function incidentAreas(commits: readonly HistoryCommit[], kind: RuleDraft["kind"]): Map<string, Set<string>> {
  const pattern = kind === "revert-chain" ? REVERT_SUBJECT : FIX_SUBJECT;
  const days = new Map<string, Set<string>>();
  for (const commit of commits) {
    if (!pattern.test(commit.subject.trim()) || commit.files.length > MAX_FILES_PER_COMMIT) continue;
    for (const file of commit.files) {
      const area = NOISE.test(file) ? undefined : areaOf(file);
      if (area !== undefined) days.set(area, (days.get(area) ?? new Set()).add(commit.date));
    }
  }
  return days;
}

function ruleStatement(kind: RuleDraft["kind"], area: string): string {
  return kind === "fix-hotspot"
    ? `Khi sửa ${area}, đọc lại các lỗi trước đó của vùng này và chạy test của nó trước khi coi là xong, vì vùng này đã bị sửa lỗi nhiều lần.`
    : `Trước khi đổi ${area}, chạy test của vùng này và xem lại thay đổi trước đó, vì vùng này đã bị hoàn tác hoặc sửa chắp vá nhiều lần.`;
}

/** Areas with incidents on at least {@link MIN_INCIDENTS} different days that no existing rule or guide names. */
function ruleDrafts(commits: readonly HistoryCommit[], existing: string): RuleDraft[] {
  const known = existing.toLowerCase();
  const drafts: RuleDraft[] = [];
  for (const kind of ["revert-chain", "fix-hotspot"] as const) {
    for (const [area, days] of incidentAreas(commits, kind)) {
      if (days.size < MIN_INCIDENTS || known.includes(area.toLowerCase())) continue;
      drafts.push({ kind, area, evidence: days.size, statement: ruleStatement(kind, area) });
    }
  }
  return drafts
    .sort(
      (left, right) =>
        right.evidence - left.evidence ||
        compareCodeUnits(left.area, right.area) ||
        compareCodeUnits(left.kind, right.kind),
    )
    .slice(0, MAX_RULE_DRAFTS);
}

function couplingDrafts(commits: readonly HistoryCommit[], existing: string): CouplingDraft[] {
  const known = existing.toLowerCase();
  const byDay = new Map<string, HistoryCommit[]>();
  for (const commit of commits) {
    if (commit.files.length > MAX_FILES_PER_COMMIT) continue;
    byDay.set(commit.date, [...(byDay.get(commit.date) ?? []), commit]);
  }
  const tally = new Map<string, { days: number; splitDays: number }>();
  for (const dayCommits of byDay.values()) {
    const files = [...new Set(dayCommits.flatMap((commit) => commit.files).filter((file) => !NOISE.test(file)))]
      .sort(compareCodeUnits)
      .slice(0, MAX_FILES_PER_DAY);
    const together = new Set<string>();
    for (const commit of dayCommits) {
      const own = files.filter((file) => commit.files.includes(file));
      for (let left = 0; left < own.length; left += 1)
        for (let right = left + 1; right < own.length; right += 1) together.add(`${own[left]}\n${own[right]}`);
    }
    for (let left = 0; left < files.length; left += 1)
      for (let right = left + 1; right < files.length; right += 1) {
        const key = `${files[left]}\n${files[right]}`;
        const entry = tally.get(key) ?? { days: 0, splitDays: 0 };
        entry.days += 1;
        if (!together.has(key)) entry.splitDays += 1;
        tally.set(key, entry);
      }
  }
  const drafts: CouplingDraft[] = [];
  for (const [key, { days, splitDays }] of tally) {
    const [first, second] = key.split("\n") as [string, string];
    if (days < MIN_INCIDENTS || splitDays * 2 <= days) continue;
    if (known.includes(first.toLowerCase()) && known.includes(second.toLowerCase())) continue;
    drafts.push({
      files: [first, second],
      days,
      splitDays,
      statement: `Khi sửa ${first}, kiểm tra ${second} (và ngược lại), vì hai file này hay đổi cùng nhau nhưng thường nằm ở hai commit khác nhau.`,
    });
  }
  return drafts
    .sort(
      (left, right) =>
        right.days - left.days ||
        right.splitDays - left.splitDays ||
        compareCodeUnits(left.files.join("\n"), right.files.join("\n")),
    )
    .slice(0, MAX_COUPLING_DRAFTS);
}

/**
 * Draft rules from recent history. A rule needs {@link MIN_INCIDENTS} independent incidents (different days) in one
 * area; a coupling needs the same count of days on which two files changed in separate commits. Pure: the caller
 * supplies the commits and the text of the rules and guides that already exist, so a covered area is left out.
 */
export function suggestRules(commits: readonly HistoryCommit[], existing: string): RuleSuggestions {
  const valid = commits.filter((commit) => DATE.test(commit.date));
  return { rules: ruleDrafts(valid, existing), coupling: couplingDrafts(valid, existing) };
}

/** Commits from `git log --name-only` output whose records start with U+001E and split date and subject by U+001F. */
export function parseGitHistory(output: string): HistoryCommit[] {
  const commits: HistoryCommit[] = [];
  for (const record of output.split("\u001e")) {
    const [header = "", ...rest] = record.split("\n");
    const [date = "", subject = ""] = header.split("\u001f");
    if (!DATE.test(date.trim())) continue;
    commits.push({
      date: date.trim(),
      subject,
      files: rest.map((line) => line.trim()).filter((line) => line !== ""),
    });
  }
  return commits;
}
