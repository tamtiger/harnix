/** `setCheck` becomes `--set-check`: the flag of the action that was running. */
const flagOf = (action: string): string => `--${action.replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`)}`;

const REASON_ACTIONS = new Set(["setCheck", "addCriterion", "setCriterion", "replaceCheck", "batch"]);

const HINT_MARKER = "\nGợi ý:";

/** One rule: a message that matches `when` gets `hint`, a single line that names a command to run or the valid values. */
interface HintRule {
  readonly when: RegExp;
  readonly hint: string;
}

const SET_INPUT = 'harnix workflow --set-check <id> --input "src/**" --input "test/**" --reason "<lý do>" --brief';

/**
 * The one table of runnable corrections for workflow errors. The core keeps its messages unchanged; this layer adds the
 * `Gợi ý:` line that `splitHint` turns into the `hint` field. Order matters only when two patterns could match.
 */
const HINT_RULES: readonly HintRule[] = [
  {
    when: /Task status\/checkpoint combination is invalid/u,
    hint: "Gợi ý: Kiểm tra bảng legalCheckpoints hoặc hướng dẫn trạng thái trong .harnix/workflow.md.",
  },
  {
    when: /Checklist trong plan\.md chưa hoàn tất/u,
    hint: "Gợi ý: Đánh dấu [x] cho 100% các mục checklist trong plan.md trước khi chuyển sang verifying.",
  },
  {
    when: /Invalid or unsupported task record/u,
    hint: "Gợi ý: Kiểm tra task.json tuân thủ TaskRecord schema v3 (chạy harnix workflow --schema).",
  },
  {
    when: /workflow --criterion requires --met/u,
    hint: "Gợi ý: đánh dấu tiêu chí đã đạt bằng một lệnh: harnix workflow --criterion <ids> --met --brief (id cách nhau bằng dấu phẩy, dấu + hoặc khoảng trắng).",
  },
  {
    when: /workflow --evidence combines only with --criterion/u,
    hint: 'Gợi ý: ghi bằng chứng và đánh dấu tiêu chí trong cùng một lệnh: harnix workflow --evidence --check <id> --result pass --summary "<tóm tắt>" --exit-code 0 --criterion <ids> --met --brief; chỉ cần chạy và ghi một check thì dùng harnix workflow --run-check <id> --brief.',
  },
  {
    when: /workflow --evidence with flags requires --check, --result and --summary/u,
    hint: 'Gợi ý: harnix workflow --evidence --check <id> --result pass --summary "<tóm tắt>" --exit-code 0 [--criterion <ids> --met] --brief; chạy và ghi một check bằng harnix workflow --run-check <id> --brief.',
  },
  {
    when: /contractRevision is allowed only when obligations change/u,
    hint: 'Gợi ý: không gửi contractRevision khi không đổi nghĩa vụ; đổi tiêu chí, check hay input bằng cờ kèm lý do, ví dụ: harnix workflow --set-criterion <id> --text "<nội dung>" --reason "<lý do 10-1000 ký tự>" --brief.',
  },
  {
    when: /must persist replan before contractRevision/u,
    hint: 'Gợi ý: không cần tự gửi contractRevision: dùng cờ có lý do (--set-check, --set-criterion, --add-criterion hoặc --replace-check <cũ> <mới> --reason "<lý do>") rồi harnix workflow --transition ready/ready.',
  },
  {
    when: /contractRevision must retain /u,
    hint: 'Gợi ý: không sửa check đã có kết quả; thay bằng check mới: harnix workflow --replace-check <id-cũ> <id-mới> --reason "<lý do>" kèm --command hoặc --input khác.',
  },
  {
    when: /Workflow ready requires at least one acceptance criterion/u,
    hint: 'Gợi ý: thêm tiêu chí và check phủ nó: harnix workflow --add-criterion <id> --text "<tiêu chí>" --check <check-id> --reason "<lý do>" --brief (xem check hiện có bằng harnix status --checks).',
  },
  {
    when: /requires a (?:passing )?required check whose inputs cover both source and test/u,
    hint: `Gợi ý: đặt input phủ cả mã nguồn và test: ${SET_INPUT} (hoặc input "**").`,
  },
  {
    when: /the suite check command must be the project test command/u,
    hint: 'Gợi ý: lấy lệnh test của dự án bằng harnix verify-plan rồi: harnix workflow --set-check <id> --command "<lệnh test>" --reason "<lý do>" --brief.',
  },
  {
    when: /workflow --init requires a non-empty --title/u,
    hint: 'Gợi ý: harnix workflow --init --title "<tiêu đề>" [--slug <english-kebab-case>] [--mode lite|full] --brief (tiêu đề có dấu cần --slug).',
  },
  {
    when: /the title is not plain ASCII/u,
    hint: 'Gợi ý: harnix workflow --init --title "<tiêu đề có dấu>" --slug <english-kebab-case> --brief.',
  },
  {
    when: /--prd-file and --plan-file require --mode full/u,
    hint: "Gợi ý: thêm --mode full khi khởi tạo, hoặc bỏ --prd-file/--plan-file; viết prd.md và plan.md của task Full bằng harnix workflow --scaffold-docs [--prd-file <p>] [--plan-file <p>].",
  },
  {
    when: /--epic \S+ conflicts with epic/u,
    hint: "Gợi ý: bỏ --epic để --follow-up kế thừa epic của task cha, hoặc bỏ --follow-up nếu muốn gắn epic khác.",
  },
  {
    when: /Workflow cancellation requires bounded JSON/u,
    hint: 'Gợi ý: harnix workflow --cancel --reason "<lý do>" --authorized-by user (cờ, không cần JSON); hoặc gửi {"reason":"<lý do>","authorizedBy":"user"} qua stdin.',
  },
  {
    when: /--with-check requires "/u,
    hint: 'Gợi ý: ví dụ: --with-check "id=chk-1;command=pnpm test;criteria=ac-1;input=src/**" (lặp cờ cho mỗi check; criteria và input nối bằng dấu +).',
  },
];

/** Characters that bash or PowerShell still expand inside double quotes. */
const SHELL_ACTIVE = /[$`"!\\]/u;

/** A rejected path carries its normalized form in the message; without one there is only the accepted form to state. */
function unsafePathHint(message: string): string | undefined {
  if (!message.includes("Task path is unsafe")) return undefined;
  const normalized = /\(normalized: "((?:[^"\\]|\\.)*)"\)/u.exec(message)?.[1];
  const flag = message.includes("relevantSpecs") ? "--relevant-spec" : "--relevant-path";
  return normalized === undefined || SHELL_ACTIVE.test(normalized)
    ? 'Gợi ý: đường dẫn phải tương đối với gốc dự án, dùng dấu /, không có ./, / ở cuối hay ..; ví dụ --relevant-path "src/**".'
    : `Gợi ý: truyền đường dẫn dạng chuẩn: ${flag} "${normalized}" (trong envelope của --batch cũng vậy).`;
}

/** The hint of the first rule that matches, or undefined; a message that already carries a hint keeps only its own. */
export function ruleHint(message: string): string | undefined {
  if (message.includes(HINT_MARKER)) return undefined;
  return HINT_RULES.find((rule) => rule.when.test(message))?.hint ?? unsafePathHint(message);
}

/**
 * The hint for two actions in one call, after the unchanged "requires exactly one of" message: name the way out, and
 * that a breaker reset is the user's decision.
 */
export function conflictHint(selected: readonly string[]): string {
  const reset = selected.includes("resetBreaker")
    ? ' --reset-breaker chỉ chạy khi người dùng nói rõ là reset ("làm tiếp" không phải là cho phép): harnix workflow --reset-breaker <check-id> --reason "<lý do>" --brief, rồi mới --run-check.'
    : "";
  return `Gợi ý: chạy từng action trong một lệnh riêng (đang có: ${selected.map(flagOf).join(", ")}).${reset}`;
}

/**
 * A runnable correction for a missing or mis-sized `--reason`, built from the flag that was actually running; undefined
 * when the error is not about `--reason` or the running action takes none.
 */
export function reasonHint(message: string, actions: readonly string[]): string | undefined {
  if (!/--reason/u.test(message) || !/characters/u.test(message)) return undefined;
  const action = actions.find((candidate) => REASON_ACTIONS.has(candidate));
  if (action === undefined) return undefined;
  const flag = flagOf(action);
  const body = action === "batch" ? `${flag} (với "reason" trong envelope)` : `${flag} ... --reason "<10-1000 ký tự>"`;
  return `Gợi ý: thêm lý do vào đúng lệnh đang chạy, ví dụ: harnix workflow ${body}, như --reason "Bổ sung check vì chưa phủ ac-2".`;
}
