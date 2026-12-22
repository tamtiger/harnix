import { describe, expect, it } from "vitest";
import { exerciseAdvisories } from "src/core/workflow/exercise-advisory.js";
import { buildCheck, buildCriterion, buildTaskV3 } from "test/support/builders.js";

function taskWith(text: string, check: Parameters<typeof buildCheck>[0] = {}) {
  return buildTaskV3({
    acceptanceCriteria: [buildCriterion({ id: "ac-1", text })],
    validationPlan: [buildCheck({ id: "chk-1", criterionIds: ["ac-1"], required: true, ...check })],
  });
}

describe("exerciseAdvisories", () => {
  it("warns when a criterion describes an endpoint and no required check starts with exercise", () => {
    const found = exerciseAdvisories(taskWith("GET /orders trả về HTTP 200 với danh sách đơn"));
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("ac-1");
    expect(found[0]).toContain("harnix skill harnix-exercise");
  });

  it("warns for a command, a screen and a browser flow written in Vietnamese or English", () => {
    for (const text of [
      "Lệnh CLI in ra JSON hợp lệ",
      "Giao diện hiển thị tổng tiền đúng",
      "Người dùng mở trình duyệt và thấy trang đăng nhập",
      "The page shows the total",
    ]) {
      expect(exerciseAdvisories(taskWith(text))).toHaveLength(1);
    }
  });

  it("stays silent when the criterion has no observable behavior", () => {
    expect(exerciseAdvisories(taskWith("Hàm tính phí làm tròn đến đồng gần nhất"))).toEqual([]);
    expect(exerciseAdvisories(taskWith("Therapist notes remain unchanged"))).toEqual([]);
  });

  it("accepts a required check whose id or description starts with exercise and covers the criterion", () => {
    expect(exerciseAdvisories(taskWith("API trả 200", { id: "exercise-orders" }))).toEqual([]);
    expect(exerciseAdvisories(taskWith("API trả 200", { description: "Exercise: gọi endpoint thật" }))).toEqual([]);
  });

  it("ignores an exercise check that is optional or does not cover the criterion", () => {
    expect(exerciseAdvisories(taskWith("API trả 200", { id: "exercise-orders", required: false }))).toHaveLength(1);
    expect(exerciseAdvisories(taskWith("API trả 200", { id: "exercise-orders", criterionIds: [] }))).toHaveLength(1);
  });

  it("accepts an id with an exercise segment such as chk-exercise-api but not exercises or unexercised", () => {
    for (const id of ["chk-exercise-api", "exercise-cli", "chk-exercise"]) {
      expect(exerciseAdvisories(taskWith("API trả 200", { id }))).toEqual([]);
    }
    for (const id of ["chk-exercises", "chk-unexercised", "chk-exerciseapi"]) {
      expect(exerciseAdvisories(taskWith("API trả 200", { id }))).toHaveLength(1);
    }
    expect(exerciseAdvisories(taskWith("API trả 200", { description: "unexercised path" }))).toHaveLength(1);
  });

  it("warns when relevantPaths touch the CLI or skill surface and no required exercise check exists", () => {
    for (const path of [
      "src/commands/status.ts",
      "src/cli-program.ts",
      "src/skills/harnix-plan/SKILL.md",
      "bin/harnix.js",
    ]) {
      const found = exerciseAdvisories({ ...taskWith("Hàm tính phí làm tròn"), relevantPaths: [path] });
      expect(found).toHaveLength(1);
      expect(found[0]).toContain("harnix skill harnix-exercise");
      expect(found[0]).toContain(path);
    }
  });

  it("stays silent for other paths or when a required exercise check exists, whatever criteria it covers", () => {
    const plain = taskWith("Hàm tính phí làm tròn");
    expect(exerciseAdvisories({ ...plain, relevantPaths: ["src/core/workflow/ready.ts", "docs/x.md"] })).toEqual([]);
    const covered = taskWith("Hàm tính phí làm tròn", { id: "chk-exercise-cli", criterionIds: ["ac-1"] });
    expect(exerciseAdvisories({ ...covered, relevantPaths: ["src/commands/status.ts"] })).toEqual([]);
    const optional = taskWith("Hàm tính phí làm tròn", { id: "chk-exercise-cli", required: false });
    expect(exerciseAdvisories({ ...optional, relevantPaths: ["src/commands/status.ts"] })).toHaveLength(1);
  });

  it("ignores waived and met-by-nothing criteria that are already waived", () => {
    const task = taskWith("API trả 200");
    const waived = { ...task, acceptanceCriteria: [{ ...task.acceptanceCriteria[0]!, status: "waived" as const }] };
    expect(exerciseAdvisories(waived)).toEqual([]);
  });
});

describe("exerciseAdvisories UI hint", () => {
  const TOOLS_HINT = /harnix tool with-server.*e2e-all.*harnix-exercise --reference web/su;

  it("names the packaged UI tools when an uncovered criterion is about a page or screen", () => {
    for (const text of [
      "Giao diện hiển thị tổng tiền đúng",
      "Người dùng mở trình duyệt và thấy trang",
      "The page shows the total",
    ]) {
      const [advisory] = exerciseAdvisories(taskWith(text));
      expect(advisory).toMatch(TOOLS_HINT);
    }
  });

  it("does not name them for an API or CLI criterion", () => {
    for (const text of ["GET /orders trả về HTTP 200", "Lệnh CLI in ra JSON hợp lệ"]) {
      expect(exerciseAdvisories(taskWith(text))[0]).not.toContain("e2e-all");
    }
  });

  it("stays a single advisory line that still points at the skill", () => {
    const found = exerciseAdvisories(taskWith("Giao diện hiển thị tổng tiền đúng"));
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("harnix skill harnix-exercise");
  });
});

describe("exerciseAdvisories for UI files", () => {
  const plain = taskWith("Hàm tính phí làm tròn");
  const withPaths = (relevantPaths: string[], task = plain) => exerciseAdvisories({ ...task, relevantPaths });

  it("warns once when a page or style file changes without a required exercise check", () => {
    for (const path of [
      "web/a.tsx",
      "a.jsx",
      "a.vue",
      "a.svelte",
      "a.html",
      "a.css",
      "a.scss",
      "Views/A.cshtml",
      "A.razor",
    ]) {
      const found = withPaths([path]);
      expect(found).toHaveLength(1);
      expect(found[0]).toContain(path);
      expect(found[0]).toContain("e2e-all");
    }
  });

  it("ignores test files and documentation, and accepts a required exercise check", () => {
    expect(withPaths(["test/a.tsx", "src/a.test.tsx", "Foo.Tests/a.razor", "src/a.ts"])).toEqual([]);
    expect(withPaths(["a.tsx"], taskWith("Hàm tính phí", { id: "chk-exercise-ui" }))).toEqual([]);
  });

  it("counts a page below a docs folder, since only test files are left out", () => {
    for (const path of ["docs/a.html", "apps/docs/index.tsx"]) expect(withPaths([path])).toHaveLength(1);
  });

  it("does not repeat a gap the criterion or CLI surface advisory already names", () => {
    expect(withPaths(["a.tsx"], taskWith("Giao diện hiển thị tổng tiền đúng"))).toHaveLength(1);
    expect(withPaths(["a.tsx", "src/commands/status.ts"])).toHaveLength(1);
  });
});
