import { describe, expect, it } from "vitest";

import { extractCodeImpactSection, markdownCode, renderCodeImpact } from "src/core/tasks/task-review-impact.js";

const base = { prd: false, plan: false, design: false };

describe("changed files of the review page", () => {
  it("sums up by folder and keeps every file one click away", () => {
    const page = renderCodeImpact({
      ...base,
      codeImpact: [
        { path: "src/core/epic.ts", status: "modified", additions: 25, deletions: 10 },
        { path: "src/core/new.ts", status: "added", additions: 52, deletions: 0 },
        { path: "logo.png", status: "deleted" },
      ],
      codeImpactFolders: [{ path: "src/core/", files: 2, additions: 77, deletions: 10 }],
      codeImpactTruncated: 4,
    }).join("\n");
    expect(page).toContain("## File đã đổi\n\n| Thư mục | Số file | Dòng |");
    expect(page).toContain("| `src/core/` | 2 | +77 / -10 |");
    expect(page).toContain("<summary>Từng file (7)</summary>\n\n| File | Loại | Dòng |");
    expect(page).toContain("| `src/core/epic.ts` | modified | +25 / -10 |");
    expect(page).toContain("| `src/core/new.ts` | added | +52 / -0 |");
    expect(page).toContain("| `logo.png` | deleted | - |");
    expect(page).toMatch(/_\(còn 4 file không liệt kê\)_\n\n<\/details>$/u);
  });

  it("is absent without changes, and keeps an earlier section verbatim, the one of an older version too", () => {
    expect(renderCodeImpact(base)).toEqual([]);
    expect(extractCodeImpactSection("# nothing\n")).toBeUndefined();
    for (const heading of ["## File đã đổi", "## Code impact"]) {
      const section = extractCodeImpactSection(`# t\n\n${heading}\n\n| a |\n\n## Next\n\nx\n`)!;
      expect(section).toEqual(["", heading, "", "| a |"]);
      expect(renderCodeImpact({ ...base, preservedCodeImpact: section })).toEqual(section);
    }
  });

  it("renders a hostile file name as one safe table cell", () => {
    expect(markdownCode("src/a.ts")).toBe("`src/a.ts`");
    expect(markdownCode("a|b.ts")).toBe("`a\\|b.ts`");
    expect(markdownCode("odd`name.ts")).toBe("`` odd`name.ts ``");
    expect(markdownCode("x\n## Injected\r\n[link](http://example.test)")).toBe(
      "`x?## Injected??[link](http://example.test)`",
    );
  });
});
