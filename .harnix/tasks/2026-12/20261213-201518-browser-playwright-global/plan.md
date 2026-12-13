# Implementation Plan: Tool browser và e2e-all tìm được Playwright cài global

Thứ tự trong epic `agent-experience-audit-fixes`: member cuối, đóng epic bằng bản phát hành `2.46.0` (`pnpm version:sync 2.46.0 --fold-dev`); sau member này chạy `harnix-review` một lần trên toàn bộ diff epic.

## Execution Slices

Mỗi slice: RED rồi GREEN; `harnix repo-map --refs missingRequirements` và `--refs loadChromium` trước khi sửa; đọc `harnix skill harnix-implement --reference brownfield` trước khi sửa file có sẵn.

- [x] [chk-tools] Slice 1 (ac-1, ac-3, ac-5): RED `test/unit/core/tools/dependency-lookup.test.ts` (thư mục tạm: cwd thắng global; `PLAYWRIGHT_MODULE_PATH` rồi `NODE_PATH` rồi global; tên gói khác và symlink thoát bị bỏ qua; bảng win32, linux, darwin với `platform`, `env`, `execPath` tiêm); GREEN tạo `src/core/tools/dependency-lookup.ts` (chỉ đọc, hàm thuần với phụ thuộc tiêm).
- [x] [chk-tools] Slice 2 (ac-6): RED trong `test/unit/utils/tool-process.test.ts` (tùy chọn `env` gộp lên môi trường hiện tại, không có thì như cũ); GREEN thêm `env` tùy chọn vào `ToolProcessOptions` và cả `runToolProcess`/`startToolProcess` trong `src/utils/tool-process.ts`.
- [x] [chk-tools] Slice 3 (ac-2, ac-4): RED trong `test/unit/core/tools/script-runner.test.ts` (chỉ có ở global thì không ném lỗi và `runProcess` giả nhận `env.HARNIX_TOOL_DEP_PLAYWRIGHT`; không có thì lỗi nêu loại nơi, không đường dẫn tuyệt đối, Gợi ý có `npm install -g playwright`); GREEN trong `src/core/tools/script-runner.ts` dùng `dependency-lookup.ts`.
- [x] [chk-tools] Slice 4 (ac-6): RED trong `test/unit/core/tools/browser.test.ts` (`loadChromium` dùng đường dẫn trong biến khi có, như cũ khi không; test `e2e-all` cùng đường nạp); GREEN trong `src/tools-scripts/browser.mjs` (:116-126).
- [x] [chk-gates] Slice 5 (ac-7): cập nhật `docs/HARNIX_PRD.md` (:351) và `AGENTS.md` (Packaged tools); `pnpm run test:gates`; `pnpm version:sync 2.46.0 --fold-dev` (gộp các mục dev vào một mục 2.46.0 trong `CHANGELOG.md`).
- [x] [check-static] Slice 6: `pnpm format`, `pnpm run lint`, `pnpm typecheck` sau mỗi lần sửa; test kiến trúc giữ xanh.
- [x] [check-suite] Slice 7: suite đầy đủ `pnpm run test`; `pnpm build` rồi `pnpm pack:check` (tools-scripts được copy vào dist).
- [x] [check-suite] Slice 8 (risk `r-manual-smoke`): chạy tay `harnix tool browser` (bản build) trên hồ sơ dùng một lần để thấy nó vượt qua bước tìm Playwright global; ghi kết quả vào evidence, không mở trang thật cần đăng nhập.

## Patterns to Mirror
- `src/core/tools/script-runner.ts` (`missingRequirements`, `runScriptTool`): cấu trúc kiểm `requires` rồi chạy `process.execPath` qua `context.runProcess`.
- `src/core/platform/user-paths.ts` (`UserPathRoot`, `linkBoundary`) và `src/core/tools/safety.ts` (`realExisting`): cách kiểm realpath và chặn symlink thoát; tham khảo, không chép.

## NOT Building
- Không cài Playwright hay trình duyệt; không `npm root -g`; không pnpm/yarn global; không lệnh `run` cho `browser`.
- Không sửa riêng `e2e-all`; không đổi hành vi cwd hiện tại.
- Không in đường dẫn ứng viên hay giá trị `HARNIX_TOOL_DEP_PLAYWRIGHT`.

## Guardrails & Invariants
- Không đổi hành vi khi Playwright có ở cwd.
- Không `node:child_process`/`node:net`/`fetch` trong `src/core/tools`; tiến trình chỉ qua `tool-process.ts`.
- Test dùng thư mục tạm và `env`/`execPath` tiêm; không đụng home hay global thật.
- Trần 300 dòng code mỗi file; không nới danh sách miễn trừ.
- Chỉ nhận ứng viên có `package.json` name `playwright` và realpath entry nằm trong ứng viên.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6, ac-7 | chk-tools | `pnpm vitest run test/unit/core/tools test/unit/utils/tool-process.test.ts test/workflow/architecture.test.ts` | focused |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6, ac-7 | chk-gates | `pnpm run test:gates` | focused |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6, ac-7 | check-static | `pnpm run lint` | full |
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6, ac-7 | check-suite | `pnpm run test` | full |
