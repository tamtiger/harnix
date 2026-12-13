# PRD: Tool browser và e2e-all tìm được Playwright cài global

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)

`harnix tool browser` và `e2e-all` khai báo `requires: ["playwright"]` (`src/core/tools/browser.ts:9`, `e2e-all.ts:8`). Hai nơi tìm gói chỉ nhìn từ thư mục làm việc:

- `src/core/tools/script-runner.ts:10-19` (`missingRequirements`) dùng `createRequire(<cwd>/noop.js).resolve(name)`, nên runner ném "needs playwright, which is not installed here" trước khi script chạy.
- `src/tools-scripts/browser.mjs:116-126` (`loadChromium`) làm tương tự và báo "Playwright is not installed in this project".

Playwright cài global (`npm install -g playwright`, máy này: `%APPDATA%\npm\node_modules\playwright`, version 1.65.1, `exports["."].import = ./index.mjs`) nằm ngoài chuỗi `node_modules` đi lên từ cwd, và Node không tự thêm thư mục global; thư mục cạnh `node.exe` (`C:\Program Files\nodejs\node_modules`) chỉ có `npm`. Nên agent không dùng được tool dù Playwright có trên máy. `e2e-all.mjs` không tự resolve gói nào; nó nạp Playwright qua `browser.mjs`.

`docs/HARNIX_PRD.md:351` đang nói "Playwright là phụ thuộc của dự án người dùng, được tìm từ thư mục làm việc, Harnix không cài".

## 2. Scope & Boundaries (Phạm vi & Ranh giới)

- **In-Scope**:
  - Hàm tìm dependency dùng chung (`src/core/tools/dependency-lookup.ts`): cwd, `PLAYWRIGHT_MODULE_PATH`, `NODE_PATH`, thư mục npm global suy ra.
  - `missingRequirements` và `runScriptTool` dùng hàm đó; runner truyền đường dẫn entry cho script qua `HARNIX_TOOL_DEP_PLAYWRIGHT`.
  - `ToolProcessOptions.env` tùy chọn trong `src/utils/tool-process.ts`.
  - `loadChromium` dùng biến đó khi có.
  - Thông điệp lỗi liệt kê loại nơi đã tìm; cập nhật PRD và AGENTS.md; bản phát hành đóng epic `2.46.0 --fold-dev`.
- **Out-of-Scope (Non-Goals)**:
  - Cài Playwright hay trình duyệt (Harnix không cài, không mạng).
  - Chạy `npm root -g` (decision `d-infer-roots`).
  - Hỗ trợ pnpm/yarn global (chưa có bằng chứng; thêm sau bằng dữ liệu).
  - Đổi hành vi hiện tại khi Playwright có ở cwd.
  - Sửa riêng `e2e-all` (decision `d-e2e-follows`).
  - Thêm lệnh `run` cho `browser` (đã hoãn ở v1).

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)

- **ac-1**: Khi playwright có ở cả cwd và thư mục npm global, hàm tìm dependency trả bản ở cwd (nguồn 'cwd'), và 'harnix tool browser' dùng bản đó; hành vi hiện tại khi chỉ có ở cwd không đổi.
- **ac-2**: Khi playwright chỉ có ở thư mục npm global (Windows: <APPDATA>/npm/node_modules; nơi khác: <prefix của node>/lib/node_modules, suy từ process.execPath và biến môi trường, không chạy 'npm root -g'), runScriptTool của tool browser không ném lỗi thiếu Playwright và truyền cho tiến trình con biến HARNIX_TOOL_DEP_PLAYWRIGHT chứa đường dẫn entry đã resolve.
- **ac-3**: Biến môi trường PLAYWRIGHT_MODULE_PATH (thư mục node_modules chứa playwright) được tìm sau cwd, và mỗi mục của NODE_PATH được tìm sau đó, trước thư mục npm global suy ra.
- **ac-4**: Khi không nơi nào có Playwright, lỗi nêu tên các loại nơi đã tìm (cwd, PLAYWRIGHT_MODULE_PATH, NODE_PATH, npm global), không có đường dẫn tuyệt đối, và Gợi ý có cả 'npm install --save-dev playwright' lẫn 'npm install -g playwright'; exit code giữ nguyên.
- **ac-5**: Một ứng viên ngoài cwd chỉ được chấp nhận khi package.json của nó có name 'playwright' và realpath của entry đã resolve nằm trong thư mục ứng viên; ứng viên có symlink thoát ra ngoài hoặc tên gói khác bị bỏ qua như không tìm thấy; không có lệnh cài đặt, không mạng, không tiến trình con mới ngoài 'src/utils/tool-process.ts'.
- **ac-6**: loadChromium của browser.mjs dùng đường dẫn trong HARNIX_TOOL_DEP_PLAYWRIGHT khi biến này có, nếu không thì tìm từ cwd như cũ; e2e-all dùng cùng đường nạp (qua browser.mjs) nên chạy được khi chỉ có Playwright global; ToolProcessOptions có thêm trường env tùy chọn gộp lên môi trường hiện tại và có test.
- **ac-7**: docs/HARNIX_PRD.md (dòng nói Playwright được tìm từ thư mục làm việc) và đoạn 'Packaged tools' của AGENTS.md nêu thứ tự tìm mới; package.json lên 2.46.0 bằng 'pnpm version:sync 2.46.0 --fold-dev' gộp mọi mục 2.46.0-dev.N trong CHANGELOG.md thành một mục.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)

- `src/core/tools` không import `node:child_process`, `node:net` hay `fetch`; tiến trình con chỉ qua `src/utils/tool-process.ts`; `dependency-lookup.ts` chỉ đọc (`node:fs`, `node:module`, `node:path`), nhận `platform`, `env`, `execPath` và hàm tồn tại được tiêm để test xác định.
- Không cài gì, không mạng, không telemetry; không tạo `~/.harnix`; test dùng thư mục tạm, không đụng home hay global thật.
- Đường dẫn của ứng viên không bao giờ xuất hiện trong thông điệp lỗi hay đầu ra tool (chỉ tên loại nơi); `HARNIX_TOOL_DEP_PLAYWRIGHT` là kênh nội bộ, không in.
- Chỉ nhận ứng viên có `package.json` name `playwright` và realpath của entry nằm trong ứng viên (chặn symlink thoát), ngoại lệ có chủ đích duy nhất so với "tool chỉ đọc dưới cwd" (`safety.ts`) là việc nạp module Playwright.
- `src/core/tools` giữ trần 300 dòng code mỗi file; `script-runner.ts` không vượt (tách nếu cần).
- Hành vi cũ giữ nguyên: Playwright ở cwd vẫn thắng.
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/.

## 5. Assumptions

| Giả định | Trạng thái | Tác động nếu sai |
| --- | --- | --- |
| `createRequire(join(D,"noop.js")).resolve("playwright")` tìm được gói trong thư mục node_modules `D` (Node bỏ qua mức tên node_modules rồi xuống `D/..` -> `X/node_modules`) | assumed (lập luận từ thuật toán resolve của Node, chưa chạy) | Dùng `createRequire(join(dirname(D),"noop.js"))`; RED của ac-2 sẽ bắt |
| Playwright global trên máy này ở `%APPDATA%\npm\node_modules\playwright` với entry import hợp lệ | validated (subagent đọc package.json: version 1.65.1, `exports` có `import: ./index.mjs`) | Không |
| `ToolProcessOptions` (`tool-process.ts:15-21`) chưa có `env`; tiến trình con hiện kế thừa `process.env` | validated (outline và `grep env` chỉ thấy `SystemRoot`) | Nếu `startToolProcess` không merge env thì phải sửa thêm cả hai hàm (`runToolProcess`, `startToolProcess`) |
| `e2e-all.mjs` không resolve gói riêng, chỉ nạp qua `browser.mjs` | validated (subagent đọc :9) | Nếu có nhánh riêng thì thêm slice |
| Linux/macOS đặt npm global ở `<prefix>/lib/node_modules` với prefix = `dirname(dirname(execPath))` | assumed (kiến thức, chưa kiểm trên máy này) | Test bảng chỉ kiểm hàm tiêm; ghi residual risk chưa thử thật trên Linux/macOS (risk `r-env-cross-platform`) |
| `PLAYWRIGHT_MODULE_PATH` là tên biến chưa bị công cụ khác dùng | assumed | Đổi tên biến trước khi freeze nếu đụng |
