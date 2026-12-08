# Learning: tín hiệu chất lượng và gợi ý từ lịch sử git

- **ID:** 20261208-141754-learning-quality-signals
- **Mode:** full
- **Epic:** 20261208-141750-agentkit-ideas-adoption
- **Status:** planning/planning
- **Created:** 2026-12-08 14:17:54 +07:00
- **Updated:** 2026-12-08 14:31:32 +07:00

**Verdict:** PENDING — 0/9 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/9 met or waived |
| Required checks | 0% | 0/4 passed |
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

## Acceptance criteria

- [ ] `ac-1` (pending): `harnix learning --promote <id>` (chưa có `--apply`) trả thêm trường `overlaps`: các khối đã promote trong `learned.md` có từ trùng từ 60% trở lên với ghi chú, kèm gợi ý chọn một trong Save, Improve, Absorb vào luật có sẵn hoặc Drop; `--apply` và định dạng khối giữ nguyên.
- [ ] `ac-2` (pending): Capture bỏ ghi chú chỉ nêu vị trí hoặc liệt kê đường dẫn hay lệnh mà không có quy tắc (nội dung suy ra được từ mã hoặc repo-map); hàm lọc thuần có test cả tiếng Việt lẫn tiếng Anh và test chặn dương tính giả cho ghi chú quy tắc thật.
- [ ] `ac-3` (pending): Mục learning có thêm trường tùy chọn `corroborations` (số task khác nhau), `contradictions` (số lần gặp ghi chú trái nghĩa theo quy tắc phủ định hiện có) và `lastObservedAt`; bản ghi cũ đọc như cũ; không có đường nào tự xoá hay tự promote.
- [ ] `ac-4` (pending): `harnix doctor` báo finding mức info `learned-rule-contradicted` khi một luật đã promote có ghi chú trái nghĩa xuất hiện sau đó, nêu id luật; mã có trong `DOCTOR_FINDING_CODES` kèm fixture; im lặng khi không có mâu thuẫn.
- [ ] `ac-5` (pending): `harnix learning --suggest-rules` chỉ đọc: quét tối đa 300 commit và 90 ngày bằng bộ chạy git được tiêm, tìm chuỗi revert hoặc fixup và vùng sửa lỗi dày; chỉ đề xuất luật có ít nhất 3 sự cố độc lập (chuỗi cùng ngày tính một), tối đa 5 bản nháp, mỗi bản là một câu mệnh lệnh không chứa SHA hay ngày, kèm số bằng chứng, và bỏ luật đã có trong `learned.md` hoặc guide.
- [ ] `ac-6` (pending): Đầu ra `--suggest-rules` có thêm nhóm `coupling`: cặp file đổi cùng nhau trong ít nhất 3 commit nhưng thường nằm ở hai commit tách rời, dưới dạng bản nháp 'khi sửa X, kiểm tra Y' với đường dẫn tương đối, tối đa 5 cặp.
- [ ] `ac-7` (pending): `harnix learning --suggest-tools` thêm gợi ý skill dự án khi có ít nhất 3 luật đã promote cùng phạm vi đường dẫn hoặc cùng bộ từ khóa, kèm danh sách `evolvedFrom` các id; chỉ in bản nháp, không ghi file.
- [ ] `ac-8` (pending): Không có Git hoặc Git lỗi thì `--suggest-rules` trả danh sách rỗng kèm lý do thuộc từ vựng đóng; mỗi lần quét dưới 5 giây trên lịch sử lớn theo test hiệu năng; đầu ra luôn là một dòng JSON không chứa đường dẫn tuyệt đối; cờ không dùng chung với action khác như `--suggest-tools`; hợp lệ với test hợp đồng CLI và bảng action.
- [ ] `ac-9` (pending): AGENTS.md, PRD, workflow và docs/AGENT_USAGE_AUDIT.md (nếu liên quan) mô tả các thay đổi learning trên; module mới giữ trần 300 dòng; `pnpm test:gates` xanh.

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-learning-unit` (focused): Test vòng đời learning: promote, capture, bộ đếm, finding doctor — chưa chạy / not yet run
- [ ] `chk-suggest-unit` (focused): Test khai thác lịch sử git, co-change, gợi ý skill và hợp đồng CLI — chưa chạy / not yet run
- [ ] `chk-gates` (focused): Các test hợp đồng nhanh: tài liệu, kiến trúc, trần dòng, mã doctor — chưa chạy / not yet run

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

_None recorded yet._
