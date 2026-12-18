# PRD: Ba dòng kỷ luật cho skill plan, debug và security-lens

Member 3/4 của Epic `20261217-144318-asset-review-adoption`.

## Context & Problem Statement

Review kho asset tìm ra ba kỷ luật mà Harnix chưa có, mỗi cái có từ hai nguồn độc lập trở lên: gán mỗi đầu vào hoặc kiểu lỗi của spec cho một test (Review Focus), nêu rõ "không áp dụng" thay vì im lặng khi review bảo mật theo diff, và với nhiều test đỏ cùng lúc thì nhóm theo nguyên nhân rồi sửa ở tầng chung thay vì thêm `if` đặc biệt. Dòng "RED phải đỏ đúng lý do" đã có sẵn trong `harnix-implement` nên không thêm.

## Scope & Boundaries

- Một dòng trong reference `harnix-plan/ready-review` (SKILL.md của `harnix-plan` đang kịch trần 1698/1700).
- Một dòng trong `harnix-security-lens`, một dòng trong `harnix-debug`.
- Phát hành pre-release `2.47.0-dev.3`.

## Anchored Acceptance Criteria

- **ac-1** Ba dòng đúng chỗ. Check: `chk-gates`.
- **ac-2** Trần token, dòng phiên bản, tài liệu và phát hành đồng bộ. Check: `chk-gates`.

## Architectural & Safety Constraints

Trần token chỉ chặn tăng, không nâng trần. Mỗi reference có đúng một dòng trỏ tới nó, không nhắc lệnh riêng của repo trong skill, đã qua `skill-reference-audit`. Không chép nguyên văn nội dung asset, chỉ ý tưởng viết lại.
