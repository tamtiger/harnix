# Implementation Plan: Ba dòng kỷ luật cho skill plan, debug và security-lens

## Execution Slices

### Slice 1: Ba dòng skill
- [x] [chk-gates] (ac-1) Đọc từng file trước khi sửa. Thêm một dòng Review Focus vào `src/skills/harnix-plan/references/ready-review.md` (hiện 976/1200 token); một dòng N/A (diff không chạm) vào `src/skills/harnix-security-lens/SKILL.md` (803/1200); một dòng triage nhiều lỗi vào `src/skills/harnix-debug/SKILL.md` (1224/2000). Chạy `pnpm measure:tokens` để xác nhận còn dưới trần.

### Slice 2: Phát hành pre-release
- [x] [chk-gates] (ac-2) `pnpm version:sync 2.47.0-dev.3 --summary <text> --kind added`, CHANGELOG, README.md và docs/HARNIX_PRD.md rà lại, `pnpm selfhost:sync` chỉ khi template `workflow.md` đổi (dự kiến không).

## Patterns to Mirror
- Giọng văn một dòng, mệnh lệnh, của các mục hiện có trong từng file; không thêm tiêu đề mới.

## NOT Building
- Không đổi `harnix-implement` (dòng RED đúng lý do đã có), không thêm reference mới, không nâng trần token.

## Guardrails & Invariants
- Tương thích ngược 100%; test `skill-reference-audit`, `instruction-budget`, `skill-routing` giữ xanh.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2 | chk-gates | `pnpm run test:gates` | focused |
| ac-1, ac-2 | check-suite | `pnpm run test` | full |
