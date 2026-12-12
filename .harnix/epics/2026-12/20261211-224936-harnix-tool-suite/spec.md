# Spec: harnix tool (hợp đồng chung của Epic)

Tài liệu này giữ hợp đồng dùng chung cho 13 tool và 4 member; mỗi member chỉ nhắc lại phần của mình. Lý do chọn tool nằm ở `research.md` (nguồn: kho tool của người dùng, plugin công khai, suy luận về độ hữu ích; chưa có số đo tần suất từ transcript agent).

## 1. Hình dạng lệnh

- `harnix tool` không tham số: một dòng JSON `{ ok: true, tools: [{ name, kind, summary, requires, args }] }`. `kind` là `builtin` (TypeScript trong package) hoặc `script` (`.mjs` kèm package). `requires` liệt kê phụ thuộc ngoài (ví dụ `playwright`); rỗng nếu không có.
- `harnix tool <tên> [đối số]` chạy một tool; `harnix tool <tên> --help` in đối số của tool đó; tên lạ trả lỗi `{ ok: false, error: { exitCode, message, hint } }` với `hint` là tên gần nhất hoặc danh sách tên hợp lệ.
- Kết quả của tool là một dòng JSON `{ ok, tool, ... }`. `ok: false` vì tool phát hiện vấn đề (precommit có finding, guard deny, env-check thiếu khóa) kèm mã thoát 1, theo cách `doctor` làm; lỗi dùng sai (đối số, tool lạ, thiếu phụ thuộc) dùng hợp đồng lỗi chung. Đối chiếu với hành vi `doctor` khi triển khai và ghi lại chỗ khác.
- Chạy được ở thư mục chưa init Harnix; khi có `.harnix/config.yaml` ở tổ tiên thì không đọc trạng thái task.

## 2. Ranh giới (nới có hạn chế, quyết định của người dùng 2026-12-11)

- Chỉ `src/utils/tool-process.ts` bật tiến trình con cho `harnix tool`: executable cộng mảng đối số, không shell, có giới hạn thời gian và dung lượng output, tìm executable theo logic của `check-runner`. `src/core/tools` nhận bộ chạy này qua injection và không import `node:child_process`, `node:net` hay `fetch`.
- Tool kiểu `script` chỉ chạy script có sẵn trong package (`dist/tools/*.mjs`) bằng `process.execPath`. Phụ thuộc ngoài do người dùng tự cài; thiếu thì lỗi JSON kèm hint, không cài giúp.
- Tool nhận đường dẫn chỉ đọc trong thư mục làm việc (từ chối traversal, symlink hoặc junction thoát ra). Chỉ ghi vào thư mục làm việc và chỉ ở tool có nói rõ (`run-summary` ghi log che secret, `browser` ghi profile).
- Không mạng ngầm, không cài đặt, không telemetry, không ghi `~/.harnix` hay cấu hình toàn cục. Tool nào cần mạng (`browser` mở URL do người dùng đưa) phải ghi rõ trong `summary` và chỉ chạy khi người dùng gọi.
- Không in giá trị secret, đường dẫn tuyệt đối của máy hay nội dung nhạy cảm trong kết quả và lỗi.

## 3. Danh mục 13 tool

| Tool | Member | Kiểu | Hợp đồng ngắn | Nguồn |
| --- | --- | --- | --- | --- |
| `precommit` | 2 | builtin | Bước chỉ đọc: dấu xung đột merge, secret (mẫu có tiền tố nhà cung cấp, không in giá trị), nguồn lockfile ngoài registry; JSON từng bước kèm file:line | `his-precommit.sh`, `scan-secrets.mjs`, `scan-lockfile.mjs`, bảng mẫu của `key_scan.py` (Apache-2.0) |
| `guard` | 2 | builtin | `--command "<lệnh>"` hoặc `--kind sql --command "<sql>"`: allow hoặc deny kèm tên rule, không thực thi | `hookify/rule_engine.py` (Apache-2.0), ag-kit (MIT) |
| `env-check` | 2 | builtin | So `.env` với `.env.example`: khóa thiếu, thừa, rỗng; không in giá trị | tự viết |
| `text-check` | 2 | builtin | Phát hiện mojibake, U+FFFD, BOM, trộn CRLF/LF, ký tự điều khiển; chỉ đọc | tái dùng `text-integrity.ts` |
| `redact` | 2 | builtin | Che secret, đường dẫn máy, token trong stdin hoặc file; đếm theo loại | tái dùng logic che của `check-log` và `run-check` |
| `run-summary` | 3 | builtin (tiến trình) | `-- <exe> [args]`: mã thoát, thời gian, dòng lỗi, đuôi output, `logPath` của log đã che | tái dùng `check-runner` |
| `with-server` | 3 | builtin (tiến trình) | Khởi động server, chờ cổng, chạy lệnh, luôn dọn server; mã thoát là của lệnh | `with_server.py` (Apache-2.0) |
| `port-who` | 3 | builtin (tiến trình) | Tiến trình nào giữ một cổng; chỉ đọc, không kết thúc tiến trình | tự viết |
| `browser` | 3 | script | `login`, `text`, `shot`, `eval` qua Playwright; che dữ liệu nhạy cảm; thiếu playwright thì báo | `retails/tools/browser.mjs` |
| `e2e-all` | 3 | script | Chạy mọi script e2e trong một thư mục qua `browser`, tóm tắt pass/fail | `retails/tools/e2e-all.mjs` |
| `peek` | 4 | builtin | JSON, NDJSON, CSV, log lớn: cấu trúc, số dòng, vài mẫu, khóa phổ biến, cắt gọn | tự viết |
| `office-text` | 4 | builtin | `.docx` và `.xlsx` ra Markdown hoặc văn bản bằng `node:zlib`, giới hạn kích thước giải nén | tự viết; tham khảo `docmd` |
| `session-report` | 4 | builtin | Báo cáo dùng agent theo nền tảng Harnix hỗ trợ; token và chi phí chỉ ở nền tảng có ghi | adapter của `scripts/audit`, `analyze-sessions.mjs` (Apache-2.0) |

## 4. Để sau và bỏ

- Để sau: `docmd` đầy đủ (OCR tiếng Việt, Python), xlsx recalc và chuyển pdf/docx (cần LibreOffice), `git-context`, `http`, `diff-pack`, `json-get`, `bundle-size`, `lint-agent-files` (người dùng không cần), `doc-drift`, `decision-log`, `diff-moves`, `find-polluter`, `version-bump-check`.
- Bỏ: `orchestrate`, `claude-security`, `code-modernization`, `ralph-loop`, `watch-pr`, `receipts`, `third_party` (0 script).

## 5. Quy tắc nguồn và giấy phép

Chỉ viết lại sau khi đọc file thô và đối chiếu LICENSE; giữ thông báo trong `NOTICE`. Không chép mã chưa xác nhận giấy phép; CC-BY-SA-4.0 (trailofbits) chỉ để tham khảo.
