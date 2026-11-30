# Epic: Tối ưu việc agent nạp skill và reference

## Bằng chứng (khảo sát 11 session thật, 2026-11-30)

- Skill chỉ được nạp qua `harnix skill … --raw`, 0 lần qua tool `Skill`. Chỉ nạp `plan`, `implement`, `verify`; chưa lần nào nạp `debug`, `review`, `research`, `exercise`.
- Agent cắt skill bằng `head -c 6000` (implement dài 7425 byte) và `head -c 5500` (verify dài 6976 byte). Phần bị cắt chứa con trỏ `harnix-exercise`, `bugfix-preserve`, mục Exit (thời điểm review) và quy trình finish. Nguyên nhân gốc: dòng token economy trong `src/templates/harnix/activation.ts` ("tail long output") bị hiểu rộng cho cả `harnix skill`.
- Reference duy nhất có điều kiện "MUST … khi X" (`dotnet-microservices`) được nạp; các reference tùy chọn xếp cuối danh sách không ai nạp.
- `repo-map` được dùng dày vì có một dòng tip luôn hiện: gợi ý nằm ngay chỗ quyết định thì có tác dụng.
- Giới hạn: mẫu nhỏ, transcript không lưu lý do suy luận, nên chỉ chứng minh được "không nạp".

## Thiết kế theo member

1. **skill-truncation-guard (A).** `renderSkill` kết thúc bằng một dòng cố định `-- end of skill --` để thấy ngay một bản bị cắt; mỗi SKILL.md workflow có "bản đồ nạp" 4-6 dòng (tình huống → lệnh) ở đầu; dòng token economy trong `activation.ts` nói rõ `harnix skill --raw` và `--reference` không được `head`/`tail`. Không nâng trần token: bản đồ nạp thay chỗ cho con trỏ cuối, không thêm nội dung. Nạp lại block toàn cục là việc của người dùng (`harnix update --global`), không tự chạy.
2. **jit-skill-hints (B).** Mở rộng `transitionAdvisories` (chỉ thông tin, không đổi `valid`/exit code) và kết quả `--run-check`: check thất bại → gợi ý `harnix skill harnix-debug --raw`; `ready/ready` cho task Full → `--reference ready-review`; `in_progress/implementing` khi `relevantPaths` chạm bề mặt quan sát được → `harnix-exercise`; `verifying/finishing` khi chưa có review → `harnix-review`. Mỗi gợi ý là một dòng cố định, không nêu đường dẫn máy, không thêm trường vào TaskRecord.
3. **must-load-reference-triggers (D).** Mỗi reference giá trị cao có đúng một dòng "MUST khi X" ở chỗ hành động trong SKILL.md liên quan (theo mẫu `dotnet-microservices`), gỡ khỏi danh sách đuôi. Danh sách xét: `harnix-plan` `ready-review` và `pre-ready-risk` (task Full), `harnix-implement` `discoveries` (phát hiện mới khi code) và `brownfield` (sửa code có sẵn), `harnix-verify` `evidence` (trước khi ghi evidence). Giữ trong trần token; test `skill-reference-audit` phải xanh.
4. **skill-usage-audit-script (E).** `scripts/audit-skill-usage.mjs`: chạy cục bộ do người dùng gọi, chỉ đọc transcript Claude Code của chính họ (`--projects <dir>`, `--limit N`), in một dòng JSON: số session, skill và reference đã nạp, skill bị cắt (so với độ dài thật), session sửa code không có preflight. Không mạng, không ghi file, không telemetry, không đường dẫn tuyệt đối trong đầu ra. Có test với transcript giả trong thư mục tạm.

## Ngoài phạm vi

Hook `PreToolUse` cho `Edit|Write` (phương án C), thay đổi hợp đồng hook, nâng trần token, tự chạy `harnix update --global` trên home thật.

## Thứ tự và phát hành

A → B → D → E. Mỗi member bump `2.41.0-dev.N`; member cuối đóng epic bằng `2.41.0` (`--fold-dev`). Review một lần trên toàn bộ diff sau member cuối.
