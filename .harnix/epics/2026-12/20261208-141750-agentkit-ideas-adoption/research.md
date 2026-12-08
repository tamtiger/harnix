# Nghiên cứu: ý tưởng chọn lọc từ AgentKit cho Harnix

Ngày: 2026-12-08. Phạm vi: bộ AgentKit cài ở thư mục người dùng (khoảng 105 skill `ak-*`, 22 hook cùng thư viện, các lệnh `ak`, 77 agent, nhóm skill/lệnh kiểu ECC). Đây là nghiên cứu chỉ đọc, không chạy hook hay lệnh `ak` nào ngoài `--help`.

## Độ tin cậy

- Nguồn thu thập là báo cáo của subagent (haiku cho lượt đầu, sonnet cho lượt đọc sâu). Tác giả kế hoạch chưa tự kiểm từng trích dẫn; mỗi member phải kiểm lại nguồn trước khi chép một quy tắc.
- Cơ chế instinct (learn, evolve, promote) nằm trong gói npm `ecc-universal`, không chạy được trên máy này; suy giảm điểm tin cậy theo tuần chỉ có trong tài liệu, không có trong mã.
- Chưa đọc hết: `policy.yaml`, `test-impact.json`, một phần lexer shell của context-firewall, điều kiện từng check của `harness-audit`, nhiều skill miền.
- Đã kiểm chứng trực tiếp trên mã Harnix (scout): breaker chỉ so chuỗi kết quả và `inputDigest`; hook Claude hiện là một chuỗi lệnh `harnix context --platform claude`, không có `shell` hay `args`; không có xử lý SessionStart.
- Đã kiểm chứng trên docs Claude Code (Context7): trên Windows dạng exec (`args`) cần `command` là tệp thực thi thật, shim `.cmd` như `harnix` không chạy được nếu không có shell; trường `shell` nhận `bash` hoặc `powershell`.

## Bảng ánh xạ: mục -> member

| Member | Mục | Nội dung ngắn | Nguồn |
| --- | --- | --- | --- |
| M1 skill | 1.1 | Cổng 4 câu trước khi báo finding; HIGH/CRITICAL cần đoạn mã, kịch bản, lý do guard không chặn; không finding là hợp lệ | code-reviewer |
| M1 | 1.2, 1.3 | Finding thiếu `file:line` bị loại; danh sách không báo; một dòng lỗi, một dòng sửa | ak-plan, ak-code-review |
| M1 | 1.4, 1.5 | Danh mục "AI slop" (cấu trúc, vi mô, quy trình) và hai lăng kính: lỗi bị nuốt, comment sai | ak-review-pr, silent-failure-hunter, comment-analyzer |
| M1 | 1.6-1.8 | EXTRA/WARN khi đối chiếu spec; reviewer mới mỗi vòng, tiêu chí PASS/FAIL; chống dễ dãi; gom câu hỏi làm rõ | ak-code-review, santa-loop, gan-evaluator |
| M1 | 2.1, 2.2, 2.6 | Cổng nguyên nhân gốc 6 mục; chứng minh hồi quy bằng revert; timeout là chưa xác minh | ak-fix, ak-debug, ak-test |
| M1 | 2.3, 2.4 | Số người gọi phải liệt kê; con số đo kết luận `inconclusive` không phải pass | ak-plan, ak-test |
| M1 | 3.1-3.8 | Mẫu "Patterns to Mirror" và "NOT Building"; phân loại 5 kết quả trước plan; Done means quan sát được; điều kiện dừng đóng; gom điều kiện đầu vào; bảng chọn phương án; fallback không tương tác; ghi "đã thất bại và vì sao"; nhắc xác nhận lại phê duyệt sau compaction; đọc cửa sổ thay vì cả file | nhiều skill |
| M2 hook | 5.1 | Hook Claude không phụ thuộc Git Bash trên Windows | docs Claude Code |
| M3 advisory | 5.5, 5.3, 3.3 | Advisory cỡ diff khi finish; lý do khi advisory bị bỏ qua; từ mơ hồ trong tiêu chí | simplify-gate, precompact-capture, ak-advise |
| M4 learning | 4.1, 4.2 | Vùng chồng lấn khi promote (Save/Improve/Absorb/Drop); lọc nội dung suy ra được | learn-eval, harness-creator |
| M4 | 4.3, 4.7 | Bộ đếm ủng hộ/mâu thuẫn; doctor báo luật đã promote bị mâu thuẫn | continuous-learning-v2, ak policy |
| M5 suggestions | 4.4-4.6 | `learning --suggest-rules` từ lịch sử git, gợi ý skill từ ≥3 luật, co-change | ak-docs, evolve, skill-create |
| M6 doctor | 5.6, 5.7 | `doctor --score` xác định; provenance trong manifest | harness-audit, install-manifest |

## Đã bỏ hoặc đổi dạng (và lý do)

- Chuẩn hoá chữ ký lỗi cho breaker (2.5): bỏ. Breaker của Harnix không so exit code hay nội dung tóm tắt, chỉ so chuỗi kết quả và `inputDigest`, nên chuẩn hoá số trong thông báo lỗi không có gì để cải thiện.
- Hook SessionStart khôi phục sau compaction (5.2): đổi thành một dòng trong `harnix-verify --reference task-state`. Hook `UserPromptSubmit` đã nạp lại phần đầu task ở mỗi prompt, nên chỉ còn câu nhắc "xác nhận lại phê duyệt đang treo" là mới; thêm hook SessionStart sẽ mở rộng bề mặt ghi vào thư mục người dùng.
- Mở rộng hook PreToolUse với ngưỡng kích thước và glob rộng (5.4): đổi thành dòng "tìm trước, đọc theo cửa sổ" trong `harnix-implement --reference brownfield`. Gợi ý tĩnh hiện không đọc trạng thái hay `stat` file và chỉ khớp `Grep|Bash|PowerShell|Task|Agent`.
- Giữ nguyên ranh giới: không daemon (`ak watch`, `host watch`), không mạng, không hook chặn hoặc ghi lại input, không vault hay pin binary, không tự merge, không kho phiên toàn cục, không `--ultra` (chính kit thừa nhận biên thấp nghĩa là rẻ hơn 5 lần vẫn đủ).
- Rủi ro của chính kit (không đưa vào Harnix): `subagent-init` đưa passphrase vào ngữ cảnh subagent; `usage-quota-cache-refresh` gửi token OAuth ra ngoài; `refresh-rai-token` chạy PowerShell với `ExecutionPolicy Bypass` và ghi token vào `~/.claude.json`.

## Quyết định thiết kế

- Hook (M2): ưu tiên `shell: "powershell"` chỉ trên win32 thay vì dạng exec `node` + đường dẫn tuyệt đối. Lý do: shim `.cmd` không chạy được ở dạng exec; đường dẫn tuyệt đối lộ đường dẫn máy trong đầu ra `setup --dry-run` và cũ đi khi gói được cập nhật hoặc di chuyển. PowerShell phân giải `harnix.cmd` qua PATHEXT. Bản Claude Code cũ bỏ qua trường lạ nên mất tính năng một cách êm. Mốc phiên bản tối thiểu của trường `shell` chưa tìm thấy ở nguồn chính; member phải nêu rõ điều chưa xác minh, không đoán.
- Advisory chỉ thông tin (không đổi `valid`, exit code, TaskRecord), mỗi cái ở một module riêng vì `transition-advisories.ts` đã sát trần 300 dòng và độ phức tạp 20.
- Learning: mọi trường mới là tùy chọn, bản ghi cũ đọc như cũ; không tự xoá hay tự promote gì; chỉ gợi ý.
- Trần token (`token-budgets.json`) chỉ được hạ: mỗi dòng thêm vào reference phải đi kèm việc cắt chữ yếu hơn; không nâng trần để qua test.
- Phiên bản: các member không cuối bump `2.43.0-dev.N` (N tăng dần); member cuối của thứ tự chạy đóng epic bằng `2.43.0` với `--fold-dev`.

## Rủi ro chung

- Epic có 4 member Full (trong ngưỡng mặc định 2 đến 4). Bản đầu tách 6 member Lite theo nhóm ý tưởng, trái hướng dẫn gộp member cùng module và cùng check; đã gộp: advisory cùng sửa công cụ epic (1), skill (2), learning gồm cả khai thác lịch sử git (3), hook Claude cùng doctor score và provenance (4). Hai member thừa đã hủy.
- Lỗ hổng công cụ khiến epic toàn Lite (đã xác minh trong mã): --init-epic không có --mode nên mọi member là Lite; --save chỉ sửa task đang active nên không đổi được chế độ task khác; cảnh báo gộp chỉ chạy ở eady/ready và còn nhắc gộp sai khi các member Full cùng dùng check-suite. Member 1 sửa cả ba (--mode, --set-mode, cảnh báo lúc tạo và bỏ qua check-suite).
- Nếu người dùng bỏ member 4 (hook, doctor score), hủy nó và đặt lại --epic-order để member cuối còn lại đóng epic bằng 2.43.0 --fold-dev.
