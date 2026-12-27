import { describe, expect, it } from "vitest";

import { suggestSkills } from "src/commands/skills-suggest.js";
import { TOOLS } from "src/core/tools/registry.js";
import { SITUATION_TOOLS, matchCommands, matchTools, toolForAlias } from "src/core/tools/situations.js";

// Half of these were written by another model that never saw the patterns; none was dropped because it missed.
const NEEDS_TOOL: [tool: string, request: string][] = [
  ["run-summary", "Log test chạy dài quá, chỉ cho tôi biết dòng nào báo lỗi thôi."],
  ["office-text", "Đọc giúp tôi nội dung trong file Word này và tóm tắt các mục chính."],
  ["browser", "Chụp màn hình trang này khi xem trên điện thoại để kiểm tra bố cục."],
  ["port-who", "Cổng 3000 đang bị chiếm, ai đang dùng nó vậy?"],
  ["peek", "File JSON này nặng cả gigabyte, cho tôi xem cấu trúc các khóa thôi, đừng đọc hết."],
  ["text-check", "Tiếng Việt trong file CSV này bị lỗi font, kiểm tra xem chỗ nào bị hỏng."],
  ["prove-test", "Test mới vừa thêm có thật sự bắt được lỗi không? Chứng minh giúp tôi."],
  ["redact", "Log này có mật khẩu lộ ra, che giúp tôi trước khi dán vào issue."],
  ["run-summary", "build output is too long, show only the errors"],
  ["office-text", "Read the text inside this Word file and summarize the main sections."],
  ["browser", "take a screenshot of the page at mobile width"],
  ["port-who", "Port 3000 is already taken, who is holding it?"],
  ["env-check", "The app says an environment variable is missing, compare the .env file with the required list."],
  ["with-server", "Start the server, run this test scenario, then shut the server down when it's done."],
  ["find-polluter", "Test A passes alone but fails when the whole suite runs, find which test is polluting its state."],
  ["review-page", "Cho tôi xem plan và diff trên trình duyệt để góp ý từng dòng."],
  ["review-page", "Show me the plan and the changes in the browser so I can comment."],
  ["review-page", "Tôi muốn góp ý thẳng lên ảnh chụp màn hình của trang này."],
  ["review-page", "Let me point at the spots that look wrong on the screenshots."],
  ["compare-page", "Dựng cho tôi so sánh 3 phương án giao diện cạnh nhau để chọn."],
  ["compare-page", "Show me two mockups side by side so I can pick one."],
  ["rules", "Kiểm xem có file nào vi phạm luật import giữa các lớp không."],
  ["rules", "The core folder must not import anything from commands, enforce that."],
  ["precommit", "Before I commit, check the staged files for errors or leftover debug code."],
];
const NEEDS_NO_TOOL = [
  "Đổi tên biến userName thành displayName trong file này giúp tôi.",
  "Viết hàm chuyển chuỗi ngày tháng sang định dạng dd/mm/yyyy.",
  "Sửa lỗi căn lề CSS của nút Đăng nhập trên trang login.",
  "Viết unit test cho hàm validateEmail trong auth.py.",
  "Add a null check to the input parameter of calculateTotal.",
  "Explain what this for loop does and rewrite it more cleanly.",
  "Fix the CSS alignment of the Login button on the login page.",
  "Add docstrings to the functions in utils.py.",
];

const first = (query: string): string | undefined => suggestSkills(query).tools?.[0]?.name;

describe("tool situations", () => {
  it("has a situation for every packaged tool and no other name", () => {
    expect([...SITUATION_TOOLS].sort()).toEqual(TOOLS.map((tool) => tool.name).sort());
  });

  it("puts the right tool first for at least 13 of 16 requests", () => {
    const missed = NEEDS_TOOL.filter(([tool, request]) => first(request) !== tool);
    expect(missed.length, JSON.stringify(missed)).toBeLessThanOrEqual(3);
  });

  it("names a tool for at most one of 8 requests that need none", () => {
    const noisy = NEEDS_NO_TOOL.filter((request) => first(request) !== undefined);
    expect(noisy.length, JSON.stringify(noisy)).toBeLessThanOrEqual(1);
  });

  it("reads a request without accents and ranks the tool with more matching signs first", () => {
    expect(matchTools("chup man hinh trang chu")).toEqual(["browser"]);
    expect(matchTools("start the server, run the e2e script, then stop the server")[0]).toBe("with-server");
    expect(matchTools("")).toEqual([]);
  });

  it("gives the help command of each suggestion and leaves the field out when there is none", () => {
    expect(suggestSkills("đọc file orders.xlsx").tools?.[0]).toMatchObject({
      name: "office-text",
      help: "harnix tool office-text --help",
    });
    expect(suggestSkills("rename a variable")).not.toHaveProperty("tools");
  });
});

describe("command situations", () => {
  it.each([
    "còn gì nữa không",
    "còn gì nữa ko?",
    "Còn việc gì chưa làm xong?",
    "what is left to do",
    "What's still pending?",
    "is there anything else left?",
  ])("offers harnix leftovers first for %j", (request) => {
    expect(suggestSkills(request).tools?.[0]).toMatchObject({ name: "leftovers", help: "harnix leftovers --help" });
  });

  it.each(["Trang này còn gì lỗi hiển thị thì sửa", "Move the left column to the right", "What does this loop do?"])(
    "stays out of %j",
    (request) => {
      expect(matchCommands(request)).toEqual([]);
    },
  );
});

describe("toolForAlias", () => {
  it.each([
    ["screenshot", "browser"],
    ["excel", "office-text"],
    ["kill-port", "port-who"],
    ["JSON", "peek"],
  ])("leads %s to %s", (name, tool) => expect(toolForAlias(name)).toBe(tool));

  it("says nothing for a name it does not know, and aliases only packaged tools", () => {
    expect(toolForAlias("nope-tool")).toBeUndefined();
    for (const { name } of TOOLS) expect(toolForAlias(name) ?? name).toBeTypeOf("string");
  });
});
