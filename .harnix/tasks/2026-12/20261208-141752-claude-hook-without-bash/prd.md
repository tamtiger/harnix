# PRD: Hook Claude không phụ thuộc Git Bash, điểm doctor và provenance

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Hook Claude chạy bằng PowerShell trên Windows; doctor --score xác định và manifest có provenance build

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Hook Claude không phụ thuộc Git Bash, điểm doctor và provenance
- **Out-of-Scope (Non-Goals)**:
  - (Chưa có non-goals bổ sung)

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: Trên win32, nhóm hook UserPromptSubmit `harnix-context` và nhóm PreToolUse `harnix-repo-map-hint` do configurator Claude sinh ra có `shell: "powershell"`; trên hệ điều hành khác đầu ra giữ nguyên từng byte so với hiện tại.
- **ac-2**: Việc nhận diện quyền sở hữu nhóm hook nhận cả dạng cũ (không có `shell`) và dạng mới, nên `update --global` nâng bản đã cài tại chỗ mà không để lại hai nhóm và `uninstall --global` gỡ được cả hai dạng; nội dung người dùng tự thêm trong `settings.json` được giữ nguyên.
- **ac-3**: `harnix doctor --global` không báo lỗi cho cả hai dạng; trên win32 với hook dạng cũ nó đưa ra finding mức info `claude-hook-shell-form` sửa được bằng `doctor --fix --global`; mã mới có trong `DOCTOR_FINDING_CODES` kèm fixture.
- **ac-4**: Tài liệu nền tảng (PRD, AGENTS.md, README) mô tả dạng hook mới và nêu rõ điều chưa xác minh được từ nguồn chính (mốc phiên bản Claude Code tối thiểu của trường `shell`); không test nào chạm `~/.claude` thật.
- **ac-5**: `harnix doctor --score` thêm trường `score` ({ overall, max, categories[], topActions[] tối đa 3 }) tính xác định từ các kiểm tra nhị phân có trọng số của doctor trong sáu hạng mục (hướng dẫn, kiểm chứng, học tập, bảo mật, chi phí token, nền tảng); không có `--score` thì đầu ra doctor không đổi; cùng đầu vào cho cùng điểm.
- **ac-6**: Sidecar manifest ghi thêm `sourceCommit` và `artifactSha256` của bản build (tùy chọn, bản cũ đọc như cũ), và `cli-version-skew` dùng chúng để phân biệt cùng phiên bản nhưng khác bản build; không dùng mạng, không ghi đường dẫn tuyệt đối.
- **ac-7**: Người dùng đã chấp nhận rõ ràng thay đổi hợp đồng manifest (ghi trong decision), PRD, workflow và IMPLEMENTATION_PLAN mô tả điểm và các trường mới, migration test đọc manifest cũ, và `pnpm test:gates` xanh.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Bảo đảm ranh giới kiến trúc và tính toàn vẹn của mã nguồn.
- Giữ vững các invariant hiện tại, tuân thủ TDD và phòng ngừa hồi quy (regression).
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/ của dự án, và không để lọt rò rỉ bảo mật.
