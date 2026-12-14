# Implementation Plan: Pipeline hiểu mã nguồn phân tầng: scout rẻ ghi tri thức có bằng chứng, model mạnh suy luận

## Execution Slices

- [x] [chk-scout-reference] Slice 1 (RED): viết `test/workflow/scout-report-reference.test.ts` ghim các cụm từ của ac-1..ac-4 trong `references.delegation` của `harnix-plan` và kiểm tra nó đỏ.
- [x] [chk-scout-reference] Slice 2 (GREEN): thêm các mục "Scout report", "Knowledge cache", "Summary is a map" và "Trying it" vào `src/skills/harnix-plan/references/delegation.md`, giữ reference dưới 1200 token; test xanh.
- [x] [chk-gates] Slice 3: chạy `pnpm test:gates` (ngân sách token, `skill-reference-audit`, instruction budget); sửa chữ nếu đỏ, không nâng trần.
- [x] [check-suite] Slice 4: `pnpm version:sync <patch> --summary <text> --kind changed`, cập nhật CHANGELOG, `pnpm format`, rồi toàn bộ suite xanh.

## Patterns to Mirror
- `test/workflow/reasoning-references.test.ts`: kiểm tra cụm từ bắt buộc của một reference và quy tắc "lời riêng".
- `src/skills/harnix-plan/references/delegation.md`: giữ giọng và cấu trúc mục hiện có.

## NOT Building
- Lệnh public mới, thay đổi `repo-map`, mã đo audit mới, vector DB, daemon, mạng, bộ nhớ toàn cục.
- Dòng trỏ mới trong `harnix-plan/SKILL.md`; công cụ tự ghi hay tự kiểm tra cache (agent áp dụng quy ước bằng `git` và `repo-map`).

## Guardrails & Invariants
- Trần token trong `token-budgets.json` không đổi; `referenceExemptions` vẫn rỗng.
- `delegation` vẫn có đúng một dòng trỏ trong `harnix-plan/SKILL.md`.
- Không dùng nhãn plan, số slice hay mã finding trong comment, tên test hay commit.
- Tương thích ngược 100%: không đổi lệnh, schema hay hợp đồng đóng băng.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4 | chk-scout-reference | `pnpm exec vitest run test/workflow/scout-report-reference.test.ts` | focused |
| ac-1, ac-2, ac-3, ac-4 | chk-gates | `pnpm test:gates` | focused |
| ac-1, ac-2, ac-3, ac-4 | check-suite | `pnpm run test` | full |
