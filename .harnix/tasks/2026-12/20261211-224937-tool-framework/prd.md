# PRD: Khung lệnh tool, registry và ranh giới tiến trình

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
Member 1/4 của Epic `20261211-224936-harnix-tool-suite`. Hợp đồng chung của 13 tool nằm ở `spec.md` của Epic; lý do chọn tool nằm ở `research.md`. Member này dựng nền cho ba member sau: lệnh `harnix tool`, registry dữ liệu, mô-đun tiến trình duy nhất, bộ chạy script đóng gói, và việc nới có hạn chế ranh giới tiến trình trong `AGENTS.md`. Nó không phát hành tool thực tế nào ngoài một tool mẫu dùng trong test.

`AGENTS.md` cấm `~/.harnix` và runtime ngoài package (quyết định d1), nên tool đóng gói trong `@tamtiger/harnix` (đã cài global, cùng phiên bản và hash).

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Lệnh công khai `harnix tool` (danh mục, chạy một tool, `--help`, lỗi theo hợp đồng chung) và đăng ký tool là dữ liệu (`src/core/tools/registry.ts`), theo tinh thần `src/core/platform/registry.ts`.
  - `src/utils/tool-process.ts` là nơi duy nhất bật tiến trình con cho `harnix tool`, tái dùng logic tìm executable và shim Windows của `src/utils/check-runner.ts`.
  - `src/core/tools/safe-path.ts` (đường dẫn tương đối trong thư mục làm việc, từ chối traversal, symlink, junction).
  - Bộ chạy tool kiểu script: `src/tools-scripts/*.mjs`, tsup chép vào `dist/tools`, `process.execPath`, kiểm phụ thuộc ngoài, `pack:check` và `smoke:tarball`.
  - Đồng bộ bề mặt: `scripts/audit/catalog.mjs`, `docs/HARNIX_PRD.md`, `docs/HARNIX_WORKFLOW.md`, `docs/IMPLEMENTATION_PLAN.md`, `README.md`, `AGENTS.md` (nới có hạn chế), `NOTICE`, mẫu hướng dẫn agent.
  - Bump phiên bản pre-release `X.Y.0-dev.N` một lần (member của epic).
- **Out-of-Scope (Non-Goals)**:
  - Bất kỳ tool thực tế nào (thuộc member 2, 3, 4); thư mục `~/.harnix`; plugin theo nền tảng; MCP; telemetry; tự cài phụ thuộc.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: `harnix tool` không tham số in một dòng JSON liệt kê danh mục (name, kind, summary, requires, args); tên lạ trả lỗi JSON kèm hint tên gần nhất; `harnix tool <tên> --help` in đối số; chạy được ở thư mục chưa init Harnix. Check: `chk-tool-cli`; `check-suite`.
- **ac-2**: Ranh giới tiến trình và đường dẫn: chỉ `src/utils/tool-process.ts` bật tiến trình con (không shell, giới hạn thời gian và dung lượng); `src/core/tools` không import `node:child_process`, `node:net`, `fetch`; đường dẫn chỉ đọc trong thư mục làm việc. Check: `chk-tool-safety`, `chk-lint`, `chk-typecheck`.
- **ac-3**: Tool kiểu script chạy bằng `process.execPath` từ `dist/tools`; thiếu phụ thuộc thì lỗi JSON kèm hint, không cài giúp, không crash; `pack:check` và `smoke:tarball` kiểm script. Check: `chk-tool-script-runner`, `chk-exercise-tool`.
- **ac-4**: Bề mặt công khai đồng bộ (catalog, PRD, workflow, IMPLEMENTATION_PLAN, README, AGENTS.md, NOTICE, mẫu hướng dẫn agent); ngân sách token không vượt trần; `pnpm test:gates` xanh. Check: `chk-tool-gates`.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Hướng phụ thuộc: `src/commands` và `src/cli-tool-command.ts` gọi `src/core/tools`; `core` không import Commander hay Inquirer và nhận bộ chạy tiến trình, filesystem qua injection. Mỗi file `src/core/tools` và `src/commands/tool.ts` tối đa 300 dòng code.
- `src/commands/tool.ts` có thể nằm trong danh sách lệnh không dùng `node:fs` của test kiến trúc: kiểm tra và tuân thủ; không thêm miễn trừ.
- Không in đường dẫn tuyệt đối của máy hay secret trong kết quả và lỗi; lỗi theo `{ ok: false, error: { exitCode, message, hint } }`.
- Tài nguyên script nằm trong `dist/tools` (theo tiền lệ `dist/grammars/*.wasm`); không chép runtime script vào repository của người dùng.
- Cây làm việc dùng chung với phiên khác (rủi ro r2): kiểm tra `git status`, đọc và giữ thay đổi của người khác ở `AGENTS.md`, `README.md`, `docs/HARNIX_PRD.md` trước khi sửa.
- Không hạ ngưỡng coverage, không tái sinh `behavior-snapshot.golden.json` để qua test; miễn trừ trong `eslint.config.mjs` chỉ co lại.
- Tuân thủ `AGENTS.md` và guide của dự án; sau khi đổi mẫu workflow chạy `pnpm selfhost:sync`.

## 5. Giả định (Assumptions)
- **validated** (đã kiểm phiên này): chỉ `src/utils/check-runner.ts` và `src/utils/git.ts` import `node:child_process`; `tsup.config.ts` đã có bước chép `dist/grammars` để làm khuôn cho `dist/tools`. Nếu sai: ranh giới tiến trình phải viết lại.
- **assumed**: `scripts/exercise-tool.mjs` tự chạy `pnpm build` khi `dist/cli.js` cũ hơn nguồn, vì check exercise chạy bản dựng thật. Nếu sai: check exercise cho kết quả cũ (giả xanh).
- **assumed**: `node:fs` realpath phát hiện đủ symlink và junction trên Windows. Nếu sai: tool đọc thoát thư mục làm việc; test safety phải có fixture junction trên Windows.
- **unknown** (tác động cao): nhu cầu thật của agent với các tool này (r1); đã ghi rủi ro, không chặn `ready`.
