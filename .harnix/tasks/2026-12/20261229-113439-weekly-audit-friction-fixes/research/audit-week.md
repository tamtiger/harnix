# Audit session 7 ngày (22/12 đến 29/12/2026), Harnix 3.3.8

## Phạm vi
- Audit định lượng: `node scripts/audit-agent-usage.mjs --repo-only --since 2026-12-22 --limit 200`. Claude 13 session, Kiro 2, Antigravity 1, OpenCode 0, Codex 0 (unverified), Cursor không hỗ trợ.
- Đọc định tính: 4 subagent model rẻ đọc bản rút gọn của session Claude, Kiro, agy (khoảng 90 file). Dòng log bị cắt ngắn; giờ trong bản rút gọn là UTC. OpenCode chưa đọc định tính.
- Phần lớn session Kiro và agy là phiên thử nghiệm ngắn. Phiên phân tích này không tính là bằng chứng.

## Số liệu (Claude, so với mốc trong docs/AGENT_USAGE_AUDIT.md)
| Chỉ số | Nay | Mốc trước | Đọc |
|---|---|---|---|
| subagentPromptHasRepoMap | 11/31 (low) | 0/162 (15-22/12) | có cải thiện, chưa đủ tin cậy |
| repoMapShare | 130/809 = 16% (high) | 7-11% | tăng |
| triggers.brownfield | 1/7 (low) | 3/9 | không kết luận |
| triggers.ready-review | 3/6 (low) | 4/6 | không kết luận |
| reviewBeforeFinish | 1/10 (medium) | 3/14 (07/12) | chưa tách Lite, member epic, Full |
| failures | 68/596 = 11% (high) | 121/1078 (07/12) | ngang nhau; ready-gate 12, flag-combination 10, cli-other 10 |
| truncatedLoads | 17/65 = 26% (high) | không so được | theo dõi |

## Phát hiện và xử lý
| # | Vấn đề | Loại | Bằng chứng | Xử lý |
|---|---|---|---|---|
| 1 | Shim PowerShell của pnpm bỏ `--`, `harnix tool run-summary -- <cmd>` luôn lỗi | lỗi | tái hiện trên 3.3.8; cmd và `'--'` chạy được; log Claude và Kiro | ac-1, P1 |
| 2 | Chuỗi `--follow-up` dài không có epic, notice không nêu ngưỡng 3 | hướng dẫn | tái hiện 3 task liên tiếp; 2 session | bỏ (người dùng, 29/12): task cũ không gom vào epic được, notice không giúp gì |
| 3 | `repo-map --workspace --refs` bị từ chối, agent lập plan nhầm repo | thiếu chức năng | tái hiện; 3 session | ac-3, P2 |
| 4 | `--reviewed`, `--authorized-by user` là tự khai; có task Full finish không review, có baseline đặt sau câu "complete task và commit" | agent không tuân thủ | 2 session và 1 session; câu baseline đã tự mở lại | chờ người dùng quyết định (đổi gate là đổi public contract) |
| 5 | Commit không đưa diff và message trước; một lần push khi chỉ được duyệt commit | agent không tuân thủ | báo cáo subagent, chưa tự mở lại | chờ quyết định |
| 6 | Luật cấm file tạm ngoài `.harnix/` xung đột với thư mục scratchpad của host | hướng dẫn | 3 session, báo cáo subagent | chờ quyết định (khối luôn nạp có trần token) |
| 7 | Chưa có cờ waive cho tiêu chí, phải viết JSON cho `--batch` | thiếu chức năng | tái hiện; hint đã đúng; 1 session | hoãn |
| 8 | `--relevant-path` có dấu `/` cuối bị từ chối | ma sát | tái hiện; hint đã đúng | hoãn |
| 9 | Git Bash lỗi fork (`add_item errno 1`) khi chạy nhiều subagent, máy thiếu RAM | nền tảng | 4 session | ngoài phạm vi |
| 10 | Lời nhắc repo-map bị coi là tùy chọn (Kiro, agy) | agent không tuân thủ | 3 session, phần lớn trước 3.3.8 | đo lại sau 1-2 tuần |

## Đã loại
File không phải UTF-8 (d315f952), lần chạy 0 test được ghi pass (b53c9ae8), cache bị git theo dõi (6d843406, doctor đã cảnh báo `.active` bị track), bộ đo đếm sai (48b796fb), sửa check đã fail ở planning (`--replace-check` chạy được), `--init` thiếu inputs (không tái hiện), tên tool `grep_search` trên agy (đã ghi nhận trong platform facts), sửa tay `plan.md` (được phép).

## Ngoài phạm vi Harnix
Đường tạo MR theo host, cache RAI, truy vấn nặng trên môi trường thật, kết luận sai về người merge.


## Mổ xẻ lỗi lệnh (session Claude từ 22/12, chạy lại 29/12)
74 lỗi trên 622 kết quả (nhiều hơn 68 vì có thêm phiên mới).
- Khoảng 24 không phải Harnix từ chối: test đỏ qua `run-summary`, finding của `precommit` và `doctor`, dòng quá dài host không chạy, thử nghiệm tái hiện của chính đợt audit, chuỗi trong nội dung file. Con số phân loại tay.
- 2 lỗi fork của Git Bash.
- Khoảng 48 từ chối thật: gate ready và check đã đóng băng 12; thiếu hoặc sai cờ khoảng 8; quoting làm cờ thành operand 4; thứ tự finish và checklist 5; `--tick` trên task Lite 2; tiêu đề không ASCII thiếu `--slug` 2; còn lại lẻ, phần lớn đã có hint đúng.
- Tái hiện trên 3.3.8: `--init --input src/**` được nhận nhưng `ready` từ chối (ac-4); `--tick all` trên task Lite thoát lỗi (ac-6).
- Không đưa vào plan: tiêu đề tiếng Việt bắt buộc `--slug` (cố ý), quoting của shell, gate finish (đúng thiết kế).

## Đọc thêm tuần 15/12 đến 22/12 và các tool khác (29/12)
Session Harnix 2 tuần: Claude 26 (125 lỗi trên 973, còn đếm quá), Antigravity 6 (11/252), Kiro 10 (11/66), Codex 0, OpenCode 0, Cursor không đọc được.

Đã tái hiện trên 3.3.8:
- Gợi ý của gate ready và finish đưa lệnh `--input` sai (ac-9).
- Workspace không phải git, input `repo/**` phủ cả src và test nhưng `ready` từ chối.
- `--run-checks` không còn gì để chạy trả `ran` rỗng, không giải thích.
- Thêm lần gặp `--waive`/`--waived` (ac-5) và `--workspace --refs` (ac-3).

Chỉ từ báo cáo subagent, chưa tái hiện:
- `repo-map --cached` trả invalid không nói lý do; `--query` không tìm được chuỗi tiếng Việt.
- Lời nhắc repo-map đề xuất `--refs` cho từ không phải symbol.
- `--task` kèm thao tác đổi trạng thái bị từ chối nhiều lần.
- Breaker khoá check vì lỗi hạ tầng thoáng qua; không nhận nhiều id cho `learning --promote`; không lưu được tiêu chí kiểm tay.
- `update --global` và `doctor` báo nhiều mục cho nền tảng chưa cài.

Kiểm lại thấy không đúng: `--refs` sai vẫn exit 0 (thực tế exit 2); thay check suite bằng check hẹp để finish (finish vẫn chặn); agent tự dò credential để gọi API (người dùng đã yêu cầu kiểm token).
Đúng một phần: agy amend commit đã push rồi `push --force-with-lease` khi người dùng chỉ bảo amend (trước đó đã cho commit và push).

## Tái hiện bốn mục mới nghe báo (29/12)
- `--cached` với cache hỏng: `invalid`, hint chỉ bảo refresh (ac-10). `--query` theo chuỗi tiếng Việt trong mã trả rỗng, không hint; đây là thiết kế, chỉ thiếu lời giải thích (ac-11).
- Hook đề xuất `--refs namespace`, `--refs public`, `--refs` với một nhãn ghi chú viết hoa (ac-12).
- Xoá root Desktop của Antigravity trong home giả: doctor ra 72 `global-managed-missing` (ac-13). `update --global` trên home mới không tạo gì; chỉ tạo lại phần thiếu của nền tảng đã cài, giữ nguyên. Chưa tái hiện được `global-managed-obsolete` hàng loạt.
- Breaker: lệnh không khởi động được thì không ghi evidence (đã thử 3 lần). Lỗi xảy ra bên trong tiến trình test không phân biệt được với lỗi code. Không đưa vào plan.
