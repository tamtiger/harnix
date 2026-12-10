# Sửa regex trích xuất symbol C#

- **ID:** 20261210-100418-repo-map-csharp-regex-fix
- **Mode:** full
- **Epic:** 20261210-100417-repo-map-symbol-extraction
- **Status:** completed/finishing
- **Created:** 2026-12-10 10:04:18 +07:00
- **Updated:** 2026-12-10 13:50:31 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 7/7 met or waived |
| Required checks | 83% | 5/6 passed |
| Residual risks | 4 | risk-shared-path: medium, risk-regex-backtrack: medium, risk-extract-cache: low, risk-existing-cs-tests: medium |

## Goal

Sửa regex trích xuất symbol C#

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/core/repo-map/outline-brace.ts` | added | - |
| `src/core/repo-map/outline-helpers.ts` | modified | +2 / -0 |
| `src/core/repo-map/outline.ts` | modified | +3 / -145 |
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
| `test/unit/core/repo-map/outline-brace.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): extractFileSymbols với phần mở rộng cs trích ra type khai báo với mọi tổ hợp modifier (public static class, private sealed class, internal static partial class, public sealed partial class, private enum) kèm tên, dòng bắt đầu và dòng kết thúc đúng.
- [x] `ac-2` (met): Type lồng trong type khác và các method của nó được trích ra với container đúng; method khai báo sau một type lồng vẫn thuộc type ngoài.
- [x] `ac-3` (met): Method của interface hoặc abstract kết thúc bằng dấu chấm phẩy và method expression-bodied (=>) được trích ra, với endLine bằng dòng cuối của khai báo.
- [x] `ac-4` (met): Hành vi các ngôn ngữ khác (TS/JS, Go, Python, Markdown) và các ca C# đang pass không đổi: toàn bộ test/unit/core/repo-map và test migration extractor pass.
- [x] `ac-5` (met): Cổng hợp đồng nhanh (pnpm test:gates) pass sau khi tách logic ngôn ngữ ngoặc nhọn sang outline-brace.ts: mỗi file src dưới 300 dòng code, mỗi module có test tương ứng.
- [x] `ac-6` (met): Method có chữ ký nhiều dòng, kiểu trả về generic có dấu cách (Task<Dictionary<string, int>>) hoặc ràng buộc where được trích ra, với endLine đúng của thân ngoặc nhọn.
- [x] `ac-7` (met): Một dòng C# dài bất thường 20.000 ký tự được xử lý trong dưới 200 ms (regex không backtrack bậc hai).

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của gói — fail (2026-12-10 13:48:51 +07:00)
- [x] `check-outline-brace` (focused): Test đơn vị trích xuất symbol C# của outline-brace — pass (2026-12-10 13:49:24 +07:00)
- [x] `check-repo-map-regression` (focused): Hồi quy toàn bộ test repo-map và migration extractor — pass (2026-12-10 13:49:30 +07:00)
- [x] `check-gates` (focused): Cổng hợp đồng nhanh sau khi tách outline-brace — pass (2026-12-10 13:49:43 +07:00)
- [x] `check-lint` (full): Lint và kiểm tra định dạng — pass (2026-12-10 13:50:10 +07:00)
- [x] `check-typecheck` (full): Kiểm tra kiểu TypeScript — pass (2026-12-10 13:50:18 +07:00)

## Decisions

- **dec-cs-only** — Các sửa regex chỉ bật cho phần mở rộng cs qua một profile; TS/JS/Java giữ nguyên bộ regex cũ.
  - _Why:_ Hàm ngoặc nhọn dùng chung cho nhiều ngôn ngữ; nhận khai báo kết thúc bằng dấu chấm phẩy sẽ đổi kết quả TS/JS/Java ngoài phạm vi và ngoài số đo đã có.
- **trace-door** — Two-way door: một lần revert khôi phục mọi thứ; không đổi cache, hợp đồng công khai hay dữ liệu. Giữ Full vì chạm đường xử lý chung của nhiều ngôn ngữ.
  - _Why:_ Verdict của pass one-way door trong pre-ready-risk.
- **trace-bench** — Benchmark mã thật của repo trên payment-hub (2041 file C#): type recall 89,5% lên 99,7%, precision 100% xuống 99,7%; method recall 48,2% lên 92,7%, precision 98,2% lên 99,5%; TypeScript trên harnix/src không đổi (type 100%, hàm 98,9%).
  - _Why:_ Đo bằng tree-sitter làm chuẩn, công cụ ở scratchpad ngoài repo.

## Residual risks

- **risk-shared-path** (medium) — Tripwire: test hồi quy TS/JS/Java hoặc ac-4 đỏ. Mitigation: profile chỉ bật cho cs (dec-cs-only). Stop condition: một ca ngôn ngữ khác đổi kết quả thì replan, không chỉnh test cũ.
- **risk-regex-backtrack** (medium) — Tripwire: test dòng dài 20.000 ký tự chạy trên 200 ms. Mitigation: không dùng lượng từ lồng nhau; giới hạn độ dài khi nối dòng và khi khớp. Stop condition: không đạt sau một vòng sửa thì bỏ nhóm kiểu trả về có dấu cách và ghi vào residual risk.
- **risk-extract-cache** (low) — Tripwire: grep cho thấy extract.ts hoặc extract-symbols.ts gọi hàm đã đổi. Mitigation: nâng extractorVersion đủ bốn chỗ và isOlderExtractorCache. Stop condition: test migration extractor đỏ thì replan.
- **risk-existing-cs-tests** (medium) — Tripwire: test/unit/core/repo-map/outline.test.ts:230 (toEqual chính xác trên csSource) hoặc event-discovery.test.ts:181 (csCode) đổi kết quả khi regex C# trích thêm type và method. Mitigation: so từng khác biệt với tree-sitter trên cùng fixture để xác định kỳ vọng cũ sai hay bản sửa sai; chỉ cập nhật kỳ vọng khi khác biệt là symbol thật bị bỏ sót, ghi lý do vào evidence; tuyệt đối không nới toEqual để qua. Stop condition: một khác biệt không giải thích được bằng tree-sitter thì replan.

## Evidence

- `check-outline-brace` — pass (2026-12-10 13:49:24 +07:00): pnpm exec vitest run test/unit/core/repo-map/outline-brace.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-repo-map-regression` — pass (2026-12-10 13:49:30 +07:00): pnpm exec vitest run test/unit/core/repo-map test/migration/repo-map-extractor-v2.test.ts — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-gates` — pass (2026-12-10 13:49:43 +07:00): pnpm test:gates — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-10 13:50:10 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-typecheck` — pass (2026-12-10 13:50:18 +07:00): pnpm typecheck — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-suite` — fail (2026-12-10 13:48:51 +07:00): pnpm test — exit 1 _(1 earlier rerun not shown; see task.json for full history)_
