# Harnix so với các tool tương tự: điểm yếu, khảo sát, lựa chọn

Cửa sổ đo 27/11 đến 27/12/2026. Repo khác chỉ được tính gộp. Danh sách điểm yếu dưới đây được chốt trước khi mở trang của tool khác.

## 1. Điểm yếu của Harnix

Nguồn: transcript Claude Code trên máy (40 phiên có dùng `harnix workflow`, 10 repo, 278 task hoàn tất), `audit-agent-usage`, hồ sơ 88 task của repo này, và tái hiện trên 3.2.2. "Lệnh" là lời gọi công cụ có trường `command`.

| Mã | Điểm yếu | Bằng chứng | Mức | Thuộc về |
|---|---|---|---|---|
| W1 | Ghi trạng thái tốn công | 15,8 lần ghi workflow mỗi task hoàn tất; `harnix` chiếm 24% số lời gọi và 27% lượng chữ của lệnh. Ở repo khác là 14,7 lần và 23% | Cao | Harnix |
| W2 | Sau khi context bị nén, hook không gửi lại khối task | Tái hiện: cùng `session_id`, lần hai trở đi in 0 ký tự. 132 lần nén sau khi đã có khối context: 80 lần khối đó xuất hiện lại về sau, 52 lần không. Agent tự hỏi lại trạng thái trong 8 lệnh kế tiếp ở 59/134 lần | Cao | Harnix |
| W3 | Learning gần như không học được | 552 ghi chú: 551 `draft`, 1 `candidate`, 1 ghi chú có hơn một task nguồn; chỉ 5 luật từng được duyệt | Cao | Harnix |
| W4 | Bỏ qua review trước khi finish | 12/40 phiên có finish đã nạp review; từ v3 là 2/9. Chỉ là lời nhắc, không để lại dấu vết trong task (0/88 task có finding) | Trung bình | Harnix, model |
| W5 | Lệnh `harnix` hay lỗi, v3 chưa giảm | 11% lệnh lỗi (436/3.973), từ 24/12 là 11,3% (116/1.023). Nhiều nhất: check chưa khai báo, tiêu chí chưa có, `--add-criterion` thiếu `--check` | Trung bình | Harnix |
| W6 | Bề mặt quá rộng | 29/55 reference chưa được mở lần nào; 4/14 skill không được nạp; 2 cờ workflow 0 lần dùng, 5 cờ dưới 10 lần; `context-report`, `upgrade` 0 lần | Trung bình | Harnix |
| W7 | Không đo được ngoài Claude Code và Antigravity | audit không có số cho Kiro, OpenCode, Codex, Cursor | Thấp | Harnix |

Giới hạn: W2 đếm theo sự xuất hiện của khối, không chứng minh agent làm sai vì thiếu nó. Số của W6 không có nghĩa là nội dung vô ích, vì có skill hiếm khi cần. W1 gồm cả lần ghi bị từ chối.

**Đang tốt, giữ nguyên:** bằng chứng gắn với digest của input; dừng ở `ready` với task Full; `replan` chỉ 0,26 lần mỗi task; tool và research được agent tự dùng 26/27 và 25/27 sau 3.2.1; gọi thừa 0/18.

### Đính chính ngày 2026-12-27

Đếm lại sau khi khảo sát, vì ba phép đo đầu sai. Bảng trên giữ nguyên để thấy chỗ đã sửa.

- **W1 bị nói quá.** Số cũ đếm cờ, và đếm nhầm cả lệnh `cd` vào thư mục harnix. Đếm đúng ở repo khác (252 task): 10,3 lời gọi `harnix` mỗi task, trong đó 7,0 là `workflow`; `harnix` có mặt trong 22,4% lời gọi shell. Lệnh kết thúc gộp đã được dùng ở 250/296 lần. Phần tránh được là lời gọi `verifying/verifying` riêng (1,13 lần mỗi task), vì lệnh gộp tự làm bước đó. Mức: trung bình.
- **W2 chỉ tính lúc còn task dở dang:** 77 lần nén. 52 lần khối được gửi lại về sau, 25 lần không. Agent tự hỏi lại trạng thái trong 8 lệnh kế tiếp ở 35 lần. Mức: cao.
- **W3:** không dùng lập luận "không cặp nào giống nhau từ 0,6", vì mã đã gộp sẵn các cặp đó. Bằng chứng còn lại: 1/552 ghi chú có hơn một task nguồn; chỉ 16 cặp giống nhau từ 0,4 đến 0,6 nên hạ ngưỡng không giúp nhiều; đọc 36 ghi chú ngẫu nhiên thì khoảng 5 dùng lại được cho task khác (tôi tự chấm); 5 luật đã duyệt cũng là quyết định riêng của một task.
- **W4 đúng nhưng số khác:** task Full đơn lẻ có review 10/35, task Lite đơn lẻ 7/129, epic 8/26. Chỉ nhận ra review qua việc nạp skill hoặc giao subagent, nên review viết thẳng trong chat bị bỏ sót.
- **W5:** trong 315 lỗi phân loại được, 240 là sai cú pháp, cờ hoặc id, 75 là cổng từ chối có chủ ý. "v3 chưa giảm" là kết luận yếu vì từ 24/12 chỉ có 4 phiên sửa mã.
- **W7:** phần lớn phiên Kiro là phiên thử với repo tạm đã xóa, nên chưa đủ căn cứ nói script audit sai.

## 2. Các tool khác có gì

Truy cập ngày 2026-12-27. "Đã mở" là tôi tự đọc nguồn gốc; các dòng khác do subagent đọc, trích qua bản tóm tắt của công cụ tải trang.

| Tool, phiên bản | Tính năng đáng chú ý | Cơ chế | So với Harnix |
|---|---|---|---|
| [Superpowers](https://github.com/obra/superpowers) 7.1.0 (2026-12-12, MIT) | Nạp lại hướng dẫn sau khi nén context | Hook `SessionStart`, matcher `startup\|clear\|compact` ([hooks.json](https://raw.githubusercontent.com/obra/superpowers/main/hooks/hooks.json), đã mở) | **Chưa có** |
| [ECC](https://github.com/affaan-m/ECC) 2.2.3 (2026-10-01, MIT) | Tự học "instinct" có điểm tin cậy; nhờ model hãng khác review | Hook ghi và nạp; lệnh `/prune`, `/evolve` | Có nhưng yếu; phần nạp tự động bị chính người dùng than phiền |
| [Trellis](https://github.com/mindfold-ai/Trellis) (đẩy mã lần cuối 2026-09-29, AGPL-3.0) | Đưa bài học vào spec lúc kết thúc | Lệnh `trellis-update-spec` | Đã có (`harnix learning --promote`) |
| [Claude Code Harness](https://github.com/Chachamaru127/claude-code-harness) 5.16.0 (2026-10-15, MIT) | Người review tách khỏi người làm; chặn lệnh nguy hiểm | Lệnh và hook | Đã có `harnix-review`, `guard`; không bắt buộc |
| [Spec Kit](https://github.com/github/spec-kit) 1.5.1 (2026-12-15, MIT) | Lặp implement và converge tới khi khớp spec | Skill | Đã hoãn từ trước, không có bằng chứng mới |
| [OpenSpec](https://github.com/Fission-AI/OpenSpec) 2.4.2 (2026-12-21, MIT) | Lưu trữ thay đổi vào spec chung; cắt skill Explore từ 3.300 xuống 1.400 từ ([bản phát hành](https://github.com/Fission-AI/OpenSpec/releases/latest), đã mở) | Skill, CLI | Spec chung: đã hoãn. Cắt hướng dẫn: nên theo |
| [BMAD](https://github.com/bmad-code-org/BMAD-METHOD) 7.3.0 (2026-12-23, MIT) | Đường nhanh cho việc nhỏ | Skill | Đã có (Bypass, Lite) |
| [GSD Core](https://github.com/open-gsd/gsd-core) 1.26.0 (2026-12-26, MIT) | Mỗi bước chạy trong subagent có context sạch | Subagent, `STATE.md` | Có phần thu thập; phần viết mã giữ ở model chính theo quyết định của người dùng |
| [Beads](https://github.com/gastownhall/beads) 1.4.2 (2026-12-21, MIT) | [`bd prime`](https://beads.gascity.com/cli-reference/prime.md) in lại quy trình cho hook đầu phiên; đồ thị việc phụ thuộc | CLI, cơ sở dữ liệu Dolt | Phần in lại sau khi nén: chưa có. Đồ thị: `--follow-up` và epic là đủ |
| [Task Master](https://github.com/eyaltoledano/claude-task-master) 0.43.1 (2026-03-31, MIT kèm Commons Clause) | Chia task qua MCP | MCP, 36 tool khoảng 21.000 token theo README | Chủ động không làm (MCP mặc định) |
| [Agent OS](https://github.com/buildermethods/agent-os) 3.0.0 (2026-01-20, MIT) | Rút chuẩn viết mã từ repo | Lệnh | Đã có guide và `learning --suggest-rules` |

**Tính năng có sẵn trong agent, đã mở tài liệu:**

- Claude Code có `SessionStart` với lý do `compact`, và đưa stdout vào context ([hooks](https://code.claude.com/docs/en/hooks)). `CLAUDE.md` tự nạp lại sau khi nén ([memory](https://code.claude.com/docs/en/memory)), nên chỉ phần do hook đưa vào mới mất.
- Codex cũng có `SessionStart` với `compact` và giao nội dung ngay cho lượt kế tiếp ([hooks](https://learn.chatgpt.com/docs/hooks)).
- Kiro có `PostCompact` từ CLI 3.1.0, nội dung được thêm vào hội thoại ([hook types](https://kiro.dev/docs/hooks/types/)).
- Trang hook của Antigravity không liệt kê sự kiện sau khi nén ([hooks](https://antigravity.google/docs/hooks)).
- OpenCode, Cursor: không kiểm được trên trang chính thức.

**Bằng chứng nghiên cứu, đã mở phần tóm tắt:**

- File context cho repo không làm tăng tỷ lệ hoàn thành nói chung và tăng chi phí hơn 20% ([arXiv 2602.11988](https://arxiv.org/abs/2602.11988)). Ủng hộ việc cắt bớt; bài này không đo nội dung hook.
- Người kiểm tra ở context sạch tìm được nhiều lỗi cài sẵn hơn test của người viết (46 lỗi, p = 0,006); model hãng khác không thêm lợi ích ([arXiv 2610.28667](https://arxiv.org/abs/2610.28667)). Mẫu nhỏ, và chương trình được kiểm vốn đã đúng.
- Anthropic: agent thường chấm bài của chính nó quá tốt; họ bỏ từng phần của harness để xem phần nào thật sự cần ([bài viết](https://www.anthropic.com/engineering/harness-design-long-running-apps)). Tự báo cáo.
- ACE cập nhật bài học tăng dần, báo +10,6% cho agent ([arXiv 2510.04618](https://arxiv.org/abs/2510.04618)). Đây là bằng chứng ngược cho việc cắt learning, nhưng ACE chọn bài học bằng kết quả chạy thật; Harnix chép lại quyết định.
- Một người dùng ECC sau 10 ngày: khoảng 260 instinct, chừng một phần tư là mới và có ích; điểm tin cậy đo số lần lặp chứ không đo kết quả; họ chuyển sang chỉ nạp mục người đã duyệt ([issue 4286](https://github.com/affaan-m/ECC/issues/4286), đã mở). Một trường hợp.

## 3. Lựa chọn

**Làm 1: gửi lại khối task sau khi nén context (W2), Claude Code.** Học ý tưởng từ Superpowers và Beads, tự viết lại. Đã thử bằng phiên thật với hook mẫu: sau `/compact`, model đọc lại đúng mã do hook in ra. Có thể sai nếu agent vốn đã khôi phục đủ từ bản tóm tắt; 35/77 lần tự hỏi lại cho thấy không phải lúc nào cũng vậy.

**Làm 2: bớt nghi thức và nhiễu (W1, W3, W4).** Chủ yếu là bỏ bớt: dạy một lệnh kết thúc duy nhất, bỏ yêu cầu review riêng với task Lite, không đưa ghi chú nháp vào context.

| Hoãn hoặc bác | Lý do | Xem lại khi |
|---|---|---|
| Nạp lại sau khi nén trên Kiro | Đã thử: file hook có `PostCompact` vẫn nạp được, nhưng nén ở chế độ không tương tác không kích hoạt nó | Thử được trong phiên Kiro tương tác |
| Như trên, cho Codex | Phải duyệt lại hook trong `/hooks`; người dùng nói chưa cần Codex | Người dùng bắt đầu dùng Codex |
| Cổng bắt buộc review trước finish | Cách đếm review còn sót; đổi hợp đồng | Tỷ lệ ở task Full vẫn dưới một nửa sau Làm 2 |
| Giảm lỗi cú pháp lệnh (W5) | Chưa rõ nguyên nhân của hai lỗi nhiều nhất | Có phân tích nguyên nhân |
| Xóa 29 reference chưa được mở (W6) | 30 ngày và hai nền tảng là quá ít để kết luận | 90 ngày vẫn 0 lần |
| Task Lite đi thẳng từ `planning` sang `in_progress` | Đụng bảng chuyển trạng thái đã đóng băng để tiết kiệm một lời gọi | Người dùng muốn |
| Học tự động kiểu instinct | Tự củng cố điều sai | Có tín hiệu kết quả, không chỉ số lần lặp |
| Review bằng model hãng khác | Nghiên cứu không thấy thêm lợi ích | Có bằng chứng mới |
| Đồ thị phụ thuộc, MCP, daemon, spec chung | Ngoài ranh giới sản phẩm hoặc đã hoãn | Như các quyết định cũ |

## 4. Đo hiệu quả

- **Trước:** 25/77 lần nén không được gửi lại khối task; 1,13 lời gọi `verifying/verifying` riêng mỗi task; mỗi lần `--preflight` in tới 5 ghi chú nháp.
- **Sau:** mỗi task có phép thử phiên thật nêu trong plan. Sau 30 ngày đếm lại cùng cách ở mục 1.
