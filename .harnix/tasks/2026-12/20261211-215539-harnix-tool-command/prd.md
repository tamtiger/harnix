# PRD: Lệnh harnix tool: kho công cụ dựng sẵn trong package

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Agent thường tự viết lại các script nhỏ (kiểm tra trước commit, chặn lệnh nguy hiểm, chạy server cho e2e, điều khiển trình duyệt) ở mỗi repo. Người dùng đề xuất thư mục `.harnix` toàn cục chứa công cụ dựng sẵn. `AGENTS.md` cấm `~/.harnix` và runtime ngoài package, nên giải pháp chọn (quyết định d1) là đóng gói tool vào chính package `@tamtiger/harnix` (đã cài global, cùng phiên bản và hash) và để agent gọi bằng `harnix tool`.

Nguồn tool (xem `research/tool-shortlist.md`): kho tool thật của người dùng (`retails/tools`, `his/tools/dev`), nhóm tool lặp lại ở nhiều bộ plugin phổ biến, và một script Apache-2.0 (`with_server.py`). Chưa có dữ liệu transcript cho thấy agent viết lại đúng các tool này (rủi ro r1), nên v1 giữ nhỏ.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Lệnh công khai `harnix tool`: không tham số thì liệt kê danh mục; `harnix tool <tên> [đối số]` chạy một tool; luôn in một dòng JSON, lỗi theo hợp đồng `{ ok: false, error }` có `hint`.
  - Năm tool v1: `precommit`, `guard`, `with-server` (kiểu builtin, viết bằng TypeScript) và `browser`, `e2e-all` (kiểu script, `.mjs` kèm package, chạy bằng `process.execPath`).
  - Đăng ký tool là dữ liệu (mỗi tool một bản ghi: name, kind, summary, args, requires), theo tinh thần `src/core/platform/registry.ts`.
  - Module duy nhất bật tiến trình con cho `harnix tool`: `src/utils/tool-process.ts`, dùng lại bộ tìm executable của `check-runner`.
  - Nới có hạn chế ranh giới tiến trình trong `AGENTS.md` (quyết định d3, người dùng 2026-12-11) và đồng bộ PRD, workflow, README, catalog audit, mẫu hướng dẫn agent, `NOTICE`.
- **Out-of-Scope (Non-Goals)**:
  - Thư mục `~/.harnix` hoặc bất kỳ thư mục global mới nào (d1).
  - Plugin theo từng nền tảng; tự cài đặt phụ thuộc (playwright do người dùng cài); MCP; telemetry.
  - Để sau v1 (d5): `docmd`, xlsx recalc, chuyển pdf/docx, `diff-pack`, `env-check`, `line-endings`, `json-get`, `bundle-size`.
  - Gắn `guard` vào hook nền tảng (v1 chỉ là lệnh phân loại).

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: `harnix tool` không tham số in đúng một dòng JSON liệt kê danh mục (name, kind builtin|script, summary, requires); tên tool lạ trả lỗi JSON kèm hint tên gần nhất; chạy được ở thư mục chưa init Harnix. Check: `chk-tool-cli`.
- **ac-2**: `harnix tool precommit [path...]` chạy các bước chỉ đọc (dấu xung đột merge, secret theo mẫu có tiền tố nhà cung cấp, nguồn lockfile ngoài registry) và in JSON từng bước pass/fail kèm file:line; không bao giờ in giá trị secret; mã khác 0 khi có bước fail. Check: `chk-tool-precommit`.
- **ac-3**: `harnix tool guard --command "<lệnh>"` in JSON allow hoặc deny kèm tên rule cho lệnh phá hoại (xóa đệ quy gốc hoặc home, `git push --force`, `git reset --hard`, DROP/TRUNCATE...), không bao giờ thực thi lệnh; mã khác 0 khi deny. Check: `chk-tool-guard`.
- **ac-4**: `harnix tool with-server --server "<lệnh>" --port <n> [--timeout <giây>] -- <lệnh>` khởi động server, chờ cổng mở, chạy lệnh, luôn dừng server kể cả khi lệnh hoặc chờ thất bại; mã thoát là của lệnh; hết hạn chờ trả lỗi JSON rõ ràng. Check: `chk-tool-server`.
- **ac-5**: Ranh giới tiến trình: chỉ `src/utils/tool-process.ts` bật tiến trình con, bằng executable cộng mảng đối số, không shell; tool kiểu script chỉ chạy script có sẵn trong package bằng `process.execPath`; tool nhận đường dẫn chỉ đọc trong thư mục làm việc (từ chối traversal, symlink hoặc junction thoát ra); không tool nào tự dùng mạng, cài đặt hay ghi ngoài thư mục làm việc. Check: `chk-tool-safety`, cùng `chk-lint` và `chk-typecheck`.
- **ac-6**: Bề mặt công khai đồng bộ: catalog audit, PRD, workflow, README, AGENTS.md, mẫu hướng dẫn agent; `pnpm test:gates` xanh. Check: `chk-tool-gates`.
- **ac-7**: `harnix tool browser` và `harnix tool e2e-all` chạy script `.mjs` có sẵn trong package (đã bỏ phần gắn cứng của dự án gốc); thiếu `playwright` thì trả lỗi JSON kèm hint cài đặt do người dùng tự chạy, không cài giúp và không crash. Check: `chk-tool-script`.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Hướng phụ thuộc: `src/commands` và `src/cli-tool-command.ts` gọi `src/core/tools`; `core` không import Commander hay Inquirer và nhận bộ chạy tiến trình qua injection. Mỗi file `src/core/tools` tối đa 300 dòng code (test kiến trúc).
- Chỉ dùng API đường dẫn và realpath của Node; chuẩn hóa về đường dẫn POSIX tương đối; không nối chuỗi shell; filesystem và bộ chạy tiến trình được inject để test tất định.
- Script kiểu script nằm ở `src/tools-scripts/`, được tsup chép vào `dist/tools/` (theo tiền lệ `dist/grammars/*.wasm`) và được `pack:check` cùng `smoke:tarball` kiểm; không chép runtime script vào repository của người dùng.
- Không in đường dẫn tuyệt đối của máy, giá trị secret hay nội dung lệnh nhạy cảm trong kết quả và lỗi.
- Package không được import `typescript` (devDependency); `precommit` dùng mẫu có tiền tố nhà cung cấp cộng mẫu gán chung chỉ khi giá trị là chuỗi có nháy, và ghi rõ giới hạn so với script gốc. Không thêm runtime dependency; `playwright` là phụ thuộc ngoài do người dùng cài.
- Mã dựa trên nguồn có giấy phép (with_server Apache-2.0, ag-kit MIT) chỉ được viết lại sau khi đọc file thô và đối chiếu LICENSE; giữ thông báo trong `NOTICE` (d4).
- Mọi test dùng thư mục tạm và filesystem inject; không đụng cấu hình toàn cục thật; test `with-server` dùng server giả cục bộ.
- Task Full: dừng ở `ready/await` để người dùng duyệt kế hoạch; không viết mã trước khi được cho phép triển khai. Cây làm việc đang dùng chung với phiên khác (r2): kiểm tra `git status` trước khi sửa.
- Tuân thủ AGENTS.md và các guide trong `.harnix/spec/guides/`; bump phiên bản một lần cho task đơn lẻ bằng `pnpm version:sync`, chạy `pnpm selfhost:sync` nếu mẫu workflow đổi.
