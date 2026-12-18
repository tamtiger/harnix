# PRD: Guide dùng tool đóng gói theo từng giai đoạn workflow

Member 4/4 (đóng epic) của Epic `20261217-144318-asset-review-adoption`.

## Context & Problem Statement

Harnix đóng gói 15 tool, nhưng chỉ ba tool được nối vào hướng dẫn cho agent: `find-polluter` (skill `harnix-flaky-test`), `knowledge` (reference `delegation`) và `guard` (hook PreToolUse). Phần còn lại chỉ nằm trong một dòng liệt kê của `workflow.md`, nên agent hiếm khi tự chạy `precommit`, `text-check`, `redact`, `run-summary`, `with-server`... Số đo `use.tools` trong audit đã cho thấy tool ít được dùng. `workflow.md` đang ở 2490/2500 token nên không thể thêm vào đó.

## Scope & Boundaries

- Một reference mới `harnix-verify/references/tools.md` ánh xạ giai đoạn (plan, implement, verify, finish) sang tool: lệnh, khi nào chạy, kết quả cần đọc, kèm các tool mới của epic (`run-summary --repeat`, `skill-scan`).
- Một dòng trỏ tới nó trong `harnix-implement` và `harnix-verify`.
- Test hợp đồng: mọi tool trong registry được reference nhắc hoặc nằm trong danh sách ngoại lệ kèm lý do.
- Đồng bộ README, PRD, CHANGELOG, phiên bản; đóng epic bằng `2.47.0` với `--fold-dev`.

## Anchored Acceptance Criteria

- **ac-1** Reference và hai dòng trỏ, trong trần token. Check: `chk-gates`.
- **ac-2** Test phủ registry và tài liệu, phiên bản đồng bộ. Check: `chk-gates`.

## Architectural & Safety Constraints

Trần token chỉ chặn tăng, không nâng. Mỗi reference có đúng một dòng trỏ tới nó và không nhắc lệnh riêng của repo; chạy qua `skill-reference-audit` (mọi `harnix tool <tên>` phải tồn tại). Guide chỉ khuyên, không đổi hành vi tool, không thêm hook hay chạy tự động. `guard` vẫn là gợi ý, không phải rào chắn.
