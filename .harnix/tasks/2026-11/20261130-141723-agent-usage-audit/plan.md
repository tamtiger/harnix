# Implementation Plan: Audit đo cách agent dùng Harnix (v2.41.1)

Tài liệu thiết kế, dữ liệu khảo sát và bảng quy tắc nằm ở `design.md` cùng thư mục.

## Execution Slices

- [x] [chk-audit-adapters] Slice 1 (ac-1): RED `test/workflow/audit/adapters.test.ts` với fixture của 4 định dạng (lệnh, sửa file, kết quả công cụ, thứ tự, dòng hỏng thành `unparsedLines`); GREEN tách `scripts/audit/adapters/{claude,antigravity,kiro,codex}.mjs` và `scripts/audit/session.mjs` (tìm file, trần số file và dung lượng); đổi tên script thành `scripts/audit-agent-usage.mjs`, giữ `scripts/audit-skill-usage.mjs` như một dòng chuyển tiếp; di chuyển test cũ vào `test/workflow/audit/`; đầu ra có `schemaVersion`, `sampleSize`, `confidence`. Chứng minh: mỗi agent đọc đúng sự kiện và đầu ra đúng hợp đồng.
- [x] [chk-audit-catalog] Slice 2 (ac-2): RED `catalog-drift.test.ts` (thiếu mục thì lỗi, có tên lạ thì lỗi); GREEN `scripts/audit/catalog.mjs` (tính năng, dấu vết, mức Đ/R/M/K; nguồn: `WORKFLOW_ACTIONS` trong `src/core/workflow/actions.ts`, thư mục `src/skills/*` và reference, lệnh công khai). Chứng minh: thêm cờ, skill hoặc reference mà quên danh mục làm test lỗi.
- [x] [chk-audit-metrics] Slice 3 (ac-3): RED `metrics.test.ts` cho nhóm tuân thủ: lọc phiên theo repo có `.harnix/config.yaml` (đọc cwd; Antigravity không có khóa cwd nên đi ngược lên từ đường dẫn file đã sửa; không in ra), preflight trước lần sửa đầu, phiên có task, review, loại lỗi từ danh sách đóng, lệnh/skill/cờ lỗi thời (so với catalog), `--brief` và `--inspect`; GREEN `scripts/audit/metrics/{compliance,cli-errors,stale}.mjs`.
- [x] [chk-audit-metrics] Slice 4 (ac-4): mở rộng `metrics.test.ts` cho nhóm điều hướng: `repo-map` so với grep kiểu symbol, đọc lại cùng file (đếm theo băm đường dẫn, không in), nạp reference MUST đúng điều kiện kích hoạt (bảng khớp `must-load-triggers.test.ts`), nạp trước hoặc sau lần sửa đầu, token từ độ dài kết quả, theo dõi advisory (heuristic N lượt sau, ghi `confidence: low`); GREEN `scripts/audit/metrics/{navigation,skills,tokens,advisory}.mjs`.
- [x] [chk-audit-report] Slice 5 (ac-5): RED `report.test.ts`: `--since`, `--repo-only`, `--compare <file>` (đọc một kết quả cũ, đầu ra có delta, không ghi file), `--format markdown`, mọi tỷ lệ kèm mẫu số; GREEN `scripts/audit/report.mjs` và nối vào `scripts/audit-agent-usage.mjs`.
- [x] [chk-audit-privacy] Slice 6 (ac-6): RED `privacy.test.ts`: dựng home giả có đường dẫn, secret giả, thông điệp lỗi lạ trong lệnh và kết quả; khẳng định chuỗi đầu ra không chứa chúng, lỗi lạ thành `other`, không có đường dẫn tuyệt đối; GREEN chỉnh các chỉ số cho tới khi xanh.
- [x] [chk-audit-gates] Slice 7 (ac-7): viết `docs/AGENT_USAGE_AUDIT.md` (cách chạy, chỉ số, giới hạn, bảng quy tắc từ `design.md`, kết quả lần chạy đầu bằng số đếm), cập nhật AGENTS.md, README.md, `test/README.md`; `pnpm version:sync 2.41.1 --summary <text> --kind added` và CHANGELOG; chạy `pnpm test:gates`, `pnpm lint`, `pnpm typecheck`.
- [x] [chk-exercise-audit-run] Slice 8 (ac-3, ac-6): chạy thật `node scripts/audit-agent-usage.mjs --repo-only --limit 5` trên máy này, thoát 0, đầu ra đúng một dòng JSON không chứa đường dẫn; ghi `mode: full` vào summary evidence.
- [x] [check-suite] Slice 9: toàn bộ test của dự án xanh (`pnpm run test`) và chạy `node scripts/audit-agent-usage.mjs --limit 40` trên máy thật để xác nhận đầu ra không chứa đường dẫn.

## Guardrails & Invariants
- Không đụng `src/`; `test/workflow/architecture.test.ts` và các gate hiện có vẫn xanh.
- Tên cũ `scripts/audit-skill-usage.mjs` vẫn chạy được (chuyển tiếp) trong bản này.
- Đầu ra vẫn là một dòng JSON; khóa hiện có của khối agent giữ nguyên, chỉ thêm khóa mới.
- Không nâng trần token, không chạm file cấu hình toàn cục thật.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6, ac-7 | check-suite | `pnpm run test` | full |
| ac-1 | chk-audit-adapters | `pnpm vitest run test/workflow/audit/adapters.test.ts` | focused |
| ac-2 | chk-audit-catalog | `pnpm vitest run test/workflow/audit/catalog-drift.test.ts` | focused |
| ac-3, ac-4 | chk-audit-metrics | `pnpm vitest run test/workflow/audit/metrics.test.ts` | focused |
| ac-5 | chk-audit-report | `pnpm vitest run test/workflow/audit/report.test.ts` | focused |
| ac-6 | chk-audit-privacy | `pnpm vitest run test/workflow/audit/privacy.test.ts` | focused |
| ac-3, ac-6 | chk-exercise-audit-run | `node scripts/audit-agent-usage.mjs --repo-only --limit 5` | focused |
| ac-7 | chk-audit-gates | `pnpm test:gates` | focused |
