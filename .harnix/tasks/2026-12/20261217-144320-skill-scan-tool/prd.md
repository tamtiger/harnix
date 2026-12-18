# PRD: Tool skill-scan quét skill bên thứ ba

Member 2/3 của Epic `20261217-144318-asset-review-adoption`.

## Context & Problem Statement

Kho asset GRTFRT có hai file `.md` mang đúng 910 ký tự zero-width giống hệt nhau và một file khác có 4 ký tự; `text-check` trước đây không thấy chúng. Skill, rule và steering lấy từ bên ngoài là bề mặt tấn công đã được công bố (ASCII smuggling, Rules File Backdoor) và các công cụ cộng đồng như skillfrisk hay SkillSpector quét chúng, nhưng Harnix chỉ quét `.harnix/spec` trong `doctor`. Người dùng cần một lệnh chạy được lên một thư mục tải về trước khi nhập vào dự án.

## Scope & Boundaries

- Tool builtin `skill-scan <path...>` tái dùng `scanSkillContent`; chỉ đọc, thuần TypeScript.
- Không thêm rule mới, không quét nội dung nhị phân, không mạng.
- Đồng bộ registry, audit catalog, README, PRD, CHANGELOG, phiên bản `2.47.0-dev.2`.

## Anchored Acceptance Criteria

- **ac-1** Tool báo file và tên rule, không in nội dung, thoát 1 khi khớp, tôn trọng giới hạn. Check: `chk-skill-scan`, `chk-gates`.
- **ac-2** Danh mục và tài liệu đồng bộ. Check: `chk-gates`.

## Architectural & Safety Constraints

`src/core/tools` không import `node:child_process`, `node:net` hay `fetch`; đọc chỉ dưới thư mục làm việc qua `src/core/tools/safety.ts`. Kết quả quét chỉ là heuristic (quét tĩnh không phải ranh giới bảo mật); output ghi rõ điều đó. Đường dẫn trong kết quả là tương đối.
