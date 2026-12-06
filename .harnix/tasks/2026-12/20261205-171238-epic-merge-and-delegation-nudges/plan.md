# Implementation Plan: Nhắc gộp epic thành task Full và nhắc subagent dùng repo-map

Bước 0 (không sửa code, làm trước slice 1): chạy `harnix --version` và `harnix doctor` trong `bryo` và `retails` để biết `harnix` trên PATH có cũ hơn 2.41.6 không; ghi kết quả bằng `--add-decision`. Nếu skew, phần B vẫn làm vì preflight/hook là đường không phụ thuộc skill.

## Execution Slices

### Slice 1: Advisory epic và chuỗi task rời (ac-1, ac-2)
- [x] [chk-advisories] RED: test cho `epicMergeAdvisories` (từ 3 member chưa hủy cùng lệnh required check, hoặc mỗi member tối đa 1 tiêu chí) và cho notice chuỗi task rời ở `--init`; GREEN trong `src/core/workflow/epic-size-advisory.ts` (hoặc file mới cạnh nó), nối vào `transition-advisories.ts` (ready/ready của member epic) và `--init`; không đổi `valid`, exit code, TaskRecord; mỗi file mới dưới 300 dòng code.

### Slice 2: Preflight và hint lỗi (ac-4, ac-6)
- [x] [chk-advisories] RED rồi GREEN: `delegationHint` một dòng cố định cạnh `techniqueHint` trong `src/core/workflow/preflight.ts`, mô tả trong `schema.ts`; hint cho `--brief` trên `pause`/`repo-map`, `status --inspect`, `--refs` không phải identifier (`workflow-flag-owners.ts` hoặc nơi sinh hint); `behavior-snapshot.golden.json` chỉ chạy `HARNIX_UPDATE_GOLDEN=1` cho đúng chuỗi mới.

### Slice 3: Hook và reference delegation (ac-5, ac-9)
- [x] [chk-hook] RED rồi GREEN: matcher PreToolUse mở rộng sang công cụ subagent (`Task|Agent`) trong `src/configurators/claude.ts`, nhánh `harnix context` in `additionalContext` tĩnh nhắc preamble, không chặn, không giữ trạng thái, im lặng ngoài dự án; khối preamble ba dòng đầu `src/skills/harnix-plan/references/delegation.md` kèm test ghim; ghi chú `harnix update --global` để áp matcher mới.

### Slice 4: Phép thử một câu trong skill (ac-3)
- [x] [chk-skill-gates] Sửa `src/skills/harnix-plan/SKILL.md` (dòng Load map) và `references/epic.md`; kiểm trần token bằng `pnpm measure:tokens`, không sửa `token-budgets.json`; cập nhật dòng phiên bản skill; duyệt checklist SKILL.md của AGENTS.md.

### Slice 5: Audit OpenCode (ac-7)
- [x] [chk-audit] RED rồi GREEN: `scripts/audit/adapters/opencode.mjs` mở SQLite chỉ-đọc bằng `node:sqlite`, không API ghi, tiến trình hay mạng; chỉ số `subagentPromptHasRepoMap`, `childRepoMapShare`, `mainBulkReads`, `delegationRefLoaded`, `epicMembersPerCommand`; cập nhật `scripts/audit/catalog.mjs`, `agents.mjs`, `docs/AGENT_USAGE_AUDIT.md`; test riêng tư xác nhận đầu ra chỉ có số đếm.

### Slice 6: Đồng bộ tài liệu và phát hành (ac-8)
- [x] [chk-skill-gates] Rà README, AGENTS.md, docs/HARNIX_WORKFLOW.md, docs/HARNIX_PRD.md, docs/IMPLEMENTATION_PLAN.md, template `workflow.md` rồi `pnpm selfhost:sync`; `pnpm version:sync 2.41.7 --summary <text> --kind added`, cập nhật CHANGELOG; `pnpm format`, `pnpm lint`, `pnpm typecheck`.

### Slice 7: Xác minh
- [x] [check-suite] Toàn bộ test của dự án phải xanh (Lệnh: `pnpm run test`), rồi `harnix-review` một lần trước finish.

## Guardrails & Invariants
- Mọi thay đổi advisory chỉ thông tin: không đổi `valid`, exit code, field TaskRecord hay hợp đồng đóng băng; chỉ tăng notice stderr và một dòng preflight.
- Không nâng trần nào trong `token-budgets.json`; không regenerate golden để refactor qua test.
- Script audit không thêm API ghi file, tiến trình hay mạng; không in đường dẫn, prompt hay lệnh.
- Giữ ranh giới import theo `test/workflow/architecture.test.ts` và trần 300 dòng code của `src/core/workflow`.
- Tương thích ngược: repo cũ chưa `harnix update --global` vẫn chạy; hook mới chỉ có hiệu lực sau cập nhật.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-4, ac-6 | chk-advisories | `pnpm exec vitest run test/unit/core/workflow test/unit/commands test/unit/cli-hints.test.ts` | focused |
| ac-9 | chk-hook | `pnpm exec vitest run test/platform/claude-global.test.ts test/unit/commands` | focused |
| ac-3, ac-5, ac-8 | chk-skill-gates | `pnpm test:gates` | focused |
| ac-7 | chk-audit | `pnpm exec vitest run test/workflow/audit` | focused |
| ac-1 … ac-9 | check-suite | `pnpm run test` | full |
