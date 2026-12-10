# Implementation Plan: Đo và tăng mức dùng repo-map của agent

## Execution Slices

- [x] [check-audit-shapes] Slice 1 (RED, ac-1): trong `test/workflow/audit/` thêm test cho chỉ số mới trên transcript giả (Claude, ít nhất một nền tảng khác): đếm lời gọi tìm kiếm theo hình dạng (định danh đơn, nhiều định danh, đường dẫn, đọc cả file nguồn) và theo việc hook `harnix` có hoạt động hay không; đầu ra không chứa đường dẫn, lệnh hay prompt. Xác nhận đỏ.
- [x] [check-audit-shapes] Slice 2 (GREEN, ac-1): trong `scripts/audit/` thêm bộ phân loại hình dạng dùng chung cho các adapter (tái dùng cách tách định danh của `src/commands/pretool-hint.ts`, không import từ `src`), thêm khóa vào `scripts/audit/catalog.mjs`; mỗi tỷ lệ kèm `n`, `d`, `confidence`.
- [x] [check-gates] Slice 3 (ac-2): cập nhật `docs/AGENT_USAGE_AUDIT.md` (định nghĩa chỉ số mới, ghi chú số mới không so với số trước, cách đọc); chạy `pnpm test:gates`.
- [x] [check-suite] Slice 4: `pnpm lint`, `pnpm typecheck`, `pnpm format`, `pnpm run test`; chạy `node scripts/audit-agent-usage.mjs --since <ngày cài hook>` và ghi `repoMapShare`, `childRepoMapShare`, `n`, `confidence` trước và sau vào evidence; quyết định mở rộng hook hay không và ghi vào decision; nếu mở rộng thì replan có kiểm soát (tiêu chí và check riêng), không làm trong lần ready này; đóng epic bằng `pnpm version:sync 2.44.0 --fold-dev` và mục CHANGELOG; chạy `harnix-review` một lần trên toàn bộ diff của epic.

## Patterns to Mirror

- `scripts/audit/catalog.mjs`, `scripts/audit-agent-usage.mjs` và các adapter hiện có trong `scripts/audit/`: cách một khóa mới được khai báo và đếm.
- `test/workflow/audit/privacy.test.ts`, `catalog-drift.test.ts`: ràng buộc quyền riêng tư và danh mục.
- `src/commands/pretool-hint.ts` (`symbolOf`, `tokenize`): cách nhận diện mẫu là một định danh, chỉ để đối chiếu cách phân loại, không import.

## NOT Building

- Không thêm chữ vào khối luôn nạp, skill hay reference; không skill, cờ CLI hay config mới.
- Không đổi hook, template hay `pretool-hint.ts` trong lần ready này; không chạy `repo-map` trong hook.
- Không cài hook cho nền tảng khác Claude; không gợi ý qua `SubagentStart` khi chưa xác minh tài liệu.

## Guardrails & Invariants

- Audit chỉ in số đếm, không đường dẫn, lệnh, prompt hay tên ngoài danh mục; không thêm API ghi file, tiến trình hay mạng.
- Không regenerate `test/workflow/behavior-snapshot.golden.json`, không hạ coverage floor, không sửa test cũ để qua.
- Phụ thuộc thứ tự epic: làm sau `repo-map-tree-sitter-layer`; member này đóng epic nên chỉ ở đây dùng `--fold-dev`.
- Số đo trước và sau khi cài hook dùng cùng định nghĩa chỉ số; session trước ngày cài hook tách riêng bằng `--since`.

## Verification Matrix

| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | check-audit-shapes | `pnpm exec vitest run test/workflow/audit` | focused |
| ac-2 | check-gates | `pnpm test:gates` | focused |
| ac-1, ac-2 | check-suite | `pnpm run test` | full |
