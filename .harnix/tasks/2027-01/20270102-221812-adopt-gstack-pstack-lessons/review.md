# Tiếp thu chọn lọc từ gstack và cursor/plugins

**Kết luận:** Đã xong, đạt 11/11 tiêu chí, 6/6 check bắt buộc.

- **ID:** `20270102-221812-adopt-gstack-pstack-lessons` (full, completed/finishing)
- **Tạo:** 2027-01-02 22:18:12 +07:00
- **Cập nhật:** 2027-01-03 00:17:14 +07:00
- **Tài liệu:** [`prd.md`](./prd.md), [`plan.md`](./plan.md)

## Mục tiêu

Áp dụng các cơ chế còn thiếu từ gstack, pstack và cursor/plugins vào Harnix mà không phá ranh giới sản phẩm

## Tiêu chí

- [x] `ac-1` (met): office-text và browser text/eval báo hiddenCharacters khi nội dung đọc được chứa ký tự ẩn (zero-width, bidi, Unicode tag); nội dung sạch giữ nguyên output cũ
  - Kiểm bằng: `chk-tools`
- [x] `ac-2` (met): harnix-verify có reference đo hiệu năng: chứng minh phép đo nhạy với vấn đề, lấy baseline trước khi sửa, chạy xen kẽ nhiều lần, nêu nhiễu và yếu tố giới hạn, kết luận faster, slower, no difference hoặc inconclusive
  - Kiểm bằng: `chk-skills`
- [x] `ac-3` (met): harnix-verification-gap có reference soát test vô nghĩa: hai phép sửa tưởng tượng, khẳng định phủ định có cặp dương, giá trị mong đợi không tính bằng code đang test, chứng minh bằng prove-test, không xoá test khi chưa được đồng ý
  - Kiểm bằng: `chk-skills`
- [x] `ac-4` (met): harnix-review có reference blast radius: một sự thật làm thay đổi an toàn, mức chứng minh đã đạt, cùng test chạy ở bản trước và sau khi sửa, ghi unproven khi chưa chạy được
  - Kiểm bằng: `chk-skills`
- [x] `ac-5` (met): harnix-debug yêu cầu viết ra và kiểm tiền đề chung khi hai fix cùng dựa trên một tiền đề đều trượt cùng một check
  - Kiểm bằng: `chk-skills`
- [x] `ac-6` (met): HARNESS_RESEARCH và UPSTREAM_MAPPING ghi nguồn, commit, license, mục nhận và loại; phiên bản 3.4.2 có CHANGELOG
  - Kiểm bằng: `chk-gates`
- [x] `ac-7` (met): harnix-implement nêu các loại câu tài liệu dễ bị làm sai mà không trùng từ với diff (số đếm, chỉ hoặc luôn, mặc định, giới hạn, ví dụ lệnh)
  - Kiểm bằng: `chk-skills`
- [x] `ac-8` (met): harnix-implement reference feedback yêu cầu mã hoá lỗi lặp lần thứ hai thành rule, type, lint hoặc test trước khi viết văn xuôi
  - Kiểm bằng: `chk-skills`
- [x] `ac-9` (met): harnix-debug root-cause gate yêu cầu xác định trạng thái gây lỗi có hợp lệ không trước khi thêm guard hoặc retry
  - Kiểm bằng: `chk-skills`
- [x] `ac-10` (met): harnix-plan plan-critique yêu cầu tìm hành vi đã có theo hành vi chứ không theo tên, liệt kê mọi loại dữ liệu đi qua và so từng phần khi làm giống thứ đã có
  - Kiểm bằng: `chk-skills`
- [x] `ac-11` (met): harnix-verification-gap nêu ba dạng hạ chuẩn còn thiếu: nới timeout hoặc retry hoặc ngưỡng, snapshot sinh lại mà test sở hữu không đổi, code sản phẩm rẽ nhánh theo môi trường test
  - Kiểm bằng: `chk-skills`

## Check

- [x] `chk-tools`: office-text, PDF, browser, script runner và hướng dẫn tool — pass (2027-01-03 00:02:18 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/core/tools/office-text.test.ts test/unit/core/tools/office-pdf.test.ts test/unit/core/tools/browser.test.ts test/unit/core/tools/script-runner.test.ts test/workflow/tool-guide.test.ts`
  - Kết quả: pnpm exec vitest run test/unit/core/tools/office-text.test.ts test/unit/core/tools/office-pdf.test.ts test/unit/core/tools/browser.test.ts test/unit/core/tools/script-runner.test.ts test/workflow/t... — exit 0
- [x] `chk-skills`: reference nạp được, đã đăng ký và trong trần token — pass (2027-01-03 00:02:23 +07:00)
  - Lệnh: `pnpm exec vitest run test/unit/skills test/integration/commands/skills.test.ts test/workflow/instruction-budget.test.ts test/workflow/skill-routing.test.ts test/workflow/agentkit-reference-wording.test.ts`
  - Kết quả: pnpm exec vitest run test/unit/skills test/integration/commands/skills.test.ts test/workflow/instruction-budget.test.ts test/workflow/skill-routing.test.ts test/workflow/agentkit-reference-wording.... — exit 0
- [x] `chk-gates`: contract tests cho tài liệu và phiên bản — pass (2027-01-03 00:17:07 +07:00)
  - Lệnh: `pnpm run test:gates`
  - Kết quả: pnpm test:gates — exit 0 _(đã chạy 1 lần trước đó)_
- [x] `chk-suite`: toàn bộ test — pass (2027-01-03 00:12:35 +07:00)
  - Lệnh: `pnpm run test`
  - Kết quả: pnpm test — exit 0 _(đã chạy 1 lần trước đó, 1 lần fail)_
- [x] `check-static`: lint — pass (2027-01-03 00:13:54 +07:00)
  - Lệnh: `pnpm run lint`
  - Kết quả: pnpm lint — exit 0
- [x] `check-types`: typecheck — pass (2027-01-03 00:14:05 +07:00)
  - Lệnh: `pnpm run typecheck`
  - Kết quả: pnpm typecheck — exit 0

Ghi nhận khác:

- 2027-01-02 22:19:05 +07:00: Task contract revised at persisted replan: Sửa glob inputs khai sai dấu +
- 2027-01-02 22:19:05 +07:00: Task contract revised at persisted replan: Sửa glob inputs khai sai dấu +
- 2027-01-02 22:20:43 +07:00: Task contract revised at persisted replan: Bổ sung inputs còn thiếu cho test ngân sách và routing
- 2027-01-02 22:50:05 +07:00: Task contract revised at persisted replan: Review sâu gstack và pstack theo yêu cầu người dùng
- 2027-01-02 22:50:06 +07:00: Task contract revised at persisted replan: Review sâu gstack và pstack theo yêu cầu người dùng
- 2027-01-02 22:50:07 +07:00: Task contract revised at persisted replan: Review sâu gstack và pstack theo yêu cầu người dùng
- 2027-01-02 22:50:09 +07:00: Task contract revised at persisted replan: Review sâu gstack và pstack theo yêu cầu người dùng
- 2027-01-02 22:50:11 +07:00: Task contract revised at persisted replan: Review sâu gstack và pstack theo yêu cầu người dùng
- 2027-01-02 22:50:25 +07:00: Task contract revised at persisted replan: Review sâu gstack và pstack theo yêu cầu người dùng
- 2027-01-02 22:50:26 +07:00: Task contract revised at persisted replan: Review sâu gstack và pstack theo yêu cầu người dùng
- 2027-01-02 22:50:27 +07:00: Task contract revised at persisted replan: Review sâu gstack và pstack theo yêu cầu người dùng
- 2027-01-02 22:50:27 +07:00: Task contract revised at persisted replan: Review sâu gstack và pstack theo yêu cầu người dùng
- 2027-01-02 22:50:28 +07:00: Task contract revised at persisted replan: Review sâu gstack và pstack theo yêu cầu người dùng

## Rủi ro và việc còn nợ

- **r-suite-timeouts** (medium): Suite đầy đủ timeout 20 giây ở test cài đặt global, mỗi lần một test khác, đều pass khi chạy riêng; nghi do tải máy nhưng chưa chạy ở commit gốc. release:check chưa xanh trọn một lượt, từng bước pass khi chạy rời.
- **r-hidden-false-positive** (low): hiddenCharacters có thể báo dấu điều khiển hợp lệ của tiếng Ba Tư, Ả Rập, Do Thái và cờ emoji dạng tag; không phát hiện chữ ẩn bằng định dạng hay CSS.
- **r-unmeasured-prose** (low): Lợi ích của các reference và quy tắc mới chưa được đo bằng eval.

## Quyết định

- **d-no-provenance**: Không thêm mục vào HARNESS_FEATURE_PROVENANCE.json; ghi công ở UPSTREAM_MAPPING.md
  - Vì sao: Các mục nhận là prose và một cờ output, cùng cách xử lý với Spec Kit và demolab; không đổi nguồn của feature-ID đã ghim

## File đã đổi

| Thư mục | Số file | Dòng |
| --- | --- | --- |
| `src/skills/` | 23 | +101 / -19 |
| `src/core/` | 5 | +74 / -44 |
| `test/unit/` | 5 | +123 / -2 |
| `./` | 3 | +10 / -4 |
| `docs/` | 3 | +25 / -1 |
| `test/workflow/` | 2 | +68 / -1 |
| `scripts/audit/` | 1 | +3 / -2 |
| `test/integration/` | 1 | +9 / -2 |
| `test/platform/` | 1 | +1 / -1 |

<details>
<summary>Từng file (44)</summary>

| File | Loại | Dòng |
| --- | --- | --- |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +3 / -3 |
| `docs/HARNESS_RESEARCH.md` | modified | +10 / -0 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `docs/UPSTREAM_MAPPING.md` | modified | +14 / -0 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +3 / -2 |
| `src/core/tools/browser.ts` | modified | +1 / -0 |
| `src/core/tools/hidden-content.ts` | added | +16 / -0 |
| `src/core/tools/office-text.ts` | modified | +47 / -42 |
| `src/core/tools/script-runner.ts` | modified | +8 / -2 |
| `src/core/tools/types.ts` | modified | +2 / -0 |
| `src/skills/catalog.ts` | modified | +4 / -0 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +2 / -2 |
| `src/skills/harnix-debug/references/root-cause-gate.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +2 / -1 |
| `src/skills/harnix-implement/references/feedback.md` | modified | +2 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/references/plan-critique.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +3 / -1 |
| `src/skills/harnix-review/references/blast-radius.md` | added | +27 / -0 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +3 / -2 |
| `src/skills/harnix-verification-gap/references/test-audit.md` | added | +18 / -0 |
| `src/skills/harnix-verify/SKILL.md` | modified | +3 / -1 |
| `src/skills/harnix-verify/references/performance.md` | added | +22 / -0 |
| `src/skills/harnix-verify/references/tools.md` | modified | +2 / -0 |
| `src/skills/technique-skills.ts` | modified | +2 / -0 |
| `test/integration/commands/skills.test.ts` | modified | +9 / -2 |
| `test/platform/codex-global.test.ts` | modified | +1 / -1 |
| `test/unit/core/tools/browser.test.ts` | modified | +6 / -0 |
| `test/unit/core/tools/office-text.test.ts` | modified | +68 / -0 |
| `test/unit/core/tools/script-runner.test.ts` | modified | +42 / -0 |
| `test/unit/skills/catalog.test.ts` | modified | +2 / -1 |
| `test/unit/skills/technique-skills.test.ts` | modified | +5 / -1 |
| `test/workflow/agentkit-reference-wording.test.ts` | modified | +67 / -0 |
| `test/workflow/skill-routing-cases.json` | modified | +1 / -1 |

</details>
