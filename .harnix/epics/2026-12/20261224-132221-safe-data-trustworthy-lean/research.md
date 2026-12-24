# Review và research Harnix 2.50.2

Ngày 2026-12-24, HEAD `62c9ab4d`, nhánh `v2`. Phạm vi: toàn repo, có research. Chỉ đọc; mọi thử nghiệm ghi dữ liệu chạy trong thư mục tạm với home giả.

## 1. Tóm tắt

- Lõi workflow chắc: 7 trên 8 mutation vào các cổng an toàn bị test bắt.
- **P0, mất dữ liệu:** `setup --claude|--codex|--opencode` và `harnix update` làm hỏng nội dung người dùng khi file dùng chung không phải UTF-8. Lệnh vẫn exit 0, không cảnh báo; bản backup cũng hỏng.
- **P0, xanh giả:** `dotnet test --filter` không khớp test nào vẫn được `--run-check` ghi `pass`.
- **P1, gate phát hành:** `pnpm test` exit 1 trên máy này (31 test, do timeout). 13 file đó đều xanh khi chạy lại với ít worker hơn và timeout dài hơn.
- **P2 đáng làm nhất:** ba lệnh agent gọi thường xuyên mất 4 đến 5 giây tại repo này (`status`, `workflow --preflight`, `repo-map --query`) vì hai vòng lặp thừa. Bản thử đưa về 0,6 đến 1,3 giây.
- Số phát hiện: 2 P0, 1 P1, 8 P2, 8 P3, và 1 giả thuyết chưa xếp mức.

## 2. Baseline

| Lệnh | Kết quả |
| --- | --- |
| `pnpm build` | exit 0, 6 s |
| `pnpm lint` | exit 0, 34 s |
| `pnpm typecheck` | exit 0, 11 s |
| `pnpm test` | **exit 1**, 647 s: 13/576 file và 31/4678 test đỏ, 4638 xanh, 9 bỏ qua |
| Chạy lại 13 file đỏ (3 worker, timeout 60 s) | exit 0, 79 s, 108/108 test |
| `pnpm pack:check` | exit 0, 2 s |
| `pnpm scan:release` | exit 0, 20 s |
| `pnpm measure:init` | exit 0, 4 s (trung vị 956 ms) |
| `pnpm smoke:tarball` | exit 0, 85 s |
| `pnpm measure:tokens` | exit 0, 22 s |
| `pnpm measure:footprint` | exit 0, 5 s |
| `node dist/cli.js doctor --score` | exit 1: 0 lỗi, 155 cảnh báo, điểm 37/59 |

Lần chạy suite đầu tiên bị tôi dừng giữa chừng vì chạy song song với các subagent; số trên là của lần chạy riêng. Vì suite đỏ nên **sàn coverage chưa được xác nhận**.

Độ trễ CLI tại repo này (433 task, 59 epic), trung vị 5 lần:

| Lệnh | ms |
| --- | --- |
| Node trống | 64 |
| `context` (PreToolUse / UserPromptSubmit) | 156 / 203 |
| `skill harnix-plan --raw` | 290 |
| `--version` | 373 |
| `verify-plan` | 415 |
| `repo-map --refs` / `--query` | 915 / 4220 |
| `workflow --preflight` | **5148** |
| `status --summary` | **5315** |
| `workflow --run-check` với lệnh `node --version`, repo nhỏ | 485 |

Token (đã dùng / trần): `workflow.md` 2454/2500, `harnix-plan` 1640/1700, `harnix-implement` 1879/2000, `harnix-verify` 1800/2000, danh sách skill **546/520**. Đường nạp đo được của một task Lite: 9.713 token.

Kích thước: `src/core` có 334 file, 34.957 dòng; gói phát hành 1,65 MB, 21 file; `AGENTS.md` 77.892 byte, khoảng 18.700 token. Trong 90 ngày, số dòng thêm và xóa là 76.230 ở `src`, 90.468 ở `test`, 6.620 ở tài liệu Markdown.

Audit hành vi (`--repo-only --limit 40`, chỉ là số đếm heuristic trên một máy):

| Nền tảng | Session Harnix | Lệnh lỗi | Advisory được làm theo |
| --- | --- | --- | --- |
| Claude Code | 40 | 146/1094 | 61/368 |
| Antigravity | 40 | 52/897 | 10/131 |
| Kiro | 40 | 213/1166 | 13/121 |
| Codex | 19 | 3/2698 | không có mẫu |

## 3. Phát hiện

### P0

**F1. Ghi đè làm hỏng file người dùng không phải UTF-8** (trục B, `mới`)
- Vị trí: `src/utils/filesystem.ts:20` (`readOptionalText`), `src/core/global/transaction.ts:163` (`captureSnapshot`), `src/core/managed/agents-file.ts:34` (`readCurrent`).
- Kịch bản: `~/.claude/CLAUDE.md` là UTF-16 (PowerShell 5.1 `>` tạo ra) hoặc windows-1252/1258. `harnix setup --claude` đọc bằng `utf8`, byte lạ thành U+FFFD, rồi ghi lại cả file.
- Bằng chứng (home giả, CLI thật):

| File | latin1 | UTF-16 |
| --- | --- | --- |
| `.claude/CLAUDE.md` | hỏng, exit 0 | hỏng, exit 0 |
| `.codex/AGENTS.md`, `.codex/config.toml` | hỏng, exit 0 | hỏng, exit 0 |
| `.config/opencode/AGENTS.md` | hỏng, exit 0 | hỏng, exit 0 |
| `.claude/settings.json` | hỏng, exit 0 | từ chối, giữ nguyên, exit 1 |

- `harnix update` trên `AGENTS.md` có khối Harnix cũ cũng làm mất byte ngoài khối. Khi chuyển file legacy, bản sao trong `.harnix/tmp/backups/` không giống bản gốc và chứa U+FFFD.
- Uninstall không khôi phục được. Rollback cũng ghi lại chuỗi đã hỏng, vì snapshot giữ chuỗi chứ không giữ byte (suy từ mã, chưa chạy thử).
- Hướng sửa: đọc byte, giải mã chặt; không đọc được thì giữ nguyên file và báo, đúng tiền lệ của `settings.json` UTF-16.
- Hợp đồng đóng băng: không đổi schema. PRD đã yêu cầu giữ nội dung người dùng.

**F2. Chạy 0 test vẫn được ghi `pass`** (trục A, `mới`)
- Vị trí: `src/core/workflow/check-output.ts:74` (`NO_TESTS_RAN`), `:90`.
- Kịch bản: `dotnet test T.Tests --no-restore --filter FullyQualifiedName~KhongCo` in "No test matches the given testcase filter", exit 0. `--run-check` ghi `result: pass, exitCode: 0`, check thành `passed`. Đã chạy thật từ đầu đến cuối.
- Mẫu do tôi soạn cũng lọt: cargo có filter, go `[no tests to run]`, mocha `0 passing`, gradle `NO-SOURCE`, phpunit, rspec. Các runner này **chưa chạy thật**.
- Đang chặn đúng: vitest, unittest.
- Hướng sửa: bổ sung mẫu theo từng runner; giữ luật "có test pass thì hợp lệ" cho solution nhiều project.

### P1

**F3. Gate `pnpm test` đỏ trên máy maintainer vì timeout** (trục G, `mới`)
- 31 test chạm `testTimeout: 20_000` (`vitest.config.ts:40`), chủ yếu là setup/uninstall toàn cục. Vài lỗi `ENOTEMPTY`/`EBUSY` khi dọn thư mục tạm xuất hiện cùng lượt đó.
- Ngay cả với 3 worker vẫn có 3 test vượt 20 s (26,4 s; 24,6 s; 20,6 s), nên không chỉ do 6 worker.
- Hệ quả: gate bắt buộc không cho kết quả tin được, và người ta sẽ quen bỏ qua màu đỏ.
- Nguyên nhân gốc **chưa rõ**: tải máy, phần mềm diệt virus, hoặc test làm quá nhiều I/O. Cần đo trước khi sửa; tăng timeout chỉ che triệu chứng.

### P2

**F4. `status`, `preflight`, `resume --next` quét lại mọi task cho từng epic** (trục H, `mới`)
- Vị trí: `src/commands/epic.ts:132` (`findNextEpic`), `src/core/workflow/epic-context.ts:17`.
- Đo được: 13.774 lượt đọc cho 390 file `task.json`, mỗi file tối đa 56 lần. `epic --limit 20` chỉ đọc mỗi file một lần vì đã dùng `collectEpicMembersByEpic`.
- Xảy ra khi **không có task active**, tức là đầu mỗi yêu cầu mới. Chi phí tăng theo số epic nhân số task. Repo nhỏ chỉ mất khoảng 450 ms.
- Bản thử trong bản sao: `status` 4,0–4,3 s còn 0,59 s; `preflight` 4,5–5,0 s còn 0,83–0,89 s. Đầu ra trùng khớp (preflight so sau khi bỏ `clock` và `versionSkew`); 211 test liên quan xanh.
- Chưa so với epic đang mở có `order` tùy chỉnh.

**F18. `repo-map --query` phân giải lại cùng một import nhiều lần** (trục H, `mới`)
- Vị trí: `src/core/repo-map/graph.ts:49` gọi `resolvePackageImport`, hàm này duyệt mọi đường dẫn cho từng import của từng file.
- Profile: khoảng 2,9 trên 3,9 giây nằm ở hàm đó. `--cached` vẫn mất 3,5 giây, nên không phải do làm mới cache.
- Bản thử nhớ kết quả theo tên import: 4,1–7,6 s còn 1,3 s; đầu ra giống từng byte ở ba truy vấn; 41 test liên quan xanh.

**F5. Lần đỏ thật bị coi là lỗi khởi động** (trục A, `mới`)
- Vị trí: `check-output.ts:55` (`launcherFailure`). Test Python đỏ có chữ "command not found" trong thông báo assert thì bị báo `could not start; nothing was recorded`.
- Không tạo xanh giả, nhưng lần đỏ không vào circuit breaker và agent bị dẫn sai hướng. Đã chạy thật với unittest.

**F6. Hợp đồng đóng băng có hai bản đã lệch nhau** (trục F, `mới`)
- `docs/IMPLEMENTATION_PLAN.md` dòng 3–451 và 452–900, từ commit `34eb3b9e` (2026-10-06).
- Chỉ bản đầu có `sourceCommit`, `artifactSha256`, `durationMs`, `--epic-order`, `--task`. Chỉ bản sau có transport 8 và 9, `--tick`, `--remove-risk`, trần token.
- Bản sau còn câu cũ: "Không có `--file`" (nay đã có) và "khối luôn nạp 1500" (nay 1540).
- Test không bắt được vì chỉ dùng `toContain`/regex trên cả file. Không bản nào đủ, nên phải gộp tay.

**F7. `AGENTS.md` quá dài và kể lịch sử** (trục E, `mới`)
- 77.892 byte, một dòng dài 9.835 ký tự. Khoảng 55% số ký tự nằm trên các dòng có mốc phiên bản kiểu "từ 2.x" (ước lượng theo dòng, nên là cận trên).
- Claude Code khuyến nghị dưới 200 dòng mỗi file. File này có 184 dòng nên đạt về số dòng, nhưng mỗi dòng rất dài.
- Đánh đổi: nhiều câu là lý do của quyết định; cắt phải kèm nơi chứa mới.

**F8. Trần `skillListing` không được test nào chặn** (trục E, G, `mới`)
- `pnpm measure:tokens` báo 546/520 (105%) mà mọi gate vẫn xanh. `scripts/token-budget-usage.mjs:49` chỉ tính, không so.
- Danh sách này được nạp ở mọi session của mọi dự án.

**F9. pnpm 11.4.0 đang ghim có lỗ hổng mức High** (trục H, `mới`)
- Đã mở ba advisory: `GHSA-vx52-2968-3vc6`, `GHSA-c59q-g84q-2gj5`, `GHSA-qrv3-253h-g69c`. Cả ba ảnh hưởng 11.4.0; bản 11.11.0 vá hết.
- Chỉ ảnh hưởng máy phát triển Harnix, không tới người dùng gói.

**F10. Bài học tự sinh rỗng nghĩa** (trục D, E, `mới` ở phần nguồn sinh; bộ lọc draft nói chung `đã hoãn`)
- `src/core/journal/learning-notes.ts:71` ghép title với goal. 4 trên 20 mục hiện có thuộc loại này, đều có title trùng goal, và được nạp vào preflight.

### P3

| ID | Nội dung |
| --- | --- |
| F11 | PRD dòng 163 và 486 nói 18 lệnh public, CLI có 19 (`harnix --help`); PRD dòng 464 trỏ `src/guides/common` đã bị gộp thành file. |
| F12 | `docs/HARNESS_RESEARCH.md` có hai mục `3.11`; mục 4 thiếu OpenCode và Cursor. |
| F13 | Sau setup rồi uninstall, `CLAUDE.md` thừa hai dòng trống ở cuối. |
| F14 | Suite gate: nhánh kiểm tên thư mục nguồn (`suite-gate.ts:79`) không có test. Mutation sống qua 217 file test workflow. |
| F15 | Mã không dùng: `WORKFLOW_SOURCE_ID`, `GlobalUninstallLock`, `GlobalSetupLock`, `ResumeProjectTaskOptions`; 18 bản `isRecord` giống tên. |
| F16 | `test/integration/commands/init.test.ts:125` dùng `rejects.toBeDefined()`: lỗi nào cũng qua. |
| F17 | `audit-agent-usage.mjs --help` bỏ qua cờ và chạy cả lượt đo. |
| F19 | `doctor` ở repo này luôn exit 1: một phần trong 155 cảnh báo là dữ liệu lịch sử không sửa được (`journal-task-unlinked`, `task-invalid-historical`), nên màu đỏ mất ý nghĩa. |

### Giả thuyết, chưa xếp mức

**H1. Hook Antigravity có thể không chạy như thiết kế.** Harnix cài `PreInvocation` qua plugin và trả `ephemeralMessage` (`internal-context.ts:162`). Tài liệu hiện tại chỉ liệt kê `PreToolUse`, `PostToolUse`, `SessionStart`, `Stop` cho plugin, và ghi `ephemeralMessage` đã deprecated. `~/.gemini/antigravity-cli/plugins` không có trên trang. Chưa chạy `agy` thật; "không có trên trang" không chứng minh là không nạp. Repo đã ghi trạng thái `precedence-unknown`.

### Kết cục các hạt giống ở mục 2.2

| Hạt giống | Kết cục |
| --- | --- |
| `IMPLEMENTATION_PLAN.md` lặp | Xác nhận, F6 |
| `AGENTS.md` 78 KB, docs 945 KB | Xác nhận phần `AGENTS.md`, F7; tổng dung lượng docs tự nó không phải lỗi |
| `HARNESS_RESEARCH.md` | Xác nhận, F12 |
| 108 file ở `src/core/workflow`, file sát trần 300 | Số đúng. Có chi phí đo được: cờ `--scaffold-docs` hiện nằm ở 11 file `.ts`, 11 file test và 3 tài liệu. Trần 300 đã chốt (D9) và chưa có bằng chứng gộp file sẽ giảm con số này, nên **hoãn** |
| Dấu `version` trong từng skill | Xác nhận nhiễu: `version:sync` ghi vào mọi `SKILL.md`. Dấu này được bộ nạp kiểm và in ra ở `harnix skill`. Để người dùng quyết |
| 95 dòng tùy chọn, tool không dùng | Số đúng, **chưa đủ để gỡ** (xem mục 6, trục D) |
| `autoBugfixObservation` | Xác nhận, F10 |
| Advisory 157 thấy, 21 làm theo | Giữ nguyên là quan sát: heuristic, một nền tảng, đã hoãn trước đây |
| `audit --help` | Xác nhận, F17 |

## 4. Research

Truy cập ngày 2026-12-24. Mục "đã mở" là trang được đọc qua subagent có trích nguyên văn; phần còn lại là tóm tắt.

| Câu hỏi | Kết luận | Cơ sở và phản biện |
| --- | --- | --- |
| Hợp đồng nền tảng | **adapt** với Antigravity (kiểm bằng `agy` thật), **defer** phần còn lại | Đã mở `antigravity.google/docs/hooks`, `/docs/cli/plugins`; `kiro.dev/docs/hooks` vẫn không nêu tên JSON `UserPromptSubmit`; `opencode.ai/docs/rules` và `/skills` xác nhận thứ tự ưu tiên và thư mục skill. Trang Cursor chuyển sang tên miền khác, chưa xác minh. Phản biện: thiếu trên trang không có nghĩa là không chạy |
| Upstream | **reject** việc tiếp thu thêm lúc này | `github.com/obra/superpowers/releases`, `github.com/mindfold-ai/Trellis/commits`, `github.com/affaan-m/ECC/releases`. Superpowers v7.1.0 khuyên giữ `SKILL.md` dưới 20.000 byte; Trellis thêm cổng chặn context rỗng. Không thấy bên nào bỏ bước xác minh. Danh sách commit Trellis chỉ đọc một phần |
| Công cụ spec-driven | **reject** việc đổi hướng | Spec Kit dựa vào checkbox do model đọc. Benchmark của Uvik (`uvik.net/blog/spec-driven-development-benchmark`, 50 ticket, 5 nhánh): tỷ lệ merge 72% không spec, 80–84% có spec, sai số tự nêu ±10 điểm, bên bán dịch vụ công bố. Không đủ để đổi thiết kế |
| Độ dài chỉ dẫn | **adapt**: cắt lịch sử, không cắt luật | `code.claude.com/docs/en/memory` (đã mở): "target under 200 lines". Phản chứng: `arxiv.org/abs/2602.11988` đo file do người viết giúp +2,4 điểm, không có ý nghĩa thống kê, chi phí tăng tới 19%; chỉ Python |
| Eval cục bộ | **defer** | `code.claude.com/docs/en/plugins/plugin-evals`: `claude plugin eval` có thật nhưng gọi model bằng tài khoản người dùng, chỉ một nền tảng, và phần cấp quyền shell cần WSL2 trên Windows. Gate tất định hiện có đã phủ phần miễn phí |
| Node và phụ thuộc | pnpm **adopt** 11.11.0 trở lên; Node, vitest, tsup **chờ người dùng quyết** | Node 18 hết hạn 2025-04-30, Node 20 hết hạn 2026-04-30 (đã mở README của `nodejs/Release`). vitest 3.x có `GHSA-82fw-gwwq-j7x9` không được vá, nhưng cần dev server bị phơi ra mạng. tsup tự ghi "not actively maintained" (`github.com/egoist/tsup`). Phản biện: toolchain không chạy trên Node 18 không chứng minh CLI đã đóng gói hỏng trên đó |

## 5. Đang tốt, giữ nguyên

- Digest trước và sau khi chạy, bằng chứng bất biến, circuit breaker, khóa và ghi atomic.
- Hook: 156–203 ms, không chặn, không ghi, có khung "không tin cậy".
- Tiến trình không qua shell, kèm chặn metacharacter cho shim Windows.
- Uninstall không xóa xuyên junction; giao dịch kiểm lại file ngay trước khi ghi.
- Trần 300 dòng và registry nền tảng dạng dữ liệu.
- Bằng chứng tự khai qua `--evidence` là chủ ý; toàn bộ 174 lần pass của 30 task gần đây trong repo đều đến từ `--run-check`.

## 6. Đã thử bác bỏ mà không thấy lỗi

"Chạy" là đã thực thi; "đọc" là chỉ đọc mã.

| Trục | Đã thử |
| --- | --- |
| A | Chạy: mutation tắt cổng 0-test, kiểm thời gian tương lai và breaker đều bị bắt. Đọc: reset breaker giả, đổi input khi đang chạy, batch trên task chưa bắt đầu |
| B | Chạy: symlink thoát dự án, uninstall qua link, bỏ rollback, bỏ kiểm lại trước ghi: cả bốn mutation bị bắt. `scan:release` xanh |
| C | Đọc (subagent, tôi chưa kiểm lại từng vòng): vòng import ở workflow/commands chỉ là kiểu |
| D | "Không dùng" chưa đủ để gỡ: audit chỉ lấy repo này, một dự án CLI không cần `browser` hay `with-server`; tool đóng gói mới có từ 2026-12-11 |
| E | Kiểm trần từng skill, reference, `workflow.md`: đều trong hạn mức trừ F8 |
| F | Đường dẫn `src/` trong docs: chỉ một chỗ sai là F11, các chỗ còn lại là ghi chép lịch sử |
| G | 8 mutation: 7 bị bắt, 1 sống (F14) |
| H | Chạy: gói, init, smoke 6 nền tảng đều xanh; hook nhanh |

## 7. Chưa xác minh được

- Sàn coverage, vì suite đỏ.
- Token thực tế của một task Full: script chỉ đo đường Lite.
- Thời gian `--run-check` trên repo lớn: mới đo ở repo nhỏ.
- Nguyên nhân gốc của timeout (F3).
- Hành vi 0-test trên cargo, go, mocha, gradle, phpunit, rspec thật.
- Rollback của F1 trên lỗi ghi thật.
- Gói Harnix chạy trên Node 18.
- H1 với `agy` thật; hợp đồng Cursor hiện hành; tên trigger JSON của Kiro.
- Các vòng import trong `src/core/global` và `context`/`tasks` có phải chỉ là kiểu không.
- 9 advisory pnpm khác do subagent báo, chưa mở từng trang.
- Số liệu audit của Codex và OpenCode: mẫu nhỏ hoặc chưa kiểm định.

## 8. Bổ sung khi lập task

- `go test ./...` in một dòng `ok` và một dòng `[no test files]` đang bị từ chối nhầm: `TESTS_PASSED` không nhận dạng dòng `ok` của Go. Kiểm bằng chính hai regex, chưa chạy Go thật.
- `learned.md` (`learned-promote.ts`) và `plan.md` (`plan-sync.ts`) có cùng kiểu đọc rồi ghi lại như F1. Suy từ mã, chưa chạy.
- `project-files.ts` chỉ so hash rồi mới ghi, nên không mất dữ liệu.
- Hoãn, không có task: F13, F17, F19, và việc đổi sàn Node, vitest, tsup.
