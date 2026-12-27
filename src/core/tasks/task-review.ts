import { formatDisplay } from "src/utils/clock.js";
import { markdownCode, renderCodeImpact } from "./task-review-impact.js";
import type { TaskRecord } from "./task-schema.js";
import { selectLatestEvidence } from "./task-state.js";

export { extractCodeImpactSection, markdownCode } from "./task-review-impact.js";

type Check = TaskRecord["validationPlan"][number];
type Evidence = TaskRecord["evidence"][number];
/** The shape every schema version shares once the fields only newer records have are optional. */
interface NewerFields {
  epicId?: string;
  followUpOf?: string;
  decisions?: { id: string; text: string; rationale: string }[];
  residualRisks?: { id: string; text: string; severity: string }[];
}

const RESULT_LABELS: Record<Evidence["result"], string> = { pass: "đạt", fail: "không đạt", skipped: "bỏ qua" };

const newer = (task: TaskRecord): NewerFields => task;
const latestOf = (task: TaskRecord, check: Check): Evidence | undefined =>
  selectLatestEvidence(task.evidence, check.id);
const isPassed = (task: TaskRecord, check: Check): boolean => latestOf(task, check)?.result === "pass";
const baselineOf = (check: Check) => ("baseline" in check ? check.baseline : undefined);

/** One line that answers "is it finished?" and never calls a task clean while a required check is not. */
function renderVerdict(task: TaskRecord): string[] {
  const criteria = task.acceptanceCriteria;
  const waived = criteria.filter((criterion) => criterion.status === "waived").length;
  const met = criteria.filter((criterion) => criterion.status === "met").length;
  const required = task.validationPlan.filter((check) => check.required);
  const open = required.filter((check) => !isPassed(task, check));
  const progress =
    `đạt ${met}/${criteria.length} tiêu chí${waived > 0 ? ` (${waived} được miễn)` : ""}, ` +
    `${required.length - open.length}/${required.length} check bắt buộc`;
  if (task.status === "cancelled") return [`**Kết luận:** Đã hủy. Lý do: ${task.cancellation?.reason ?? "không ghi"}`];
  if (task.status === "blocked")
    return [
      `**Kết luận:** Đang bị chặn (${task.blocker?.kind ?? "không rõ"}): ${task.blocker?.summary ?? "không ghi"}`,
      `**Bước tiếp theo:** ${task.blocker?.nextAction ?? "không ghi"}`,
    ];
  if (task.status !== "completed") return [`**Kết luận:** Chưa xong, ${progress}.`];
  if (open.length === 0) return [`**Kết luận:** Đã xong, ${progress}.`];
  return [
    `**Kết luận:** Đã xong nhưng còn ${open.length} check bắt buộc chưa đạt, ${progress}.`,
    ...open.map((check) => `- \`${check.id}\`: ${baselineText(check) ?? "không ghi lý do"}`),
  ];
}

function baselineText(check: Check): string | undefined {
  const baseline = baselineOf(check);
  return baseline === undefined
    ? undefined
    : `người dùng cho phép bỏ qua lỗi có sẵn (${baseline.classification}). ${baseline.scope}`;
}

/** Legacy `Z` and offset timestamps both render in the configured zone; an unparsable value is shown as stored. */
function displayTime(value: string, timezone: string): string {
  try {
    return formatDisplay(value, timezone);
  } catch {
    return value;
  }
}

export interface CodeImpactItem {
  path: string;
  status: "added" | "modified" | "deleted";
  additions?: number;
  deletions?: number;
}

export interface CodeImpactFolder {
  path: string;
  files: number;
  additions: number;
  deletions: number;
}

export interface ReviewArtifacts {
  prd: boolean;
  plan: boolean;
  design: boolean;
  codeImpact?: CodeImpactItem[];
  /** Totals by folder over every changed file, the unlisted ones included. */
  codeImpactFolders?: CodeImpactFolder[];
  /** Files beyond the listed ones; shown as a trailing note. */
  codeImpactTruncated?: number;
  /** The previous changed-files lines, kept verbatim when the task is finished and no longer measured. */
  preservedCodeImpact?: string[];
}

function renderHeader(task: TaskRecord, artifacts: ReviewArtifacts, timezone: string): string[] {
  const { epicId, followUpOf } = newer(task);
  const documents = (["prd", "plan", "design"] as const)
    .filter((name) => artifacts[name])
    .map((name) => `[\`${name}.md\`](./${name}.md)`);
  return [
    `# ${task.title}`,
    "",
    ...renderVerdict(task),
    "",
    `- **ID:** \`${task.id}\` (${task.mode}, ${task.status}/${task.checkpoint})`,
    ...(epicId === undefined ? [] : [`- **Epic:** \`${epicId}\``]),
    ...(followUpOf === undefined ? [] : [`- **Làm tiếp từ:** \`${followUpOf}\``]),
    `- **Tạo:** ${displayTime(task.createdAt, timezone)}`,
    `- **Cập nhật:** ${displayTime(task.updatedAt, timezone)}`,
    ...(documents.length === 0 ? [] : [`- **Tài liệu:** ${documents.join(", ")}`]),
    ...(sameText(task.goal, task.title) ? [] : ["", "## Mục tiêu", "", task.goal]),
    ...(task.nonGoals.length === 0 ? [] : ["", "## Ngoài phạm vi", "", ...task.nonGoals.map((item) => `- ${item}`)]),
  ];
}

/** Whether a goal only repeats the title, which is all `--init` can fill in when none is given. */
export function sameText(left: string, right: string): boolean {
  const plain = (text: string): string => text.trim().replace(/[.\s]+$/u, "");
  return plain(left) === plain(right);
}

const CRITERION_LABELS: Record<string, string> = { met: "đạt", pending: "chưa kiểm", waived: "được miễn" };

/** The checks that say something about one criterion: whole-suite checks only when nothing narrower covers it. */
function provedBy(task: TaskRecord, criterionId: string): string {
  const covering = task.validationPlan.filter(
    (check) => check.required && "criterionIds" in check && check.criterionIds?.includes(criterionId) === true,
  );
  const focused = covering.filter((check) => check.scope === "focused");
  return (focused.length > 0 ? focused : covering).map((check) => `\`${check.id}\``).join(", ");
}

function renderCriteria(task: TaskRecord): string[] {
  const lines = ["", "## Tiêu chí", ""];
  if (task.acceptanceCriteria.length === 0) return [...lines, "_Chưa có._"];
  for (const criterion of task.acceptanceCriteria) {
    const box = criterion.status === "met" ? "[x]" : "[ ]";
    const reason = criterion.status === "waived" ? `. Lý do: ${criterion.waiverReason ?? "không ghi"}` : "";
    lines.push(
      `- ${box} \`${criterion.id}\` (${CRITERION_LABELS[criterion.status] ?? criterion.status}): ${criterion.text}${reason}`,
    );
    const checks = provedBy(task, criterion.id);
    if (checks !== "") lines.push(`  - Kiểm bằng: ${checks}`);
  }
  return lines;
}

function renderChecks(task: TaskRecord, timezone: string): string[] {
  const lines = ["", "## Check", ""];
  if (task.validationPlan.length === 0) lines.push("_Chưa có._");
  for (const check of task.validationPlan) {
    const latest = latestOf(task, check);
    const state =
      latest === undefined
        ? "chưa chạy"
        : `${RESULT_LABELS[latest.result]} (${displayTime(latest.recordedAt, timezone)})`;
    const optional = check.required ? "" : ", không bắt buộc";
    lines.push(
      `- ${isPassed(task, check) ? "[x]" : "[ ]"} \`${check.id}\`${optional}${check.description === check.id ? "" : `: ${check.description}`} — ${state}`,
    );
    lines.push(...renderRun(task, check, latest));
    const baseline = baselineText(check);
    if (baseline !== undefined) lines.push(`  - Ngoại lệ: ${baseline}`);
  }
  const planned = new Set(task.validationPlan.map((check) => check.id));
  const others = task.evidence.filter((item) => item.checkId === undefined || !planned.has(item.checkId));
  if (others.length > 0) lines.push("", "Ghi nhận khác:", "");
  for (const item of others)
    // An entry without a check and marked skipped is a note (a changed plan), not a check someone skipped.
    lines.push(
      `- ${item.result === "skipped" ? "" : `${RESULT_LABELS[item.result]}, `}${displayTime(item.recordedAt, timezone)}: ${item.summary}`,
    );
  return lines;
}

/** The declared command always shows, so a check that proves nothing (`echo ok`) or was typed by hand is visible. */
function renderRun(task: TaskRecord, check: Check, latest: Evidence | undefined): string[] {
  const cwd = "cwd" in check && check.cwd !== undefined ? ` (trong ${markdownCode(check.cwd)})` : "";
  const command = check.command === undefined ? "không khai báo" : `${markdownCode(check.command)}${cwd}`;
  const lines = [`  - Lệnh: ${command}`];
  if (latest === undefined) return lines;
  // `--run-check` writes "<command> — exit <n>": the command is already above.
  const prefix = `${check.command ?? ""} — `;
  const summary = latest.summary.startsWith(prefix) ? latest.summary.slice(prefix.length) : latest.summary;
  return [...lines, `  - Kết quả: ${summary}${rerunNote(task, check)}`];
}

function rerunNote(task: TaskRecord, check: Check): string {
  const earlier = task.evidence.filter((item) => item.checkId === check.id).slice(0, -1);
  if (earlier.length === 0) return "";
  const failed = earlier.filter((item) => item.result === "fail").length;
  return ` _(đã chạy ${earlier.length} lần trước đó${failed > 0 ? `, ${failed} lần không đạt` : ""})_`;
}

function renderNotes(task: TaskRecord): string[] {
  const { decisions = [], residualRisks = [] } = newer(task);
  return [
    ...(residualRisks.length === 0
      ? []
      : [
          "",
          "## Rủi ro và việc còn nợ",
          "",
          ...residualRisks.map((risk) => `- **${risk.id}** (${risk.severity}): ${risk.text}`),
        ]),
    ...(decisions.length === 0
      ? []
      : [
          "",
          "## Quyết định",
          "",
          ...decisions.flatMap((item) => [`- **${item.id}**: ${item.text}`, `  - Vì sao: ${item.rationale}`]),
        ]),
  ];
}

function renderScope(task: TaskRecord): string[] {
  const paths = [...(task.relevantPaths ?? []), ...(task.relevantSpecs ?? [])];
  if (paths.length === 0) return [];
  return ["", "## Phạm vi đã khai", "", paths.map((path) => `\`${path}\``).join(", ")];
}

/** Derived, always-overwritten human page; it carries no obligation and is never a source of truth. */
export function renderTaskReview(task: TaskRecord, artifacts: ReviewArtifacts, timezone: string): string {
  const lines = [
    ...renderHeader(task, artifacts, timezone),
    ...renderCriteria(task),
    ...renderChecks(task, timezone),
    ...renderNotes(task),
    ...renderCodeImpact(artifacts),
    ...renderScope(task),
  ];
  return `${lines.join("\n")}\n`;
}
