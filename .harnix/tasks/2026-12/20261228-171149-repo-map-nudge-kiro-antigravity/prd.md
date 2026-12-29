# Nhắc dùng repo-map sau lần grep đầu tiên trên Kiro và Antigravity

## Vấn đề

Rule yêu cầu dùng `harnix repo-map` trước khi grep tìm symbol, nhưng trên Kiro và Antigravity lời nhắc chỉ nằm trong steering và tip đầu lượt. Agent coi là tuỳ chọn và grep như thường. Claude Code đã có lời nhắc đúng lúc (`PreToolUse`), hai nền tảng này thì chưa.

## Kết quả đã thử thật (2026-12-28, thư mục tạm, hook cấp workspace)

| Nền tảng | Kênh | Model có thấy |
|---|---|---|
| Kiro 3.14.0 `--v3` | `PreToolUse` stdout hoặc JSON, exit 0 | Không |
| Kiro 3.14.0 `--v3` | `PreToolUse` stderr, exit 2 | Có, lệnh bị chặn |
| Kiro 3.14.0 `--v3` | `PostToolUse` JSON `hookSpecificOutput.additionalContext`, exit 0 | **Có, không chặn** |
| Antigravity `agy` 1.6.4 | `PreToolUse` `decision: allow` kèm `reason` | Không |
| Antigravity `agy` 1.6.4 | `PreToolUse` `decision: deny` kèm `reason` | Có, lệnh bị chặn |
| Antigravity `agy` 1.6.4 | `PostToolUse` output | Không |
| Antigravity `agy` 1.6.4 | `PreInvocation` `injectSteps[].ephemeralMessage` giữa lượt | **Có, không chặn** |

Payload `PostToolUse` đã ghi được: Kiro gửi `hook_event_name`, `tool_name` (`execute_pwsh`), `tool_input.command`; Antigravity gửi `hookEventName`, `toolCall.name` (`run_command`), `toolCall.args.CommandLine`, `conversationId`, `workspacePaths`.

## Phạm vi

- Kiro: thêm hook `PostToolUse`, trả `additionalContext`.
- Antigravity: thêm hook `PostToolUse` ghi một marker; `PreInvocation` kế tiếp tiêu thụ marker và inject một dòng.
- Nhận diện thêm `git grep` chạy qua PowerShell.
- Đổi tip repo-map trong hook context thành câu mệnh lệnh.

## Ngoài phạm vi

- Không chặn lệnh trên bất kỳ nền tảng nào.
- Codex: tài liệu có `additionalContext` nhưng máy không có CLI để thử. OpenCode và Cursor giữ hookless.
- Đọc lại file bằng `Get-Content`, `Select-String` trên một file.
- Việc agent đọc nhánh cũ rồi kết luận sai.

## Giả định

| Giả định | Trạng thái | Nếu sai |
|---|---|---|
| Kiro gọi `PostToolUse` cho tool `grep_search` gốc với pattern trong `tool_input` | unknown: model nhỏ không gọi tool này khi thử | chỉ bắt được grep chạy qua shell |
| Antigravity gọi `PostToolUse` cho tool grep gốc | unknown | như trên |
| Hook cấp plugin của Antigravity chạy `PostToolUse` như hook workspace | assumed theo tài liệu plugin | không có lời nhắc trên Antigravity |
| Kiro chế độ tương tác giống `--v3 --no-interactive` | assumed | không có lời nhắc khi dùng tay |

Ba dòng đầu được kiểm ở slice đầu tiên. Nếu không đúng thì ghi giới hạn vào tài liệu, không chuyển sang chặn lệnh.

## Tiêu chí

- ac-1, ac-2: lời nhắc đến model trên Kiro và Antigravity, không chặn, một lần mỗi phiên.
- ac-3: nhận diện `git grep` qua PowerShell.
- ac-4: im lặng và không lưu lệnh khi không áp dụng hoặc lỗi.
- ac-5: tip mệnh lệnh, không tăng trần token.
- ac-6: nâng cấp, gỡ và giữ file người dùng đã sửa.
- ac-7: tài liệu đúng, phiên bản 3.3.8.

## Rủi ro và hoàn tác

- Mỗi lệnh shell chạy thêm một tiến trình hook: giữ đường xử lý không đọc project khi lệnh không phải tìm symbol.
- Lời nhắc không chặn có thể vẫn bị bỏ qua.
- Hoàn tác: revert commit rồi `harnix update --global` để hook về bản cũ.
