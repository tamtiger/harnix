# Research: danh sách công cụ cho `harnix tool`

Ngày: 2026-12-11. Mục tiêu: chọn bộ công cụ dựng sẵn tối thiểu mà agent hay phải tự viết lại. Báo cáo của subagent chỉ là giả thuyết; các mục dùng để quyết định đã được mở file xác nhận khi ghi chú "đã xác nhận".

## 1. Lịch sử và sửa sai

Vòng đầu chỉ quét manifest và `scripts/` ở độ sâu 3 trong `D:\MyProject`, bỏ sót ba kho tool thật mà người dùng chỉ ra sau đó và chỉ research bài viết trên web. Danh sách ba tool đầu tiên (`secrets`, `lockfile`, `bundle-size`) dựa trên sự trùng lặp script giữa các repo và đã bị thay. Nguồn dùng cho kết luận hiện tại: ba kho tool của người dùng, plugin phổ biến trên internet, plugin đã cài cục bộ.

## 2. Kho tool của người dùng (đọc trực tiếp bởi subagent, danh mục file đã xác nhận)

- `D:\xampp\htdocs\his\tools\dev` (7 file mã và README): `his-db.php`, `his-api.php`, `his-browser.js`, `his-migrate-rehearse.php`, `his-print-verify.js`, `his-precommit.sh`, `_lib.php`. Chủ yếu gắn với HIS; `his-precommit.sh` và bộ lint SQL của `his-migrate-rehearse.php` dùng chung được sau khi bỏ phần gắn cứng.
- `D:\MyProject\retails\tools` (9 tool, 13 test): `browser.mjs` là CLI Playwright tổng quát (profile đăng nhập, che dữ liệu nhạy cảm, có test; header ghi là bản tổng quát của `his-browser.js`), `check.mjs` (bộ chạy bước kiểm tra), `e2e-all.mjs`, `sources.mjs`, `endpoint-map.mjs`, `error-catalog.mjs`, `logcenter.mjs`, `investigate.mjs`, `ops-status.mjs`. Nhiều tool import `../lib/` hoặc `../tracer/` nằm ngoài thư mục `tools/`, nên không chạy độc lập.
- `D:\MyProject\trading-learning-os\tools`: `docmd` (chuyển docx, xlsx, epub, pdf sang Markdown kèm manifest và tìm kiếm; OCR tiếng Việt nặng, cần Python và nhiều thư viện), các script `checks/` (phần lớn gắn với miền), `research/`, `spike_*`.

## 3. Plugin phổ biến trên internet

Hầu hết bài "top plugin" là listicle của hãng, xếp hạng mâu thuẫn nhau; chỉ lấy những gì lặp lại ở nhiều nguồn độc lập.

- Skill quy trình (Superpowers, bộ Matt Pocock, Conductor): đã có tương đương trong `harnix-*`.
- Trình duyệt (Playwright, Chrome DevTools): lặp ở Claude, Codex, Gemini/Antigravity; chrome-devtools-mcp là Apache-2.0 nhưng cần Chrome và mạng.
- Tra cứu tài liệu và web (Context7, Firecrawl, GitHub): MCP hoặc cần mạng, trái ranh giới Harnix; chỉ làm hướng dẫn.
- Guard chặn lệnh phá hoại trước khi chạy: lặp ở 3 bộ trở lên (ag-kit `validate-tool-call.mjs` MIT, addyosmani/agent-skills MIT, CC Safety Net, Boffin; hai cái sau chưa rõ giấy phép).
- Kiểm tra `SKILL.md` và routing: lặp ở 3 bộ nhưng Harnix đã có.
- Plugin hạ tầng riêng từng nền tảng (notifier, memory, pty): không tổng quát hóa được.

Giấy phép (xác nhận bằng `LICENSE.txt` thô, một phần qua bản tóm tắt nên cần tải lại trước khi chép): `docx`, `pdf`, `pptx`, `xlsx`, `webapp-testing` của anthropics/skills đều Apache-2.0; ag-kit, addyosmani/agent-skills, kirollosatef/skills MIT; agentskills Apache-2.0; `skill-creator`, `mcp-builder` và nhiều plugin khác chưa xác nhận.

Tool đáng lấy: `webapp-testing/scripts/with_server.py` (Apache-2.0): khởi động server, chờ cổng, chạy lệnh, dọn dẹp; chỉ dùng thư viện chuẩn.

## 4. Plugin đã cài cục bộ

Có Postman 2.5.0 (Claude, Apache-2.0), plugin Codex đi kèm (nhiều script Office và trình duyệt, giấy phép chưa kiểm), `science` của Antigravity (Apache-2.0, các client API khoa học). Giá trị chủ yếu là mẫu thiết kế (lớp tiến trình inject được, chọn định dạng hook theo nền tảng), không phải tool để đóng gói. Phát hiện phụ: `~/.config/opencode/opencode.jsonc` đặt `"permission": {"*": "allow"}`, cấp mọi quyền cho OpenCode.

## 5. Đối chiếu với transcript agent

`node scripts/audit-agent-usage.mjs --repeats` (chỉ Claude Code và Antigravity có dữ liệu): các khuôn lặp là lệnh chung (`git`, `python <arg>` 14 session, `node <arg>` 14 session, `mkdir`, `rm`). Bộ đo chỉ giữ ba từ đầu nên không biết script ad hoc làm gì. Không khuôn nào trùng với tool nào ở trên; giá trị thực của `harnix tool` chưa được chứng minh bằng hành vi agent (rủi ro r1).

## 6. Kết luận: danh sách v1

| Tool | Loại | Nguồn | Ghi chú |
| --- | --- | --- | --- |
| `precommit` | builtin (TypeScript, chỉ đọc) | `his-precommit.sh`, `check.mjs`, `scan-secrets.mjs`, `scan-lockfile.mjs` | gộp dấu xung đột merge, secret, nguồn lockfile |
| `guard` | builtin | mẫu ag-kit (MIT) | chỉ phân loại lệnh, không thực thi |
| `with-server` | builtin (bật tiến trình con) | `with_server.py` (Apache-2.0) | luôn dọn server |
| `browser` | script `.mjs` kèm package | `retails/tools/browser.mjs` | cần playwright ngoài; thiếu thì báo lỗi kèm hint |
| `e2e-all` | script `.mjs` kèm package | `retails/tools/e2e-all.mjs` | |

Để sau v1: `docmd`, xlsx recalc, chuyển pdf/docx, `diff-pack`, `env-check`, `line-endings`, `json-get`, `bundle-size`.

## 7. Chưa xác minh

- Chưa đọc thân phần lớn script nguồn; trước khi chuyển phải đọc file thô.
- Giấy phép của `skill-creator`, `mcp-builder`, các plugin Codex đi kèm chưa kiểm.
- Chưa biết `retails/lib/` và `retails/tracer/` mà `browser.mjs`, `check.mjs`, `e2e-all.mjs` import cần những gì; kích thước công việc tách chúng là ước lượng.
- Hook của Antigravity có chạy ở IDE hay không: một bài diễn đàn báo không chạy, chưa xác nhận.
