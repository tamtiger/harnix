import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { canonicalSkills } from "src/skills/catalog.js";

const root = process.cwd();
const TABLE_FILE = "docs/RULE_OWNERSHIP.md";
const MIN_RULE_GROUPS = [
  "Cổng ready và finish",
  "Thời điểm review",
  "Chính sách version",
  "Trạng thái task",
  "Secret",
  "Trần token",
];

interface Row {
  rule: string;
  canonical: string;
  cells: string;
}

function rows(): Row[] {
  return readFileSync(join(root, TABLE_FILE), "utf8")
    .split("\n")
    .filter((line) => line.startsWith("| ") && !line.startsWith("| ---") && !line.startsWith("| Nhóm quy tắc"))
    .map((line) => {
      const [rule = "", canonical = "", ...rest] = line
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim());
      return { rule, canonical, cells: [canonical, ...rest].join(" | ") };
    });
}

const ticks = (text: string): string[] => [...text.matchAll(/`([^`]+)`/gu)].map((match) => match[1] ?? "");

const read = (path: string): Promise<string> => readFile(join(process.cwd(), path), "utf8");
const REFERENCE = "docs/MAINTAINER_REFERENCE.md";
/** Every session of this repository loads AGENTS.md, so it holds rules only and stays below this size. */
const MAX_BYTES = 46_800;
const VERSION_MARK = /\b(?:from|since|until)\s+v?\d+\.\d+|(?<!\p{L})(?:từ|kể từ|tại bản phát hành)\s+v?\d+\.\d+/giu;

const versionMarks = (text: string): string[] => [...text.matchAll(VERSION_MARK)].map((match) => match[0]);
/** Sections AGENTS.md sends the reader to: "Details: `docs/MAINTAINER_REFERENCE.md`, Repository map." */
const pointers = (text: string): string[] =>
  [...text.matchAll(/`docs\/MAINTAINER_REFERENCE\.md`, ([^.\n]+(?:\.md [^.\n]+)?)\./gu)].map((match) => match[1] ?? "");
const headings = (text: string): string[] => [...text.matchAll(/^## (.+?)\r?$/gmu)].map((match) => match[1] ?? "");

describe("docs/RULE_OWNERSHIP.md", () => {
  it("names every rule group with an owner and a detail location", () => {
    const names = rows().map((row) => row.rule);

    for (const group of MIN_RULE_GROUPS) expect(names, group).toContain(group);
    for (const row of rows()) expect(ticks(row.cells).length, row.rule).toBeGreaterThanOrEqual(2);
  });

  it("points only at files that exist", () => {
    for (const row of rows())
      for (const token of ticks(row.cells))
        if (/^[\w./-]+\.(?:md|ts|mjs|json)$/u.test(token))
          expect(existsSync(join(root, token)), `${row.rule}: ${token}`).toBe(true);
  });

  it("points only at skill references that exist", () => {
    const known = new Set(
      canonicalSkills.flatMap((skill) => Object.keys(skill.references).map((topic) => `${skill.name}/${topic}`)),
    );

    for (const row of rows())
      for (const token of ticks(row.cells)) {
        const match = /^harnix skill (harnix-[\w-]+) --reference ([\w-]+)$/u.exec(token);
        if (match) expect(known.has(`${match[1]}/${match[2]}`), `${row.rule}: ${token}`).toBe(true);
      }
  });

  // The canonical column must name the owner, and that owner must carry the rule's own wording.
  const OWNER_PHRASES: [string, string, string, string][] = [
    ["Cổng ready và finish", "src/templates/harnix/workflow.md", "src/templates/harnix/workflow.md", "**Ready:**"],
    ["Thời điểm review", "AGENTS.md", "AGENTS.md", "Thời điểm `harnix-review`:"],
    ["Chính sách version", "AGENTS.md", "AGENTS.md", "pnpm version:sync"],
    ["Trạng thái task", "src/templates/harnix/workflow.md", "src/templates/harnix/workflow.md", "## Task state"],
    [
      "Bằng chứng và độ tươi",
      "harnix skill harnix-verify --reference evidence",
      "src/skills/harnix-verify/references/evidence.md",
      "inputDigest",
    ],
    [
      "Epic và gom member",
      "harnix skill harnix-plan --reference epic",
      "src/skills/harnix-plan/references/epic.md",
      "## Grouping members",
    ],
    ["Secret", "src/core/workflow/secret-scan.ts", "src/core/workflow/secret-scan.ts", "harnix-secret-waiver"],
    [
      "Commit và branch",
      "src/templates/harnix/activation.ts",
      "src/templates/harnix/activation.ts",
      "git branch --show-current",
    ],
    [
      "Trần token",
      "src/templates/harnix/token-budgets.json",
      "src/templates/harnix/token-budgets.json",
      "referenceExemptions",
    ],
  ];

  it.each(OWNER_PHRASES)(
    "%s: the canonical owner %s carries the wording of the rule",
    (group, anchor, file, phrase) => {
      const row = rows().find((candidate) => candidate.rule === group);

      expect(row?.canonical ?? "", `${group}: canonical column`).toContain(anchor);
      expect(readFileSync(join(root, file), "utf8"), `${file} lost "${phrase}"`).toContain(phrase);
    },
  );
});

describe("grouping work into tasks and epics", () => {
  const SURFACES: [string, RegExp[]][] = [
    [
      "src/skills/harnix-plan/references/epic.md",
      [
        /One request makes at most one epic/u,
        /second one only when the user agrees/u,
        /small work is a slice/u,
        /Lite member needs the risk or order reason/u,
      ],
    ],
    ["src/skills/harnix-plan/SKILL.md", [/one request, at most one epic/u, /small work is a slice of a Full task/u]],
    ...["AGENTS.md", "docs/HARNIX_WORKFLOW.md"].map((file): [string, RegExp[]] => [
      file,
      [
        /một yêu cầu của người dùng tạo tối đa một epic/u,
        /mở epic thứ hai.{0,30}phải có người dùng đồng ý/u,
        /việc nhỏ là slice trong một task Full/u,
        /member Lite chỉ khi tách được bằng rủi ro hoặc thứ tự/u,
      ],
    ]),
  ];

  it.each(SURFACES)("%s says one request makes one epic and small work is a slice", (file, rules) => {
    const text = readFileSync(join(root, file), "utf8");

    for (const rule of rules) expect(text, `${file}: ${String(rule)}`).toMatch(rule);
  });
});

describe("AGENTS.md", () => {
  it("stays small enough to load in every session", async () => {
    expect(Buffer.byteLength((await read("AGENTS.md")).replaceAll("\r\n", "\n"))).toBeLessThan(MAX_BYTES);
  });

  it("states current rules without telling since which version they hold", async () => {
    expect(versionMarks(await read("AGENTS.md"))).toEqual([]);
  });

  it.each([
    "From 2.50.0 it prints",
    "(từ 2.41.1, x)",
    "Từ 2.38.0: y",
    "Since 2.43.0, on win32",
    "tại bản phát hành 2.0.0",
  ])("recognises the version mark in %j", (text) => {
    expect(versionMarks(text)).toHaveLength(1);
  });

  it.each(["Node.js `>=18`", "a real `agy` 1.6.4 session", "from section 11 in order"])("accepts %j", (text) => {
    expect(versionMarks(text)).toEqual([]);
  });

  it("points at every section of the maintainer reference, and only at sections that exist", async () => {
    const named = pointers(await read("AGENTS.md"));

    expect([...new Set(named)].sort()).toEqual(headings(await read(REFERENCE)).sort());
  });
});
