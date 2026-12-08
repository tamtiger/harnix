# Implementation Plan: Advisory chuyển trạng thái: cỡ diff, lý do bỏ qua và từ mơ hồ

## Execution Slices

Thứ tự: RED (viết test hỏng) rồi GREEN, mỗi slice chạy test hẹp trước.

- [x] [chk-advisories-unit] Slice 1 lý do bỏ qua (ac-2): module mới `src/core/workflow/git-skip-reason.ts` (`gitSkipReason(error)` trả `git-timeout`, `git-failed` hoặc `no-git`; `gitSkippedAdvisory(what, reason)` trả dòng cho hai lý do đầu và rỗng cho `no-git`); `secret-scan-changes.ts` thêm `readChangedPaths` trả tập đường dẫn hoặc lý do, `changedPaths` giữ nguyên hợp đồng bằng cách bọc nó; `earlyEditAdvisories` và `staleDraftAdvisories` trong `git-advisories.ts` nêu lý do thay vì im lặng khi Git có mặt nhưng lỗi hoặc quá hạn.
- [x] [chk-advisories-unit] Slice 2 cỡ diff (ac-1): module mới `src/core/workflow/diff-size-advisory.ts` (`diffSizeAdvisories(root, git)`: `git diff --numstat --ignore-all-space HEAD` cộng file chưa theo dõi từ `ls-files --others --exclude-standard`, bỏ `.harnix/`, đếm dòng file chưa theo dõi bằng đọc file có trần kích thước và bỏ file nhị phân; ngưỡng 400 dòng đổi, 8 file, 200 dòng một file; dòng numstat sai khuôn bị bỏ qua); nối vào đích `verifying/finishing` của `transition-advisories.ts`.
- [x] [chk-advisories-unit] Slice 3 từ mơ hồ (ac-3): module mới `src/core/workflow/vague-criteria-advisory.ts` (`vagueCriteriaAdvisories(task)`: danh sách từ ngắn tiếng Việt và tiếng Anh, tiêu chí có lệnh trong dấu backtick, con số hoặc đường dẫn thì bỏ qua); nối vào đích `ready/ready`.
- [x] [chk-gates] Slice 4 tài liệu và hợp đồng (ac-7): AGENTS.md, `docs/HARNIX_PRD.md`, `docs/HARNIX_WORKFLOW.md` ghi ba advisory và từ vựng lý do bỏ qua; golden không đổi; bump `pnpm version:sync 2.43.0-dev.2 --kind added`; CHANGELOG.
- [x] [check-suite] Slice 5 chạy toàn bộ `pnpm run test`, `pnpm lint`, `pnpm typecheck`.

## Guardrails & Invariants
- Advisory chỉ là thông tin: nằm trong `advisories` của `--dry-run` và in `notice:` trên stderr khi chuyển thật; không đổi `valid`, exit code hay TaskRecord.
- `changedPaths` giữ nguyên hợp đồng cho secret-scan và finish-advice (trả `undefined` khi Git không trả lời).
- Không có Git, không có kho, hay dự án nằm dưới gốc kho: im lặng như cũ (`no-git`).
- Không chạm file người dùng ngoài phạm vi; không commit; không chạy `prettier --write` trên cả `src`.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-7 | check-suite | `pnpm run test` | full |
| ac-1, ac-2, ac-3 | chk-advisories-unit | `pnpm vitest run test/unit/core/workflow/diff-size-advisory.test.ts test/unit/core/workflow/vague-criteria-advisory.test.ts test/unit/core/workflow/git-skip-reason.test.ts test/unit/core/workflow/transition-advisories.test.ts test/unit/core/workflow/git-advisories.test.ts test/unit/core/workflow/secret-scan-changes.test.ts` | focused |
| ac-7 | chk-gates | `pnpm test:gates` | focused |
