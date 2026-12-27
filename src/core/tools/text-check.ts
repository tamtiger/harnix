import { hasInvisibleCharacter } from "src/core/doctor/skill-content-rules.js";
import { findCorruptedText } from "src/core/workflow/text-integrity.js";
import { inspectTextFile, type SkipReason } from "src/core/tools/text-files.js";
import { ToolUsageError, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";

const MAX_FINDINGS = 100;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u;

interface Finding {
  file: string;
  line: number;
  rule: string;
}

function inspectText(name: string, text: string): Finding[] {
  const findings: Finding[] = [];
  if (text.startsWith("﻿")) findings.push({ file: name, line: 1, rule: "bom" });
  const crlf = (text.match(/\r\n/gu) ?? []).length;
  const lf = (text.match(/\n/gu) ?? []).length - crlf;
  if (crlf > 0 && lf > 0) findings.push({ file: name, line: 1, rule: "mixed-line-endings" });
  text.split(/\r?\n/u).forEach((line, index) => {
    if (CONTROL.test(line)) findings.push({ file: name, line: index + 1, rule: "control-character" });
    if (hasInvisibleCharacter(line, index === 0)) {
      findings.push({ file: name, line: index + 1, rule: "invisible-character" });
    }
    const corrupted = findCorruptedText(line);
    if (corrupted !== undefined) findings.push({ file: name, line: index + 1, rule: corrupted.reason });
  });
  return findings;
}

export const TEXT_CHECK_TOOL: ToolDefinition = {
  name: "text-check",
  kind: "builtin",
  summary:
    "Reports mojibake, U+FFFD, BOM, mixed CRLF and LF, stray control characters and invisible characters (zero-width, bidi, Unicode tags) with file:line.",
  details: { example: "harnix tool text-check README.md" },
  requires: [],
  args: [{ name: "<path...>", type: "positional", required: true, description: "Text files to inspect." }],
  run: (context): Promise<ToolOutput> => {
    const findings: Finding[] = [];
    const unread: { file: string; reason: SkipReason }[] = [];
    let skipped = 0;
    for (const path of context.parsed.positionals) {
      const file = inspectTextFile(context.cwd, path);
      if (file === "missing" || file === "directory")
        throw new ToolUsageError(
          file === "missing" ? `File not found: ${path}` : `Not a file: ${path}`,
          "harnix tool text-check <path...> takes files, separated by spaces.",
        );
      if (typeof file !== "string") {
        findings.push(...inspectText(file.name, file.text));
        continue;
      }
      skipped += 1;
      // A binary holds no text to check; any other file that was not read is not known to be clean.
      if (file !== "binary") unread.push({ file: path, reason: file });
    }
    return Promise.resolve({
      ok: findings.length === 0 && unread.length === 0,
      files: context.parsed.positionals.length - skipped,
      skipped,
      ...(unread.length === 0 ? {} : { unread: unread.slice(0, MAX_FINDINGS) }),
      count: findings.length,
      findings: findings.slice(0, MAX_FINDINGS),
    });
  },
};
