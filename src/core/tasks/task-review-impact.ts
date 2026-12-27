import type { CodeImpactItem, ReviewArtifacts } from "./task-review.js";

const HEADING = "## File đã đổi";
/** The heading before 3.3.3; a finished task keeps the section it already has. */
const LEGACY_HEADING = "## Code impact";
const STATUS_LABELS: Record<CodeImpactItem["status"], string> = { added: "mới", modified: "sửa", deleted: "xóa" };

/** The changed-files section of an earlier `review.md`, up to the next `## ` heading. */
export function extractCodeImpactSection(review: string): string[] | undefined {
  const lines = review.split("\n");
  const start = lines.findIndex((line) => line === HEADING || line === LEGACY_HEADING);
  if (start < 0) return undefined;
  const length = lines.slice(start + 1).findIndex((line) => line.startsWith("## "));
  const section = lines.slice(start, length < 0 ? undefined : start + 1 + length);
  while (section.at(-1) === "") section.pop();
  return ["", ...section];
}

/** A file name as an inline code span that cannot break the table or add markdown: no control characters, no bare pipe. */
export function markdownCode(path: string): string {
  // eslint-disable-next-line no-control-regex -- control characters are exactly what a file name must not carry here
  const safe = path.replace(/[\u0000-\u001f\u007f]/gu, "?").replaceAll("|", "\\|");
  const longestRun = Math.max(0, ...(safe.match(/`+/gu) ?? []).map((run) => run.length));
  const fence = "`".repeat(longestRun + 1);
  return longestRun > 0 ? `${fence} ${safe} ${fence}` : `${fence}${safe}${fence}`;
}

const changes = (item: { additions?: number; deletions?: number }): string =>
  item.additions === undefined && item.deletions === undefined
    ? "-"
    : `+${item.additions ?? 0} / -${item.deletions ?? 0}`;

/** A summary by folder, so a long change reads in a glance; every file stays one click away. */
export function renderCodeImpact(artifacts: ReviewArtifacts): string[] {
  if (artifacts.preservedCodeImpact !== undefined) return artifacts.preservedCodeImpact;
  const items = artifacts.codeImpact;
  if (items === undefined || items.length === 0) return [];
  const hidden = artifacts.codeImpactTruncated ?? 0;
  const folders = artifacts.codeImpactFolders ?? [];
  const lines = ["", HEADING, ""];
  if (folders.length > 0) {
    lines.push("| Thư mục | Số file | Dòng |", "| --- | --- | --- |");
    for (const folder of folders) lines.push(`| ${markdownCode(folder.path)} | ${folder.files} | ${changes(folder)} |`);
    lines.push("", "<details>", `<summary>Từng file (${items.length + hidden})</summary>`, "");
  }
  lines.push("| File | Loại | Dòng |", "| --- | --- | --- |");
  for (const item of items)
    lines.push(`| ${markdownCode(item.path)} | ${STATUS_LABELS[item.status]} | ${changes(item)} |`);
  if (hidden > 0) lines.push("", `_(còn ${hidden} file không liệt kê)_`);
  if (folders.length > 0) lines.push("", "</details>");
  return lines;
}
