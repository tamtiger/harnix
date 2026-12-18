# Implementation Plan: run-summary lặp lại và quy tắc bằng chứng flaky

## Execution Slices

### Slice 1: `--repeat` cho run-summary
- [x] [chk-repeat] (ac-1) Test trước trong `test/unit/core/tools/run-summary.test.ts`: `--repeat 3` trả `runs: 3`, `failures`, `exitCodes` (độ dài 3); không có cờ thì không có khóa `runs`; `--repeat 0` và `--repeat 11` bị từ chối kèm hint. Sau đó sửa `src/core/tools/run-summary.ts` (vòng lặp tuần tự quanh `runProcess`; `problemLines`, `tail`, `logPath` lấy từ lần chạy cuối; `ok` đúng khi mọi lần thoát 0).

### Slice 2: Quy tắc flaky trong skill
- [x] [chk-gates] (ac-2) Thêm một mục vào `src/skills/harnix-flaky-test/SKILL.md` phần Stabilization (nêu `harnix tool run-summary --repeat`): không gọi baseline hay flaky khi thiếu output của chính test trên commit nền; nghi ngờ flaky thì chạy N lần, báo `N/M đỏ`. Giữ dưới trần 1200 token (hiện 701).

### Slice 3: Tài liệu và phát hành
- [x] [chk-gates] (ac-3) README.md (dòng `run-summary`), docs/HARNIX_PRD.md (nhóm tiến trình), `pnpm version:sync 2.47.0-dev.1 --summary <text> --kind added`, CHANGELOG; rà `scripts/audit/catalog.mjs` nếu danh mục cờ tool cần thêm.

## Patterns to Mirror
- `src/core/tools/run-summary.ts` hàm `positive` cho kiểm tra số nguyên và hint lỗi; test cùng file mẫu `test/unit/core/tools/run-summary.test.ts`.

## NOT Building
- Không phát hiện flaky tự động, không quarantine, không chạy song song, không lưu lịch sử.

## Guardrails & Invariants
- Duy trì tương thích ngược 100%: không có `--repeat` thì đầu ra giống hệt.
- Tuân thủ AGENTS.md (không `node:child_process` trong `src/core/tools`) và `.harnix/spec/guides/`.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | chk-repeat | `pnpm exec vitest run test/unit/core/tools/run-summary.test.ts` | focused |
| ac-1, ac-2, ac-3 | chk-gates | `pnpm run test:gates` | focused |
| ac-1, ac-2, ac-3 | check-suite | `pnpm run test` | full |
