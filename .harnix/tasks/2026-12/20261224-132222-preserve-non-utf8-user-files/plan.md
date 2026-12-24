# Kế hoạch: giữ nguyên file người dùng không phải UTF-8

## Các slice

- [x] [chk-global-encoding] Đọc chặt và đối soát toàn cục (ac-1, ac-2, ac-4, ac-5, ac-10)
- [x] [chk-project-encoding] `AGENTS.md`, `learned.md`, `plan.md` (ac-3, ac-8, ac-9)
- [x] [chk-exercise-encoding] Kịch bản CLI từ đầu đến cuối (ac-1, ac-2, ac-3, ac-4, ac-6, ac-7, ac-8, ac-9, ac-10)
- [x] [chk-lifecycle-regression] 13 file vòng đời cũ vẫn xanh (ac-4, ac-6, ac-7)
- [x] [chk-gates] Tài liệu, bump 2.51.0-dev.1 và test hợp đồng (ac-11)
- [x] [check-lint] Định dạng và ESLint
- [x] [check-typecheck] Kiểm kiểu
- [x] [check-suite] Suite đầy đủ

## Slice 1: toàn cục

1. ĐỎ: trong `test/unit/utils/filesystem.test.ts`, kiểm latin1, UTF-16 LE có và không BOM, UTF-8 có BOM, file rỗng, file thiếu. Trong `test/unit/core/global/`, kiểm `setup` giữ nguyên byte.
2. `src/utils/filesystem.ts`: thêm `readStrictText(path)` trả `{ kind: "missing" }`, `{ kind: "text", text }` hoặc `{ kind: "unreadable" }`. Dùng `TextDecoder("utf-8", { fatal: true, ignoreBOM: true })`; có byte NUL thì là `unreadable`. Không đổi `readOptionalText`, vì `manifest.ts` và `save-files.ts` cũng dùng.
3. `types.ts`: `TargetState` thêm `unreadable?: boolean`; mã cảnh báo nội bộ thêm `unreadable-encoding`. Trong `src/core/doctor/global-inspect.ts`, thêm mã này vào `MALFORMED_WARNING_CODES` để doctor báo `global-fragment-malformed` như `settings.json` hỏng hiện nay, không cần mã finding mới; kèm một test.
4. `discovery.ts` `loadTargetStates` đặt cờ, để `original` và `current` là `undefined` nên `buildPlans` tự bỏ qua file đó.
5. `reconcile.ts` `reconcileDesired` và `obsolete.ts` `removeObsoleteEntry` xét cờ **đầu tiên**: gọi `preserve`, trả entry cũ hoặc `false`. Thiếu bước này thì `undefined` bị hiểu là file chưa có và bị tạo đè.
6. `transaction.ts` `captureSnapshot` đọc chặt; không đọc được thì báo lỗi "đổi trong lúc chuẩn bị". `rollbackPlans` coi file không đọc được là `partial`, không ghi đè.

## Slice 2: trong dự án

- `agents-file.ts`: `readCurrent` đọc chặt; không đọc được thì trả `preserved`, giữ entry cũ, kèm hint. `agentsOwnershipState` trả `modified`, không ném lỗi.
- `learned-promote.ts`: `promoteLearning` và `retireLearning` ném lỗi trước khi ghi file hay journal.
- `plan-sync.ts`: `--tick` ném lỗi; đồng bộ tự động sau `--run-check` bỏ qua.
- `project-files.ts` không sửa: chỉ so hash. Thêm một test xác nhận.

## Slice 3: kịch bản

`test/integration/scenarios/non-utf8-user-files.test.ts` chạy CLI với home tiêm vào, so byte trước và sau: ba nền tảng nhân latin1 và UTF-16, rồi `update`, `update --global`, `doctor`, `doctor --fix --global`, `uninstall --global --yes`, `learning`, `--tick`.

## Slice 4: tài liệu và phiên bản

PRD mục setup và `AGENTS.md` dự án, `docs/GLOBAL_SETUP_REFACTOR_PLAN.md`, README phần setup, CHANGELOG. `docs-task-contract.test.ts` thêm ca kiểm cả ba tài liệu đều nêu quy tắc.

## Suite và baseline

`check-suite` đang đỏ do timeout 20 giây (phát hiện F3), được sửa ở task thứ hai. Người dùng cho phép baseline `environment`, chỉ cho task này. `chk-lifecycle-regression` chạy lại đúng các file đó với 3 worker và timeout 60 giây, nên lỗi hồi quy thật vẫn bị bắt (đã chạy đúng lệnh này lúc lập kế hoạch: 108/108 xanh). Cổng baseline đòi một check khác phủ hết tiêu chí của `check-suite`, nên `check-suite` chỉ gắn ac-4, ac-6 và ac-7.

## Rủi ro và quay lui

- Người có file không phải UTF-8 sẽ thấy setup exit 1. Đây là chủ ý.
- Quay lui bằng revert; không có dữ liệu đổi định dạng.
