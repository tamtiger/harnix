# Hook context nhắc dòng tĩnh khi kho tri thức có mục

- **ID:** 20261214-112932-knowledge-hook-tip
- **Mode:** lite
- **Status:** completed/finishing
- **Created:** 2026-12-14 11:29:32 +07:00
- **Updated:** 2026-12-14 11:41:49 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 3/3 met or waived |
| Required checks | 100% | 6/6 passed |
| Residual risks | 2 | knowledge-hook-noise: low, knowledge-hook-junction-test: low |

## Goal

Session không qua preflight (câu hỏi chỉ đọc) vẫn được nhắc rằng kho tri thức .harnix/cache/knowledge có mục tái dùng, bằng một dòng tĩnh của hook, không băm, không chạy tiến trình.

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `scripts/exercise-knowledge.mjs`
- `src/commands/internal-context.ts`
- `src/core/context/effective-context.ts`
- `src/core/knowledge/presence.ts`
- `test/unit/core/knowledge/presence.test.ts`
- `test/workflow/internal-context-knowledge.test.ts`

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/exercise-knowledge.mjs` | modified | +30 / -0 |
| `src/commands/internal-context.ts` | modified | +10 / -6 |
| `src/core/context/effective-context.ts` | modified | +4 / -0 |
| `src/core/knowledge/entry.ts` | modified | +3 / -0 |
| `src/core/knowledge/presence.ts` | added | - |
| `src/core/knowledge/store.ts` | modified | +1 / -1 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/unit/core/knowledge/presence.test.ts` | added | - |
| `test/workflow/internal-context-knowledge.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): Khi .harnix/cache/knowledge có ít nhất một file mục .json, hook context in thêm đúng một dòng tĩnh nhắc harnix tool knowledge list, cả khi có và không có task active, ngoài khung untrusted và trong trần ký tự.
- [x] `ac-2` (met): Khi kho không có mục, thư mục thiếu hoặc không đọc được thì đầu ra hook giữ nguyên như trước; hook không ghi, không băm, không chạy tiến trình, không in tên hay nội dung mục.
- [x] `ac-3` (met): Tài liệu và hợp đồng đồng bộ (AGENTS.md, PRD, WORKFLOW) và gates xanh.

## Required checks

- [x] `check-lint` (full): Lint của dự án phải xanh — pass (2026-12-14 11:39:13 +07:00)
- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-14 11:41:41 +07:00)
- [x] `chk-knowledge-hook-tip` (focused): Hook nhắc kho tri thức — pass (2026-12-14 11:38:24 +07:00)
- [x] `chk-exercise-knowledge-hook` (focused): Exercise chạy thật hook với và không có mục — pass (2026-12-14 11:32:44 +07:00)
- [x] `chk-gates-hook` (focused): Gates hợp đồng — pass (2026-12-14 11:38:39 +07:00)
- [x] `check-typecheck` (full): Typecheck toàn dự án — pass (2026-12-14 11:38:46 +07:00)

## Decisions

- **knowledge-hook-presence-only** — Hook chỉ kiểm có ít nhất một file mục .json trong .harnix/cache/knowledge bằng readdir, in một dòng tĩnh; không băm, không in tên hay số lượng.
  - _Why:_ Hook phải nhanh, không ghi, không chạy tiến trình và không đưa chữ của repo ra ngoài khung untrusted; so băm nằm ở preflight và knowledge list.

## Residual risks

- **knowledge-hook-noise** (low) — Dòng nhắc in ở mỗi lời nhắc của session có kho tri thức (hook đã loại trùng trong cùng session bằng cache). Tripwire: người dùng thấy dòng lặp gây nhiễu. Mitigation: dedup theo session sẵn có và dòng ngắn. Stop condition: nếu vẫn nhiễu thì chỉ in ở lời nhắc đầu của session.
- **knowledge-hook-junction-test** (low) — Review: test liên kết ra ngoài dự án trong presence.test.ts bỏ qua phần khẳng định khi máy không tạo được liên kết. Tripwire: máy không cho symlink làm test pass rỗng. Mitigation: Windows tạo junction không cần quyền, và store.test.ts đã kiểm cùng chính sách liên kết. Stop condition: nếu CI không tạo được liên kết thì chuyển sang kiểm bằng mock.

## Evidence

- skipped (2026-12-14 11:32:17 +07:00): Task contract revised at persisted replan: Input dùng dấu + sai cú pháp nên không khớp file nào; danh sách glob phân cách bằng dấu phẩy.
- `chk-knowledge-hook-tip` — pass (2026-12-14 11:38:24 +07:00): pnpm exec vitest run test/unit/core/knowledge/presence.test.ts test/workflow/internal-context-knowledge.test.ts test/unit/core/context/effective-context.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `chk-exercise-knowledge-hook` — pass (2026-12-14 11:32:44 +07:00): node scripts/exercise-knowledge.mjs — exit 0
- `chk-gates-hook` — pass (2026-12-14 11:38:39 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-14 11:39:13 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-14 11:41:41 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-typecheck` — pass (2026-12-14 11:38:46 +07:00): pnpm typecheck — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
