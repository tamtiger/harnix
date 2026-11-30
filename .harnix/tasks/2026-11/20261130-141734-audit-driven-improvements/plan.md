# Implementation Plan: Cải tiến Harnix từ số liệu audit agent

Bối cảnh và các giả thuyết đã bác nằm ở `prd.md`; nguồn số liệu là `docs/AGENT_USAGE_AUDIT.md` của task audit.

## Execution Slices

- [x] [chk-improve-focused] Slice 1 (ac-2): RED trong `test/unit/commands/workflow-handler-utils.test.ts` (`splitList("ac-1+ac-2, ac-3")` ra 3 id, `splitGlobList` giữ nguyên dấu `+` trong glob) và trong `test/integration/commands/workflow-flags.test.ts` (một task planning: `--set-check <id> --criteria ac-1+ac-2` ra cùng TaskRecord với `ac-1,ac-2`); GREEN đổi `/[\s,]+/u` thành `/[\s,+]+/u` ở `splitList` (`src/commands/workflow-handler-utils.ts`). Chứng minh: lỗi 'contains invalid criterion ID format' biến mất với dấu `+` và các test hiện có vẫn xanh.
- [x] [chk-exercise-id-list] Slice 1b (ac-2): kiểm chạy thật bằng `scripts/exercise-id-list-separators.mjs` (mẫu: `scripts/exercise-technique-hint.mjs`): trong một dự án tạm với `dist/cli.js` đã build, tạo task Full có hai tiêu chí và một check, chạy `--set-check <id> --criteria ac-1+ac-2` rồi `--criteria ac-1,ac-2` và khẳng định cả hai thoát 0 với cùng danh sách `criterionIds`; evidence ghi `mode: full`.
- [x] [chk-improve-focused] Slice 2 (ac-3): RED trong `test/workflow/cli-contract.test.ts`: mô tả `--criteria`, `--criterion`, `--evidence-ids`, `--check` trong help nêu phẩy, cộng hoặc khoảng trắng, và template `workflow.md` nêu cùng quy ước; GREEN sửa các chuỗi mô tả ở `src/commands/workflow-command.ts`, dòng cookbook ở `src/templates/harnix/workflow.md`, `docs/HARNIX_WORKFLOW.md` và mô tả `--schema` (`src/core/workflow/schema.ts`), rồi `pnpm selfhost:sync`. Nếu `behavior-snapshot.golden.json` đổi chỉ vì chuỗi mô tả, chạy `HARNIX_UPDATE_GOLDEN=1` đúng cho thay đổi đó và đọc diff.
- [x] [chk-improve-gates] Slice 3 (ac-1): thêm mục 'Cải tiến chốt từ lần chạy đầu' vào `docs/AGENT_USAGE_AUDIT.md`: cải tiến được chọn (dấu `+`), ba đề xuất bị bác kèm số liệu (stale 0/21 session Kiro từ 2026-10-01, `--tick --brief` đã chạy, repo-map Kiro 2/448 không có đòn bẩy), cách đo lại (`--since`, chỉ quyết định từ chỉ số confidence cao hoặc trung bình), và loại cần duyệt của từng mục; sửa ba ví dụ ở mục 'Từ số liệu đến cải tiến' cho khớp.
- [x] [chk-improve-gates] Slice 4 (ac-4): đồng bộ AGENTS.md (đoạn Agent usage audit nêu rằng số liệu lỗi thời phải tách theo `--since`), README.md, `docs/HARNIX_PRD.md`, `pnpm version:sync 2.41.2 --summary <text> --kind changed`, CHANGELOG; chạy `pnpm format`, `pnpm lint`, `pnpm typecheck`, `pnpm test:gates`.
- [x] [check-suite] Slice 5: toàn bộ test của dự án xanh (`pnpm run test`).

## Guardrails & Invariants
- `+` chỉ thêm vào danh sách id; `splitGlobList` và mọi đầu vào cũ (phẩy, khoảng trắng) giữ nguyên nghĩa.
- Không đổi tên cờ, enum, trường hay mã thoát; không nâng trần token; không thêm finding doctor.
- Khối luôn nạp (`activation.ts`) không đổi.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-2 | chk-exercise-id-list | `node scripts/exercise-id-list-separators.mjs` | focused |
| ac-1, ac-2, ac-3, ac-4 | check-suite | `pnpm run test` | full |
| ac-2, ac-3 | chk-improve-focused | `pnpm vitest run test/unit/commands/workflow-handler-utils.test.ts test/integration/commands/workflow-flags.test.ts test/workflow/cli-contract.test.ts` | focused |
| ac-1, ac-4 | chk-improve-gates | `pnpm test:gates` | focused |
