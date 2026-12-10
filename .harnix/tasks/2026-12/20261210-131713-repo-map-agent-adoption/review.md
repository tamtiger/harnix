# Đo và tăng mức dùng repo-map của agent

- **ID:** 20261210-131713-repo-map-agent-adoption
- **Mode:** full
- **Epic:** 20261210-100417-repo-map-symbol-extraction
- **Status:** completed/finishing
- **Created:** 2026-12-10 13:17:13 +07:00
- **Updated:** 2026-12-10 14:28:27 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 2/2 met or waived |
| Required checks | 100% | 3/3 passed |
| Residual risks | 1 | risk-sample-small: medium |

## Goal

Tăng tỷ lệ agent dùng repo-map thay cho tìm kiếm thủ công mà không thêm chữ vào khối luôn nạp, skill, config hay cờ CLI: đo hình dạng lời gọi tìm kiếm, ghi số trước và sau khi cài hook, và chỉ mở rộng hook PreToolUse khi số đo chỉ ra khoảng trống.

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -0 |
| `CHANGELOG.md` | modified | +11 / -0 |
| `NOTICE` | modified | +7 / -0 |
| `README.md` | modified | +29 / -29 |
| `docs/AGENT_USAGE_AUDIT.md` | modified | +15 / -0 |
| `docs/HARNESS_RESEARCH.md` | modified | +1 / -0 |
| `docs/HARNIX_PRD.md` | modified | +2 / -0 |
| `docs/IMPLEMENTATION_PLAN.md` | modified | +1 / -1 |
| `docs/UPSTREAM_MAPPING.md` | modified | +1 / -0 |
| `package.json` | modified | +3 / -1 |
| `pnpm-lock.yaml` | modified | +21 / -0 |
| `scripts/audit/adapters/claude.mjs` | modified | +16 / -2 |
| `scripts/audit/catalog.mjs` | modified | +8 / -1 |
| `scripts/audit/common.mjs` | modified | +6 / -0 |
| `scripts/audit/metrics.mjs` | modified | +2 / -1 |
| `scripts/audit/metrics/navigation.mjs` | modified | +29 / -5 |
| `scripts/audit/rates.mjs` | modified | +4 / -0 |
| `scripts/audit/search-shape.mjs` | added | - |
| `scripts/pack-check.mjs` | modified | +8 / -1 |
| `scripts/smoke-tarball.mjs` | modified | +28 / -1 |
| `src/commands/repo-map-internal.ts` | modified | +3 / -1 |
| `src/core/repo-map/outline-brace.ts` | added | - |
| `src/core/repo-map/outline-helpers.ts` | modified | +2 / -0 |
| `src/core/repo-map/outline.ts` | modified | +6 / -145 |
| `src/core/repo-map/tree-sitter/grammar-loader.ts` | added | - |
| `src/core/repo-map/tree-sitter/language-tables.ts` | added | - |
| `src/core/repo-map/tree-sitter/parser-registry.ts` | added | - |
| `src/core/repo-map/tree-sitter/tree-symbols.ts` | added | - |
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
| `test/integration/scenarios/repo-map-tree-sitter.test.ts` | added | - |
| `test/unit/core/repo-map/outline-brace.test.ts` | added | - |
| `test/unit/core/repo-map/tree-sitter/grammar-loader.test.ts` | added | - |
| `test/unit/core/repo-map/tree-sitter/language-tables.test.ts` | added | - |
| `test/unit/core/repo-map/tree-sitter/parser-registry.test.ts` | added | - |
| `test/unit/core/repo-map/tree-sitter/tree-symbols.test.ts` | added | - |
| `test/workflow/architecture.test.ts` | modified | +13 / -0 |
| `test/workflow/audit/search-shapes.test.ts` | added | - |

_(1 more files not shown)_

## Acceptance criteria

- [x] `ac-1` (met): Script audit-agent-usage.mjs đếm lời gọi tìm kiếm theo hình dạng (định danh đơn, nhiều định danh, đường dẫn, đọc cả file nguồn) cho mỗi nền tảng, chỉ in số đếm (không đường dẫn, lệnh hay prompt), và scripts/audit/catalog.mjs liệt kê các khóa mới.
- [x] `ac-2` (met): pnpm test:gates vẫn qua sau khi thêm chỉ số audit và cập nhật tài liệu liên quan (docs/AGENT_USAGE_AUDIT.md).

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-10 14:27:24 +07:00)
- [x] `check-audit-shapes` (focused): check-audit-shapes — pass (2026-12-10 14:28:11 +07:00)
- [x] `check-gates` (focused): check-gates — pass (2026-12-10 14:28:24 +07:00)

## Decisions

- **dec-hook-first** — Bước đầu là cài hook Harnix vào ~/.claude (setup --claude, người dùng đồng ý 2026-12-10) và đo lại, không viết code trước.
  - _Why:_ Hook PreToolUse chưa được cài trên máy này nên chưa thể kết luận hook hiện tại không đủ; setup --claude --dry-run báo tạo mới hai hook. repoMapShare Claude 5,1% (n=452, tin cậy cao); session con dùng repo-map 2/98 dù 7/14 prompt có nhắc.
- **dec-no-text** — Không thêm chữ vào khối luôn nạp, skill hay reference để tăng mức dùng repo-map.
  - _Why:_ Nhắc bằng chữ trong prompt subagent không đổi hành vi (2/98); khối luôn nạp và harnix-plan đang sát trần token (1.698/1.700).
- **trace-door** — Two-way door: bước đo chỉ thêm số đếm vào script thủ công; bước mở rộng hook chỉ thêm gợi ý tĩnh và gỡ được.
  - _Why:_ Quy ước trace-door của epic.
- **dec-no-hook-expansion** — Không mở rộng pretoolHintFor trong epic này: chỉ 19,8% tìm kiếm là định danh (51/257, độ tin cậy cao), 76% là văn bản tự do mà repo-map không tìm theo; PreToolUse chưa chạy trong session nào (hook cài giữa session), nên khoảng trống là hook chưa hoạt động.
  - _Why:_ Số đo audit --since 2026-12-10, 6 session Harnix; cần 10 session mới sau khi cài để kết luận về tác dụng của hook.

## Residual risks

- **risk-sample-small** (medium) — Tripwire: số đo trước và sau khi cài hook dựa trên ít hơn 10 session Harnix hoặc có độ tin cậy low. Mitigation: ghi n và confidence vào evidence, không kết luận. Stop condition: chưa đủ mẫu thì ghi residual risk và không mở rộng hook.

## Evidence

- `check-audit-shapes` — pass (2026-12-10 14:28:11 +07:00): pnpm exec vitest run test/workflow/audit — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-gates` — pass (2026-12-10 14:28:24 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-10 14:27:24 +07:00): pnpm test — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
