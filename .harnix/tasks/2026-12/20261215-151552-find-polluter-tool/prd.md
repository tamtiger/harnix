# PRD: Thêm công cụ harnix tool find-polluter

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Khi một test để lại file hay trạng thái thừa (file tạm trong repo, thư mục `.git` giả, bản ghi cơ sở dữ liệu cục bộ), suite đầy đủ cho thấy hiện tượng nhưng không cho biết file test nào gây ra. `harnix-flaky-test` (`references/concurrency-isolation.md:8`) chỉ mô tả "Execution Order Dependency" như hướng dẫn; Harnix chưa có công cụ tìm thủ phạm. AgentKit có script bash `ak-debug/scripts/find-polluter.sh` làm việc này (đã đọc nguyên file, 63 dòng): chạy từng file test theo thứ tự và dừng ở file đầu tiên làm xuất hiện một đường dẫn. Bản gốc gắn cứng `npm test`, nối chuỗi shell và chạy trên bash, nên không dùng được nguyên bản trong Harnix (không shell, chạy qua `src/utils/tool-process.ts`).

Task này thêm `harnix tool find-polluter` viết lại bằng TypeScript, chỉ lấy ý tưởng (UPSTREAM_MAPPING: AgentKit là ý tưởng, không chép).

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Công cụ builtin `find-polluter` trong `src/core/tools/find-polluter.ts`, đăng ký ở `src/core/tools/registry.ts`.
  - Cú pháp: `harnix tool find-polluter --check <đường-dẫn> [--timeout <giây>] <file-test>... -- <exe> [args...]`; mỗi file chạy bằng `<exe> args... <file>`, tuần tự theo thứ tự đưa vào, dừng ở file đầu tiên làm đường dẫn xuất hiện.
  - Test đơn vị, script exercise chạy bản build thật, đồng bộ catalog audit, smoke tarball, tài liệu công khai, một dòng tham chiếu trong `harnix-flaky-test`, version bump patch 2.46.6.
- **Out-of-Scope (Non-Goals)**:
  - Tìm nhị phân (bisect) hoặc tìm cặp test tương tác; chỉ quét từng file riêng lẻ.
  - Xoá, tạo, sửa hay dọn đường dẫn `--check`; tool chỉ đọc sự tồn tại.
  - Tự suy ra lệnh test của dự án; người gọi đưa lệnh sau `--`.
  - Chạy song song, mạng, shell, hay phụ thuộc mới.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: harnix tool find-polluter xuất hiện trong danh sách của harnix tool (kind builtin, requires rỗng) với các tham số --check <đường-dẫn>, --timeout <giây, mặc định 300, tối đa 1800>, các file test là tham số vị trí và lệnh chạy sau --; harnix tool find-polluter --help in đúng các tham số đó
- **ac-2**: Với ba file test a, b, c đưa theo thứ tự mà chỉ b tạo ra đường dẫn --check, kết quả JSON có ok false, exitCode 1, polluter là b, checked 2 và total 3, và file c không bao giờ được chạy
- **ac-3**: Khi không file nào tạo ra đường dẫn --check, kết quả JSON có ok true, exitCode 0, polluter null và checked bằng total
- **ac-4**: Khi đường dẫn --check đã tồn tại trước khi chạy, tool từ chối với ok false, reason already-exists và không chạy file test nào; tool không bao giờ xoá hay ghi đường dẫn đó
- **ac-5**: Đường dẫn --check hoặc file test nằm ngoài thư mục làm việc (tuyệt đối, có .., hoặc symlink/junction thoát ra) bị từ chối bằng lỗi dùng sai kèm hint và không chạy tiến trình nào; quá 200 file test cũng bị từ chối
- **ac-6**: Mỗi file được chạy bằng đúng lệnh sau -- cộng file đó làm đối số cuối, qua src/utils/tool-process.ts (không shell, có giới hạn thời gian), output được che secret và đường dẫn máy; một lần chạy quá --timeout được báo timedOut và dừng tool với ok false, không tính là polluter
- **ac-7**: Bề mặt công khai đồng bộ: tool nằm trong registry, scripts/audit/catalog.mjs, scripts/smoke-tarball.mjs, README.md, AGENTS.md, docs/HARNIX_PRD.md và CHANGELOG.md; tham chiếu tới tool trong harnix-flaky-test; số công cụ nêu ở các tài liệu được cập nhật; các test hợp đồng (catalog-drift, cli-contract, docs, golden, architecture) xanh; version bump patch 2.46.6 (task đơn lẻ, sau 2.46.5 của task scenario-dimensions)

### Giả định
| Giả định | Trạng thái | Tác động nếu sai |
|---|---|---|
| `harnix tool` chưa có tool tên `find-polluter` và không skill nào nhắc "polluter" | validated (tìm trong `src/skills` phiên này) | thấp |
| `with-server.ts:45-93` là khuôn đúng cho tool nhận lệnh sau `--` (`context.parsed.rest`, `runProcess`, `redactText`) | validated (đã đọc thân hàm) | thấp |
| `ToolUsageError` (`types.ts:55`) và `resolveInsideCwd` (`safety.ts:25-37`) có sẵn; `resolveInsideCwd` nhận đường dẫn chưa tồn tại (`realExisting` đi lên thư mục cha tồn tại gần nhất) nên dùng được cho `--check` trước khi nó xuất hiện | validated (đã đọc cả hai file) | thấp |
| `intOption` có sẵn cho `--timeout` | assumed (dùng trong `with-server.ts:63` nhưng chưa đọc nơi định nghĩa) | thấp: nếu không export được thì tìm chỗ định nghĩa, không viết lại |
| Windows: junction hay symlink thoát cwd bị `resolveInsideCwd` từ chối qua `realpathSync` | assumed (đọc code; chưa chạy trên Windows với junction thật) | trung bình: kiểm bằng test có junction ở slice 1 |
| Số công cụ nêu trong README/AGENTS/PRD là 13 và cần tăng lên 14 | assumed (`harnix tool` liệt kê 15 mục gồm cả `knowledge`) | thấp: đếm lại khi sửa tài liệu |

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- `src/core/tools` không import `node:child_process`, `node:net` hay `fetch`; tiến trình chỉ khởi chạy qua context (`runProcess`) bọc `src/utils/tool-process.ts`.
- Chỉ đọc dưới thư mục làm việc (`src/core/tools/safety.ts`); không ghi, không xoá, không dọn đường dẫn `--check`.
- Mỗi file ≤ 300 dòng code, complexity ≤ 20; test mỗi file ≤ 400 dòng và dựng dữ liệu qua `test/support`.
- Không telemetry, không mạng, không shell. Output che secret và đường dẫn máy bằng `redactText`.
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong `.harnix/spec/guides/` liên quan tới code được sửa.
