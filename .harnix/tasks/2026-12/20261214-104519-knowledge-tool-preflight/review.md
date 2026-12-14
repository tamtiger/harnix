# Công cụ harnix tool knowledge ghi và đọc tri thức module, preflight báo mục còn mới hay đã cũ

- **ID:** 20261214-104519-knowledge-tool-preflight
- **Mode:** full
- **Status:** completed/finishing
- **Created:** 2026-12-14 10:45:19 +07:00
- **Updated:** 2026-12-14 11:15:01 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 6/6 met or waived |
| Required checks | 100% | 9/9 passed |
| Residual risks | 4 | knowledge-hash-cost: medium, knowledge-dependency-blind: low, knowledge-evidence-line-unchecked: low, knowledge-stdin-buffered: low |

## Goal

Cho agent ở bất kỳ repo nào có thể lưu báo cáo scout đã kiểm vào .harnix/cache/knowledge, liệt kê mục fresh hay stale bằng git, và thấy ngay trong harnix workflow --preflight rằng có tri thức tái dùng được, để session sau không phải khám phá lại và không dùng nhầm mục đã cũ.

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `README.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `scripts/audit/catalog.mjs`
- `scripts/exercise-knowledge.mjs`
- `src/core/knowledge`
- `src/core/tools/knowledge.ts`
- `src/core/tools/registry.ts`
- `src/core/workflow/preflight.ts`
- `src/skills/harnix-plan/references/delegation.md`
- `test/unit/core/knowledge`
- `test/unit/core/tools/knowledge.test.ts`
- `test/unit/core/workflow/preflight-knowledge.test.ts`
- `test/workflow/scout-report-reference.test.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +2 / -2 |
| `CHANGELOG.md` | modified | +12 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -0 |
| `scripts/exercise-knowledge.mjs` | added | - |
| `src/core/knowledge/entry.ts` | added | - |
| `src/core/knowledge/hash-sources.ts` | added | - |
| `src/core/knowledge/store.ts` | added | - |
| `src/core/tools/knowledge.ts` | added | - |
| `src/core/tools/registry.ts` | modified | +2 / -0 |
| `src/core/workflow/preflight.ts` | modified | +5 / -0 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/delegation.md` | modified | +22 / -0 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/unit/core/knowledge/entry.test.ts` | added | - |
| `test/unit/core/knowledge/hash-sources.test.ts` | added | - |
| `test/unit/core/knowledge/store.test.ts` | added | - |
| `test/unit/core/tools/knowledge.test.ts` | added | - |
| `test/workflow/preflight-knowledge.test.ts` | added | - |
| `test/workflow/scout-report-reference.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): harnix tool knowledge save đọc một báo cáo scout JSON từ stdin và từ chối báo cáo thiếu trường bắt buộc, có tên module không phải slug an toàn, có hơn 30 sourcePaths hoặc sourcePaths tuyệt đối hay thoát khỏi thư mục làm việc, hoặc có fact không kèm evidence dạng path:line hay có evidence nằm ngoài sourcePaths; che giá trị giống secret; ghi nguyên tử .harnix/cache/knowledge/<module>.json gồm schemaVersion, savedAt, commitSha của HEAD (khi có Git), dirty (cây có đang sửa dở không) và sourceHashes là sha256 nội dung từng file nguồn.
- [x] `ac-2` (met): harnix tool knowledge list trả mỗi mục với trạng thái fresh, stale hoặc invalid cùng lý do (changed-files, missing-path, invalid-entry), tính bằng cách so sourceHashes đã lưu với sha256 nội dung hiện tại của sourcePaths, nên đúng cả khi cây đang sửa dở và khi không có Git; chỉ đọc, không dùng shell, không ghi file, và một mục hỏng không làm lệnh lỗi.
- [x] `ac-3` (met): harnix workflow --preflight có thêm trường knowledge gồm danh sách module fresh, danh sách module stale hoặc invalid (mỗi danh sách tối đa 10 tên, chỉ tính 20 mục đầu theo tên) và một dòng hint, chỉ khi kho có mục; không chạy tiến trình Git nào; kho rỗng hoặc lỗi đọc thì không có trường nào và preflight vẫn thành công.
- [x] `ac-4` (met): Reference delegation của harnix-plan có mẫu scout report với sourcePaths, hướng dẫn dùng harnix tool knowledge save, list và remove thay cho ghi file tay, và quy tắc stale theo băm nội dung; test ghim cập nhật và trần token không đổi.
- [x] `ac-5` (met): Bề mặt công khai đồng bộ: tool nằm trong registry và scripts/audit/catalog.mjs, README, AGENTS.md, docs/HARNIX_PRD.md mô tả tool và trường preflight mới, và các test hợp đồng (catalog-drift, cli-contract, docs, golden) xanh.
- [x] `ac-6` (met): harnix tool knowledge remove <module> xoá đúng một mục .harnix/cache/knowledge/<module>.json, từ chối tên không phải slug an toàn, báo not-found kèm hint liệt kê các module có thật, và không bao giờ xoá file nào ngoài thư mục tri thức.

## Required checks

- [x] `check-lint` (full): Lint của dự án phải xanh — pass (2026-12-14 11:12:12 +07:00)
- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-14 11:14:46 +07:00)
- [x] `chk-knowledge-core` (focused): Lõi lưu và tính trạng thái stale của kho tri thức — pass (2026-12-14 11:10:48 +07:00)
- [x] `chk-knowledge-tool` (focused): Tool knowledge save và list qua đăng ký tool — pass (2026-12-14 11:10:51 +07:00)
- [x] `chk-knowledge-preflight` (focused): Trường knowledge của preflight — pass (2026-12-14 11:11:01 +07:00)
- [x] `chk-delegation-reference` (focused): Test ghim reference delegation — pass (2026-12-14 11:01:59 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh: catalog, CLI, docs, golden, ngân sách token — pass (2026-12-14 11:11:16 +07:00)
- [x] `chk-exercise-knowledge` (focused): Exercise chạy thật bản build trong repo tạm: save, list, đổi file thì stale, preflight có knowledge — pass (2026-12-14 11:11:36 +07:00)
- [x] `check-typecheck` (full): Kiểm kiểu TypeScript chỉ-đọc — pass (2026-12-14 11:11:44 +07:00)

## Decisions

- **knowledge-tool-and-preflight** — Làm cả ghi (harnix tool knowledge save) và đọc (list cùng trường knowledge của preflight), không thêm lệnh public mới.
  - _Why:_ Người dùng yêu cầu 2026-12-14 sau khi chỉ ra cache không có người ghi và đọc thì vô nghĩa; harnix tool và preflight là bề mặt sẵn có.
- **trace-door** — Cửa hai chiều: tool và trường optional, bỏ đi bằng một revert; vẫn Full vì chạm bề mặt public và preflight.
  - _Why:_ Pass một-chiều của pre-ready-risk.
- **knowledge-hash-not-git** — Stale tính bằng sha256 nội dung file nguồn (sourceHashes), không bằng git diff theo commit; commitSha và dirty chỉ để tham khảo.
  - _Why:_ git diff theo commit sai khi cây sửa dở (fresh nhầm sau revert, stale oan sau commit) và cần Git; băm chạy không cần Git và làm preflight bỏ hẳn tiến trình Git.

## Residual risks

- **knowledge-hash-cost** (medium) — Premortem: preflight chậm vì đọc và băm nhiều file nguồn. Tripwire: exercise đo preflight với 20 mục trên 300 ms. Mitigation: tối đa 20 mục và 30 file mỗi mục, đọc song song có giới hạn. Stop condition: trên 1 giây thì chỉ tính ở nextStage plan và replan.
- **knowledge-dependency-blind** (low) — Premortem: file phụ thuộc đổi mà file đã đọc không đổi nên mục vẫn báo fresh và agent tin sai. Tripwire: một fact trong mục lệch với nguồn lúc mở lại evidence. Mitigation: quy tắc summary là bản đồ, evidence luôn được mở lại trước khi quyết định; scout nên liệt kê cả file phụ thuộc trong sourcePaths. Stop condition: gặp trường hợp này lặp lại thì thêm theo dõi phụ thuộc ở task sau.
- **knowledge-evidence-line-unchecked** (low) — Review: evidence src/a.ts:99999 vẫn được nhận vì chỉ kiểm dạng path:line và file nằm trong sourcePaths, không kiểm số dòng với nội dung file. Tripwire: mở lại evidence thấy dòng không tồn tại. Mitigation: quy tắc summary là bản đồ, evidence luôn được mở lại trước khi quyết định. Stop condition: gặp lặp lại thì save kiểm số dòng không vượt số dòng file.
- **knowledge-stdin-buffered** (low) — Review: harnix tool đệm toàn bộ stdin trước khi tool cắt hoặc từ chối (src/commands/tool.ts), chung cho mọi tool, nằm ngoài task này. Tripwire: một stdin nhiều GB làm tool hết bộ nhớ. Mitigation: knowledge save từ chối báo cáo trên 1 MiB sau khi đọc. Stop condition: nếu cần chặn sớm thì sửa readProcessStdin ở task riêng.

## Evidence

- skipped (2026-12-14 10:50:45 +07:00): Task contract revised at persisted replan: Replan theo review cấu trúc: stale bằng băm nội dung thay vì git diff theo commit (đúng khi cây đang sửa dở, chạy không cần Git), thêm remove, schemaVersion, savedAt và mục invalid.
- skipped (2026-12-14 10:50:45 +07:00): Task contract revised at persisted replan: Replan theo review cấu trúc: stale bằng băm nội dung thay vì git diff theo commit (đúng khi cây đang sửa dở, chạy không cần Git), thêm remove, schemaVersion, savedAt và mục invalid.
- skipped (2026-12-14 10:50:45 +07:00): Task contract revised at persisted replan: Replan theo review cấu trúc: stale bằng băm nội dung thay vì git diff theo commit (đúng khi cây đang sửa dở, chạy không cần Git), thêm remove, schemaVersion, savedAt và mục invalid.
- skipped (2026-12-14 10:50:46 +07:00): Task contract revised at persisted replan: Replan theo review cấu trúc: stale bằng băm nội dung thay vì git diff theo commit (đúng khi cây đang sửa dở, chạy không cần Git), thêm remove, schemaVersion, savedAt và mục invalid.
- skipped (2026-12-14 10:51:21 +07:00): Task contract revised at persisted replan: Replan theo review cấu trúc: stale bằng băm nội dung, thêm remove, schemaVersion, savedAt và mục invalid.
- skipped (2026-12-14 10:51:23 +07:00): Task contract revised at persisted replan: Replan theo review cấu trúc: stale bằng băm nội dung, thêm remove, schemaVersion, savedAt và mục invalid.
- skipped (2026-12-14 10:51:23 +07:00): Task contract revised at persisted replan: Replan theo review cấu trúc: stale bằng băm nội dung, thêm remove, schemaVersion, savedAt và mục invalid.
- skipped (2026-12-14 10:51:23 +07:00): Task contract revised at persisted replan: Replan theo review cấu trúc: stale bằng băm nội dung, thêm remove, schemaVersion, savedAt và mục invalid.
- skipped (2026-12-14 10:51:34 +07:00): Task contract revised at persisted replan: Replan theo review cấu trúc: stale bằng băm nội dung, thêm remove, schemaVersion, savedAt và mục invalid.
- skipped (2026-12-14 10:51:34 +07:00): Task contract revised at persisted replan: Replan theo review cấu trúc: stale bằng băm nội dung, thêm remove, schemaVersion, savedAt và mục invalid.
- skipped (2026-12-14 10:51:34 +07:00): Task contract revised at persisted replan: Replan theo review cấu trúc: stale bằng băm nội dung, thêm remove, schemaVersion, savedAt và mục invalid.
- skipped (2026-12-14 10:58:27 +07:00): Task contract revised at persisted replan: Test của trường knowledge là kịch bản nhiều module nên đặt ở test/workflow theo cấu trúc test của dự án, không thể mirror một file src.
- `chk-knowledge-core` — pass (2026-12-14 11:10:48 +07:00): pnpm exec vitest run test/unit/core/knowledge — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-knowledge-tool` — pass (2026-12-14 11:10:51 +07:00): pnpm exec vitest run test/unit/core/tools/knowledge.test.ts test/unit/core/tools/registry.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-knowledge-preflight` — pass (2026-12-14 11:11:01 +07:00): pnpm exec vitest run test/unit/core/workflow/preflight.test.ts test/workflow/preflight-knowledge.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-delegation-reference` — pass (2026-12-14 11:01:59 +07:00): pnpm exec vitest run test/workflow/scout-report-reference.test.ts — exit 0
- `chk-gates` — pass (2026-12-14 11:11:16 +07:00): pnpm test:gates — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-exercise-knowledge` — pass (2026-12-14 11:11:36 +07:00): node scripts/exercise-knowledge.mjs — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-14 11:12:12 +07:00): pnpm lint — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-14 11:14:46 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-typecheck` — pass (2026-12-14 11:11:44 +07:00): pnpm typecheck — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
