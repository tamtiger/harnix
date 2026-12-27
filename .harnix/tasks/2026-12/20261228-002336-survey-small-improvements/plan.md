# Plan: năm cải tiến nhỏ từ khảo sát 28/12

Thứ tự: việc rẻ và chắc trước, việc lớn nhất (ảnh) sau. Mỗi slice viết test đỏ trước.

## Checklist

- [x] [chk-criterion] Slice 1 (ac-5): tạo tiêu chí kèm check trong một lệnh, sửa hai gợi ý lỗi
- [x] [chk-subagent] Slice 2 (ac-4): dòng chép lời dặn trong mẫu prompt subagent
- [x] [chk-risk] Slice 3 (ac-6): ba câu hỏi rủi ro vào checklist của cổng ready, bỏ MUST
- [x] [chk-hook-seen] Slice 4 (ac-3): ghi và báo hook chạy lần cuối
- [x] [chk-image] Slice 5 (ac-1, ac-2): ghim góp ý lên ảnh trong review-page
- [x] [chk-exercise] Slice 5b (ac-1): script mở trang thật trên Chrome, ghim hai điểm và đọc lại chữ đã sao chép
- [x] [chk-gates] Slice 6 (ac-7): đồng bộ tài liệu, provenance, phiên bản và template; test hợp đồng xanh
- [x] [chk-suite] Slice 7 (ac-1, ac-2, ac-3, ac-4, ac-5, ac-6, ac-7): lint và toàn bộ test

## Slice 1: tiêu chí kèm check

- **File:** `src/core/workflow/plan-edit.ts`, `src/core/tasks/task-validate-contracts.ts` (câu gợi ý), `src/core/workflow/init-spec.ts` (dùng lại), `src/commands/workflow-command.ts`, `workflow-flag-owners.ts` (`--with-check` hiện chỉ thuộc `--init`), `workflow-handlers.ts`, `workflow-error-hints.ts`, `src/core/workflow/schema.ts`.
- **RED:** chạy đúng chuỗi đã tái hiện (`--set-check` với tiêu chí mới, rồi `--add-criterion` theo gợi ý) và đòi lệnh trong gợi ý phải chạy được; `--with-check` có lệnh sai thì cả tiêu chí lẫn check đều không được lưu; id check đã có thì từ chối; sau `ready` vẫn đòi `--reason`.
- **Trường `criteria` trong spec:** bỏ trống thì check chỉ phủ tiêu chí mới; có ghi thì phải chứa tiêu chí mới, nếu không bị từ chối. `--with-check` không đi cùng `--check`.
- **Trước và sau:** trước cần `--batch` với file JSON, hoặc gắn tạm check vào tiêu chí khác. Sau: một lệnh.

## Slice 2: lời dặn cho subagent

- **File:** `src/core/workflow/delegation-hint.ts`, `src/skills/harnix-plan/references/delegation.md`.
- **Nội dung thêm:** một dòng tiếng Anh, ý là "chép nguyên văn mọi giới hạn và điều cấm của người dùng có liên quan". Rút chữ ở reference để giữ trần token.
- **RED:** test mẫu prompt ở hook và ở reference phải giống nhau và có dòng mới.

## Slice 3: rủi ro trong checklist

- **File:** `src/core/workflow/ready-review.ts`, `src/skills/harnix-plan/SKILL.md`, danh sách trong `test/workflow/must-load-triggers.test.ts` và `scripts/audit/metrics/skills.mjs`.
- **RED:** lời từ chối khi thiếu `--reviewed` phải chứa đủ ba câu hỏi; chuyển `ready` thành công với `--reviewed` in `notice:` có ba câu đó cho task Full, không in cho task Lite, và không đổi exit code hay TaskRecord. Test đang đòi nạp `pre-ready-risk` được đổi vì hành vi đổi có chủ ý, ghi vào decision; không gỡ test nào khác.

## Slice 4: hook chạy lần cuối

- **File:** module mới `src/core/context/hook-seen.ts`, `src/commands/internal-context.ts`, `src/core/doctor/`.
- **Dữ liệu:** `.harnix/tmp/hook-seen/<platform>.json`, một mốc thời gian lấy từ `src/utils/clock.ts`. Thư mục đã được git-ignore, xóa đi chỉ mất thông tin này.
- **Phạm vi:** chỉ `harnix doctor` của dự án, không phải `doctor --global`.
- **RED:** hook chạy thì có mốc, kể cả khi nội dung trùng nên không in gì; chạy lại trong một giờ không ghi; ngoài dự án không ghi; thư mục chỉ đọc hoặc file hỏng thì hook vẫn trả kết quả và doctor trả `null`.

## Slice 5: ghim góp ý lên ảnh

- **File:** `src/core/tools/review-page.ts`, module mới `src/core/tools/page/images.ts`, `page/client.ts`, `page/shell.ts` (CSP cho `data:`), `registry.ts`, `situations.ts`.
- **Cách làm:** đọc file dưới thư mục dự án, nhận dạng bằng byte đầu chứ không tin đuôi file, nhúng base64. Tổng ảnh tối đa 3 MiB để sau khi mã hóa vẫn dưới trần 5 MiB của trang. Ghim lưu theo phần trăm nên đúng ở mọi cỡ cửa sổ; bàn phím cũng thêm được ghim.
- **RED:** đường dẫn ra ngoài, symlink ra ngoài, SVG đổi đuôi thành PNG, 7 ảnh, vượt 3 MiB, tên file có ký tự HTML.
- **Chạy thật (chk-exercise):** `scripts/exercise-review-image.mjs` tạo ảnh mẫu trong thư mục tạm, tự chạy `pnpm build` trước rồi dùng `dist/cli.js` (build lỗi thì exit khác 0), mở trang bằng `file://`, ghim hai điểm, sao chép và so đúng chữ có dấu cùng vị trí. Không có trình duyệt hay Playwright thì exit khác 0, không tự báo đạt. Script không cài gì.
- **Agent biết qua đâu:** output của `harnix tool browser check` gợi ý lệnh `review-page --image` với đúng các ảnh vừa chụp, nên cả sáu nền tảng đều thấy mà không cần hook.

## Slice 6 và 7: đồng bộ và kiểm cuối

- Cập nhật README, `AGENTS.md` (mốc hook, cờ `--image`, `--with-check`), `docs/IMPLEMENTATION_PLAN.md`, `docs/HARNIX_PRD.md`, `docs/HARNIX_WORKFLOW.md`, `docs/HARNESS_RESEARCH.md` (quyết định của khảo sát này), `docs/HARNESS_FEATURE_PROVENANCE.json`, `docs/UPSTREAM_MAPPING.md`, `docs/MAINTAINER_REFERENCE.md`.
- `pnpm version:sync 3.3.6` với `--summary`; `pnpm selfhost:sync` nếu template đổi.
- `harnix-review` toàn bộ diff trước khi finish. `pnpm release:check` trước khi báo xong.

## Đo hiệu quả

Ba phiên agent không đủ để kết luận tốt hơn hay không (xem research, mục 3), nên dùng test cho đúng sai và bộ đếm cho tác động.

| Việc | Trước | Mốc đạt sau 30 ngày | Dấu hiệu dừng |
|---|---|---|---|
| 1. Ảnh | chưa có | có ít nhất 2 lần dùng thật | không ai dùng sau 60 ngày: gỡ |
| 2. Hook | không biết | doctor nêu đúng nền tảng đang dùng | hook chậm thêm trên 20 ms: ghi thưa hơn |
| 3. Subagent | mẫu không nhắc | dòng mới có trong mẫu do hook in | không đo được tác động, chỉ giữ vì rẻ |
| 4. Tiêu chí | khoảng 63 lỗi mỗi 30 ngày | giảm một nửa | không giảm: xem lại nguyên nhân |
| 5. Rủi ro | 7/31 lần đọc | mọi lần chuyển `ready` của task Full đều in ba câu hỏi (test chứng minh) | plan không ghi rủi ro nào: đưa lại reference |

Agent thật: không cần cho task này.
