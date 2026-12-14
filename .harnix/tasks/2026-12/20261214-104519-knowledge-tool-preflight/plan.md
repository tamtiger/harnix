# Implementation Plan: Công cụ harnix tool knowledge ghi và đọc tri thức module, preflight báo mục còn mới hay đã cũ

## Execution Slices

- [x] [chk-knowledge-core] Slice 1 (RED rồi GREEN, ac-1, ac-2, ac-6): `test/unit/core/knowledge/*.test.ts` rồi `src/core/knowledge/` (kiểm hợp lệ báo cáo, slug, sourcePaths an toàn, evidence nằm trong sourcePaths, ghi nguyên tử kèm schemaVersion, savedAt, commitSha, dirty, sourceHashes; `listKnowledge` so băm sha256 hiện tại; trạng thái fresh, stale với changed-files hoặc missing-path, invalid với invalid-entry; `removeKnowledge`). Git chỉ được hỏi để lấy commitSha và dirty lúc lưu, qua runner truyền vào.
- [x] [chk-knowledge-tool] Slice 2 (RED rồi GREEN, ac-1, ac-2, ac-6): `test/unit/core/tools/knowledge.test.ts` rồi `src/core/tools/knowledge.ts` (`save` đọc stdin, `list`, `remove <module>`), đăng ký trong `registry.ts`; `registry.test.ts` cập nhật.
- [x] [chk-knowledge-preflight] Slice 3 (RED rồi GREEN, ac-3): `test/workflow/preflight-knowledge.test.ts` rồi trường `knowledge` trong `src/core/workflow/preflight.ts` (tách hàm vào tệp riêng nếu vượt 300 dòng; không chạy Git), `brief.ts` nếu cần, mô tả trong `--schema`.
- [x] [chk-delegation-reference] Slice 4 (ac-4): sửa `delegation.md` (mẫu có `sourcePaths`; dùng `harnix tool knowledge save|list|remove`; stale theo băm nội dung thay cho `git diff`) và `test/workflow/scout-report-reference.test.ts`.
- [x] [chk-gates] Slice 5 (ac-5): đồng bộ `scripts/audit/catalog.mjs`, README, AGENTS.md, `docs/HARNIX_PRD.md`, `docs/HARNIX_WORKFLOW.md`, `scripts/smoke-tarball.mjs` nếu liệt kê tool; chạy `pnpm test:gates` rồi sửa chữ, không nâng trần.
- [x] [chk-exercise-knowledge] Slice 6 (ac-1, ac-2, ac-3, ac-6): `scripts/exercise-knowledge.mjs` (thư mục tạm + `harnix init`, có và không có Git; save, list fresh, sửa file nguồn thì stale, revert thì lại fresh, xoá file thì missing-path, file JSON hỏng thì invalid, remove, preflight có `knowledge` và repo trống thì không có trường; đo thời gian preflight với 20 mục); chạy trên bản build.
- [x] [check-suite] Slice 7: `pnpm version:sync 2.46.2 --summary <text> --kind added`, `pnpm selfhost:sync` nếu cần, `pnpm format`, lint, typecheck và toàn bộ suite xanh.

## Patterns to Mirror
- `src/core/tools/run-summary.ts`: dựng `ToolDefinition`, `ToolUsageError` kèm hint, `atomicWriteFile`, kiểm `.harnix/config.yaml`.
- `src/core/tools/precommit.ts`: gọi Git qua `context.runProcess`.
- `src/core/repo-map/extract.ts` (`sha256(content)`): băm nội dung; dùng lại hoặc nhân đôi cùng cách chuẩn hoá nếu phù hợp.
- `src/core/workflow/preflight.ts` (`recordedBaselineHint`): trường hint best-effort, lỗi thì bỏ.
- `test/support/tool-run.ts`: `useToolWorkspace`; `scripts/exercise-tool.mjs`: hình dạng script exercise.

## NOT Building
- Lệnh public mới ngoài `harnix tool`, hook mới (nhắc tĩnh trong hook context để task sau nếu số đo cho thấy cần), tự sinh tri thức bằng model, tự xoá hoặc tự làm mới mục stale, theo dõi phụ thuộc bắc cầu, tìm kiếm ngữ nghĩa, vector DB, nội dung mục trong hook context, mã đo audit mới.

## Guardrails & Invariants
- Preflight không bao giờ thất bại vì kho tri thức và không chạy tiến trình nào; kho rỗng thì đầu ra giữ nguyên từng byte (golden không đổi).
- `list` chỉ đọc; `save` và `remove` chỉ chạm `.harnix/cache/knowledge/`; không shell; không mạng.
- Trần token trong `token-budgets.json` không đổi, `referenceExemptions` rỗng, mỗi tệp trong `src/core/workflow` tối đa 300 dòng.
- Không dùng nhãn plan, số slice hay mã finding trong comment, tên test hay commit; không viết `\` trong chuỗi script vá, dùng Edit hoặc Write.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-6 | chk-knowledge-core | `pnpm exec vitest run test/unit/core/knowledge` | focused |
| ac-1, ac-2, ac-5, ac-6 | chk-knowledge-tool | `pnpm exec vitest run test/unit/core/tools/knowledge.test.ts test/unit/core/tools/registry.test.ts` | focused |
| ac-3 | chk-knowledge-preflight | `pnpm exec vitest run test/unit/core/workflow/preflight.test.ts test/workflow/preflight-knowledge.test.ts` | focused |
| ac-4 | chk-delegation-reference | `pnpm exec vitest run test/workflow/scout-report-reference.test.ts` | focused |
| ac-1 đến ac-5 | chk-gates | `pnpm test:gates` | focused |
| ac-1, ac-2, ac-3, ac-6 | chk-exercise-knowledge | `node scripts/exercise-knowledge.mjs` | focused |
| ac-1 đến ac-6 | check-lint, check-typecheck, check-suite | `pnpm run lint`, `pnpm run typecheck`, `pnpm run test` | full |
