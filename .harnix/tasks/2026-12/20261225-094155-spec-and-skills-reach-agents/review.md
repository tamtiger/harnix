# Spec, skill và luật đã duyệt tới được agent, kể cả khi không tạo task

- **ID:** 20261225-094155-spec-and-skills-reach-agents
- **Mode:** full
- **Epic:** 20261225-073813-v3-real-run-fixes
- **Status:** planning/planning
- **Created:** 2026-12-25 09:41:55 +07:00
- **Updated:** 2026-12-25 09:42:09 +07:00

**Verdict:** PENDING — 0/8 acceptance criteria met

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 0% | 0/8 met or waived |
| Required checks | 0% | 0/8 passed |
| Residual risks | 2 | r-injection: medium, r-trust-label: low |

## Goal

Guide, skill dự án và luật đã duyệt tới được agent ở cả việc nhỏ không có task; gợi ý skill hiểu tiếng Việt; bỏ một ngõ cụt ở planning

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Acceptance criteria

- [ ] `ac-1` (pending): Trong project đã khởi tạo mà không có task active, hook context nêu các guide đang có, tên skill dự án và luật đã duyệt trong learned.md, trong tối đa 600 ký tự và chỉ gửi một lần mỗi phiên; project không có các file đó thì không thêm gì
- [ ] `ac-2` (pending): Khi có task active, hook context nêu thêm skill dự án; các phần đang có giữ nguyên
- [ ] `ac-3` (pending): Luật được duyệt bằng harnix learning --promote --apply ghi vào learned.md với nhãn đã duyệt, không còn chữ Proposed hay CANDIDATE; learned.md cũ vẫn đọc, gỡ và kiểm trùng được mà không phải sửa tay
- [ ] `ac-4` (pending): harnix workflow --init in các skill kỹ thuật phù hợp với title và goal vừa tạo, bằng cùng bộ từ khóa với harnix skill --suggest và preflight
- [ ] `ac-5` (pending): Với bộ 12 câu tiếng Việt và 6 câu tiếng Anh của lần chạy thứ 3, skill đúng đứng đầu ở ít nhất 16 câu, và câu không liên quan không gợi ý skill nào
- [ ] `ac-6` (pending): Task ở planning đã có bằng chứng của một check vẫn thêm được tiêu chí và check còn thiếu để qua cổng ready; check đã pass và tiêu chí của nó không sửa được
- [ ] `ac-7` (pending): harnix tool run-summary không coi dòng tổng kết có số lỗi bằng 0 là dòng lỗi
- [ ] `ac-8` (pending): Phiên bản là 3.1.0-dev.3, CHANGELOG và tài liệu nêu đúng hành vi mới, test hợp đồng nhanh xanh

## Required checks

- [ ] `check-suite` (full): Toàn bộ test của dự án phải xanh — chưa chạy / not yet run
- [ ] `chk-context` (focused): Spec tới agent qua hook — chưa chạy / not yet run
- [ ] `chk-learned` (focused): Nhãn của luật đã duyệt — chưa chạy / not yet run
- [ ] `chk-suggest` (focused): Gợi ý skill và run-summary — chưa chạy / not yet run
- [ ] `chk-planning` (focused): Không kẹt khi chạy check ở planning — chưa chạy / not yet run
- [ ] `chk-gates` (focused): Test hợp đồng nhanh — chưa chạy / not yet run
- [ ] `chk-lint` (full): Lint và định dạng — chưa chạy / not yet run
- [ ] `chk-types` (full): Kiểm kiểu — chưa chạy / not yet run

## Decisions

- **trace-door** — Hoàn tác bằng một lần revert; learned.md theo nhãn mới vẫn phải đọc được bằng bộ đọc cũ.
  - _Why:_ Bộ đọc nhận khối theo marker và Statement-JSON, không theo nhãn.
- **spec-pointer** — Hook chỉ đường tới spec khi không có task, thay vì ép tạo task hay chép nội dung spec vào khối luôn nạp.
  - _Why:_ Người dùng muốn việc nhỏ không tạo task. Trong thử nghiệm, luật ở guide được theo 4/4 phiên khi có dòng chỉ đường và 0/4 khi không có.

## Residual risks

- **r-injection** (medium) — Tên và mô tả skill dự án là nội dung repo nên có thể chèn lệnh vào hook. Giảm thiểu: chỉ in tên đã qua kiểm slug ở phần chữ cố định, mô tả và luật nằm trong khung không tin cậy và qua bộ lọc hiện có. Dừng: nếu phải bỏ bộ lọc để test xanh thì quay lại planning.
- **r-trust-label** (low) — Bỏ nhãn CANDIDATE có thể làm agent tin quá mức một khối bị sửa tay. Giảm thiểu: vẫn qua passesSafetyScreen và khung dữ liệu của hook. Dấu hiệu: test learned-spec về khối bị sửa tay đỏ.

## Evidence

_None recorded yet._
