# Learning: tín hiệu chất lượng và gợi ý từ lịch sử git

- **ID:** 20261208-141754-learning-quality-signals
- **Mode:** full
- **Epic:** 20261208-141750-agentkit-ideas-adoption
- **Status:** completed/finishing
- **Created:** 2026-12-08 14:17:54 +07:00
- **Updated:** 2026-12-08 15:36:36 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 9/9 met or waived |
| Required checks | 100% | 4/4 passed |
| Residual risks | 5 | r-contradiction-heuristic: medium, r-derivable-filter: medium, r-journal-compat: medium, r-noise: medium, r-cost-and-cap: medium |

## Goal

Nâng chất lượng learning: trùng lặp, mâu thuẫn, nội dung suy ra được; gợi ý luật và skill từ lịch sử git

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `docs/HARNIX_PRD.md`
- `docs/HARNIX_WORKFLOW.md`
- `src/cli-workflow-commands.ts`
- `src/commands/learning.ts`
- `src/core/doctor`
- `src/core/journal`
- `test/integration/commands/learning.test.ts`
- `test/unit/core/doctor`
- `test/unit/core/journal`
- `test/workflow`

## Relevant specs

- `docs/HARNIX_WORKFLOW.md`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +1 / -1 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/HARNIX_WORKFLOW.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `src/cli-workflow-commands.ts` | modified | +2 / -4 |
| `src/commands/learning.ts` | modified | +31 / -6 |
| `src/core/doctor/finding-codes-project.ts` | modified | +1 / -0 |
| `src/core/doctor/learned-rule-contradicted-finding.ts` | added | - |
| `src/core/doctor/project.ts` | modified | +2 / -0 |
| `src/core/journal/learned-overlap.ts` | added | - |
| `src/core/journal/learned-skill-suggestions.ts` | added | - |
| `src/core/journal/learned-spec.ts` | modified | +20 / -1 |
| `src/core/journal/learning-capture.ts` | modified | +64 / -4 |
| `src/core/journal/learning-notes.ts` | modified | +8 / -2 |
| `src/core/journal/learning-pending.ts` | modified | +8 / -0 |
| `src/core/journal/learning-quality.ts` | modified | +32 / -0 |
| `src/core/journal/learning-similarity.ts` | modified | +29 / -0 |
| `src/core/journal/learning.ts` | modified | +13 / -1 |
| `src/core/journal/rule-suggestions-source.ts` | added | - |
| `src/core/journal/rule-suggestions.ts` | added | - |
| `src/core/journal/tool-suggestions-source.ts` | modified | +5 / -1 |
| `src/core/journal/tool-suggestions.ts` | modified | +2 / -0 |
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
| `test/integration/commands/learning.test.ts` | modified | +46 / -0 |
| `test/unit/core/doctor/learned-rule-contradicted-finding.test.ts` | added | - |
| `test/unit/core/journal/learned-overlap.test.ts` | added | - |
| `test/unit/core/journal/learned-skill-suggestions.test.ts` | added | - |
| `test/unit/core/journal/learning-quality.test.ts` | modified | +21 / -0 |
| `test/unit/core/journal/learning-similarity.test.ts` | modified | +74 / -2 |
| `test/unit/core/journal/rule-suggestions-source.test.ts` | added | - |
| `test/unit/core/journal/rule-suggestions.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): `harnix learning --promote <id>` (chưa có `--apply`) trả thêm trường `overlaps`: các khối đã promote trong `learned.md` có từ trùng từ 60% trở lên với ghi chú, kèm gợi ý chọn một trong Save, Improve, Absorb vào luật có sẵn hoặc Drop; `--apply` và định dạng khối giữ nguyên.
- [x] `ac-2` (met): Capture bỏ ghi chú chỉ nêu vị trí hoặc liệt kê đường dẫn hay lệnh mà không có quy tắc (nội dung suy ra được từ mã hoặc repo-map); hàm lọc thuần có test cả tiếng Việt lẫn tiếng Anh và test chặn dương tính giả cho ghi chú quy tắc thật.
- [x] `ac-3` (met): Mục learning có thêm trường tùy chọn `corroborations` (số task khác nhau), `contradictions` (số lần gặp ghi chú trái nghĩa theo quy tắc phủ định hiện có) và `lastObservedAt`; bản ghi cũ đọc như cũ; không có đường nào tự xoá hay tự promote.
- [x] `ac-4` (met): `harnix doctor` báo finding mức info `learned-rule-contradicted` khi một luật đã promote có ghi chú trái nghĩa xuất hiện sau đó, nêu id luật; mã có trong `DOCTOR_FINDING_CODES` kèm fixture; im lặng khi không có mâu thuẫn.
- [x] `ac-5` (met): `harnix learning --suggest-rules` chỉ đọc: quét tối đa 300 commit và 90 ngày bằng bộ chạy git được tiêm, tìm chuỗi revert hoặc fixup và vùng sửa lỗi dày; chỉ đề xuất luật có ít nhất 3 sự cố độc lập (chuỗi cùng ngày tính một), tối đa 5 bản nháp, mỗi bản là một câu mệnh lệnh không chứa SHA hay ngày, kèm số bằng chứng, và bỏ luật đã có trong `learned.md` hoặc guide.
- [x] `ac-6` (met): Đầu ra `--suggest-rules` có thêm nhóm `coupling`: cặp file đổi cùng nhau trong ít nhất 3 commit nhưng thường nằm ở hai commit tách rời, dưới dạng bản nháp 'khi sửa X, kiểm tra Y' với đường dẫn tương đối, tối đa 5 cặp.
- [x] `ac-7` (met): `harnix learning --suggest-tools` thêm gợi ý skill dự án khi có ít nhất 3 luật đã promote cùng phạm vi đường dẫn hoặc cùng bộ từ khóa, kèm danh sách `evolvedFrom` các id; chỉ in bản nháp, không ghi file.
- [x] `ac-8` (met): Không có Git hoặc Git lỗi thì `--suggest-rules` trả danh sách rỗng kèm lý do thuộc từ vựng đóng; mỗi lần quét dưới 5 giây trên lịch sử lớn theo test hiệu năng; đầu ra luôn là một dòng JSON không chứa đường dẫn tuyệt đối; cờ không dùng chung với action khác như `--suggest-tools`; hợp lệ với test hợp đồng CLI và bảng action.
- [x] `ac-9` (met): AGENTS.md, PRD, workflow và docs/AGENT_USAGE_AUDIT.md (nếu liên quan) mô tả các thay đổi learning trên; module mới giữ trần 300 dòng; `pnpm test:gates` xanh.

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-08 15:36:29 +07:00)
- [x] `chk-learning-unit` (focused): Test vòng đời learning: promote, capture, bộ đếm, finding doctor — pass (2026-12-08 15:33:52 +07:00)
- [x] `chk-suggest-unit` (focused): Test khai thác lịch sử git, co-change, gợi ý skill và hợp đồng CLI — pass (2026-12-08 15:34:05 +07:00)
- [x] `chk-gates` (focused): Các test hợp đồng nhanh: tài liệu, kiến trúc, trần dòng, mã doctor — pass (2026-12-08 15:34:18 +07:00)

## Decisions

- **d-info-level** — Finding `learned-rule-contradicted` ra mức info, giống `learning-review-pending`.
  - _Why:_ Mức warning làm `ok` false và exit code 1 cho một gợi ý chưa chắc đúng; AGENTS.md nói finding doctor mới ra warning trước, nên đây là ngoại lệ cần người dùng xác nhận khi duyệt kế hoạch.
- **d-additive-schema** — Mọi trường mới của mục learning là tùy chọn; bản ghi cũ đọc không đổi; không có suy giảm điểm theo thời gian.
  - _Why:_ Suy giảm điểm theo tuần của ECC chỉ có trong tài liệu, không có trong mã; hai bộ đếm và ngày quan sát gần nhất là đủ cho người duyệt.
- **d-read-only** — Các gợi ý `--suggest-rules` và gợi ý skill chỉ in ra, không lưu thành ghi chú learning và không ghi file; nguồn là `git log` chỉ đọc qua bộ chạy git được tiêm, không shell.
  - _Why:_ Ranh giới của Harnix: không tự ghi `.harnix/spec`; promote là bước thủ công có duyệt, giống `--suggest-tools` hiện có.
- **d-thresholds** — Ngưỡng 3 sự cố độc lập, 90 ngày hoặc 300 commit, tối đa 5 luật là giá trị khởi đầu mượn từ ak-docs, chưa kiểm chứng trên lịch sử repo; ghi số đo thực tế khi verify.
  - _Why:_ Nguồn nghiên cứu nêu mục tiêu tỷ lệ chấp nhận trên 50% nhưng không có bằng chứng cho các con số.
- **d-bump** — Bump pnpm version:sync 2.43.0-dev.4 --summary <text> --kind added và cập nhật CHANGELOG khi implement; member này chạy thứ tư.
  - _Why:_ Chính sách phiên bản của epic.

## Residual risks

- **r-contradiction-heuristic** (medium) — Mâu thuẫn dựa trên từ phủ định có dương tính giả và âm tính giả (hai ghi chú trái nghĩa không chứa từ phủ định); chỉ báo info, không đổi trạng thái hay tự xoá gì.
- **r-derivable-filter** (medium) — Bộ lọc nội dung suy ra được có thể loại nhầm quy tắc thật; giữ heuristic hẹp (chỉ vị trí hoặc liệt kê, không có động từ quy tắc) và có test chặn dương tính giả.
- **r-journal-compat** (medium) — Journal là dữ liệu của người dùng: trường mới phải tùy chọn và test đọc bản ghi cũ để không làm hỏng dữ liệu hiện có.
- **r-noise** (medium) — Khai thác lịch sử có thể sinh luật nhiễu hoặc kể chuyện lịch sử; giữ cổng xếp hạng, cấm SHA và ngày trong văn bản luật, tối đa 5 bản nháp.
- **r-cost-and-cap** (medium) — Lịch sử lớn hoặc Windows chậm: giới hạn 300 commit và 5 giây mỗi lệnh git; `src/commands/learning.ts` và `src/cli-workflow-commands.ts` sát trần 300 dòng nên logic mới phải nằm trong module core mới.

## Evidence

- `chk-learning-unit` — pass (2026-12-08 15:33:52 +07:00): pnpm vitest run test/unit/core/journal test/integration/commands/learning.test.ts test/unit/core/doctor/learned-rule-contradicted-finding.test.ts test/workflow/doctor-finding-fixtures-project.test.ts — exit 0
- `chk-suggest-unit` — pass (2026-12-08 15:34:05 +07:00): pnpm vitest run test/unit/core/journal test/integration/commands/learning.test.ts test/workflow/cli-contract.test.ts test/workflow/action-checklist.test.ts — exit 0
- `chk-gates` — pass (2026-12-08 15:34:18 +07:00): pnpm test:gates — exit 0
- `check-suite` — pass (2026-12-08 15:36:29 +07:00): pnpm test — exit 0
