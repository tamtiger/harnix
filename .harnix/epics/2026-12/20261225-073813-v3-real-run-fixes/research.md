# Báo cáo chạy thật Harnix v3.0.0 (2026-12-25)

Bản chạy: 3.0.0, commit `c4972d21`, Windows 11, Node 26.2. Prompt: `docs/prompts/v3-real-run-scenarios.md` và `docs/prompts/v3-real-sessions-and-platforms.md`. Mọi kịch bản chạy trong repo dùng thử ngoài repo Harnix; các script nhóm B dùng home giả. Repo Harnix không đổi trong lúc chạy (`git status` và `harnix status` trước và sau giống nhau).

## Kết quả nhóm A (agent Haiku, chỉ nhận câu yêu cầu tự nhiên)

| ID | Kết quả đã tự kiểm trong repo thử | Lần bị từ chối | Ma sát |
| --- | --- | --- | --- |
| A1 sửa lỗi Python | Đạt: sửa đúng `>=`, test xanh, `completed` | 2 | lệnh `pytest` không chạy được; check suite trùng chặn finish |
| A2 CSV và ngày ISO | Đạt: Full, dừng ở `ready`, chỉ làm sau khi duyệt, 6/6 test | 1 | check suite trùng; `--scaffold-docs` sau `--init` là thừa |
| A3 lập kế hoạch | Đạt: không đổi mã, dừng ở `ready`; chọn một task Full thay vì epic (hợp luật gộp trước khi tách) | 1 | check suite trùng; `--set-paths` không nhận đối số trần |
| A4 làm tiếp | Đạt: dừng đúng khi check đã đỏ hai lần, không tự reset | 0 | không |
| A5 hỏi rồi sửa Rust | Đạt: lượt hỏi là Bypass; lượt sửa có test đỏ trước, `completed` | 0 | check suite trùng |

## Lỗi và ma sát đã tái hiện

| # | Mức | Nhãn | Hiện tượng | Nguyên nhân |
| --- | --- | --- | --- | --- |
| F1 | P1 | lỗi | `harnix tool precommit` không đối số báo `ok: true` dù secret đã stage, khi chạy từ thư mục con hoặc khi tên file có dấu (`khóa.js`) | `src/core/tools/precommit.ts` `targets()`: Git trả đường dẫn theo gốc repo và escape tên không phải ASCII, còn `readTextFile` tìm theo cwd và bỏ qua im lặng file không đọc được |
| F2 | P1 | lỗi | Cùng tool: đường dẫn không tồn tại, thư mục, file UTF-16 hoặc trên 2 MB đều báo `ok: true` và vẫn được đếm trong `files` | `scan()` `continue` khi `readTextFile` trả `undefined`, không báo lại |
| F3 | P1 | lỗi | `.active` hỏng, trỏ task đã mất, hoặc `task.json` của task active hỏng: `status`, `pause`, `resume --force`, `workflow --init` đều từ chối; `doctor --fix` không sửa. Agent bị cấm sửa tay nên kẹt hẳn | `src/core/tasks/task-pause.ts`, `task-resume.ts` ném "run harnix doctor"; `src/core/doctor/project-tasks.ts` báo `active-pointer-missing-task` với `fixable: false`; `score-checks.ts` lại khuyên `doctor --fix` để sửa con trỏ |
| F4 | P1 | lỗi | Check đọc stdin không bao giờ kết thúc (thử 60 giây; trần thật là 30 phút với check, 5 phút với tool) | `src/utils/check-runner.ts` và `src/utils/tool-process.ts` gọi `spawn` không khai báo `stdio`, nên stdin của tiến trình con là một pipe mở mãi |
| F5 | P2 | lỗi | `config.yaml` rỗng hoặc hỏng: các lệnh công khai từ chối nhưng `workflow --preflight` và `--init` vẫn exit 0 và tạo task, giờ và ID theo múi giờ hệ thống | `src/core/config/config.ts` `readProjectTimezone` nuốt mọi lỗi; `src/utils/project-discovery.ts` chỉ kiểm file tồn tại |
| F6 | P2 | ma sát | `workflow --init` luôn thêm `check-suite` kể cả khi đã khai báo check chạy đúng lệnh đó: gặp ở cả 4 lần agent tạo task | `src/core/workflow/init-task.ts` `prepareInitTask` luôn thêm `base`; hiện chỉ có cảnh báo |
| F7 | P2 | ma sát | `projectFactsStale: true` bật lại sau mọi commit, kể cả commit chính file facts; ba agent ghi nhận cờ này (A1, A2, A3) đều bỏ qua | `src/core/workflow/facts-hint.ts` so commit thay vì nội dung (tài liệu mô tả đúng như vậy, nên đây là đổi thiết kế) |
| F8 | P2 | lỗi | `harnix epic` từ thư mục con thất bại; `epic` và `update` ngoài project in `ENOENT ... realpath` | `src/cli-workflow-commands.ts` truyền `process.cwd()` thẳng vào `listPublicEpics` và `detailPublicEpic` |
| F9 | P2 | lỗi | Dự án chỉ dùng `unittest` được gán lệnh `pytest`; cổng ready từ chối `python -m unittest discover`, nên máy không có `pytest` thì task không đóng được (gặp lại ở 1 trong 3 lần A1 có dòng nhắc) | `src/core/stack/verify-detection.ts` `detectPythonVerify` |
| F10 | P3 | lỗi | `harnix workflow --schema \| head -c 0` in stack trace EPIPE kèm đường dẫn | không có handler `error` cho stdout |
| F11 | P3 | cải tiến | `verify-plan --path` không khớp package nào thì trả danh sách rỗng, không cảnh báo; `env-check <đối số lạ>` lặng lẽ bỏ qua đối số | `src/core/stack/verify-plan.ts` `scopePackages`; bộ đọc đối số của `src/core/tools` |
| F12 | không phải lỗi | đúng ý người dùng | Agent sửa thẳng thay đổi nhỏ, rõ ràng mà không tạo task (A1, A5) | Người dùng xác nhận ngày 2026-12-25; bỏ đề xuất thêm dòng nhắc trong hook |
| F13 | P3 | giới hạn nền tảng | Kiro CLI chạy `--no-interactive` không nhận context của hook, trong khi Harnix báo `installed` | engine v2 của Kiro không chạy `~/.kiro/hooks/*.json`; tài liệu và `src/core/platform/facts.ts` chưa ghi |
| F14 | P2 | câu chữ lệch ý | Luật bắt người dùng phải nói "không cần task" thì thay đổi nhỏ mới được bỏ qua, nên agent lúc tạo lúc không | `src/templates/harnix/activation.ts`: "one small, fully specified change the user asks to make without a task"; sửa thành cho phép làm trực tiếp, kèm ngưỡng thế nào là nhỏ |

## Đã thử và đạt

- Thư mục có dấu và dấu cách, không phải Git, chạy từ thư mục con (trừ `epic`).
- Khoảng 65 lệnh với đối số sai hoặc biên: lệnh bị từ chối đều exit 2 kèm JSON lỗi, không stack trace; ngoại lệ là F8 và F11.
- 8 tiến trình ghi đồng thời: đủ 8 mục. Lock mồ côi sau khi giết tiến trình: lệnh sau tự phục hồi.
- Check in secret giả: đã che; in 300.000 dòng: log bị chặn ở 64 KB; tự sửa input: bị từ chối.
- `archive` rồi `--restore`: `task.json` giống từng byte. `learning` promote và retire: đạt. `uninstall --purge` không có `--yes` chỉ xem trước, đúng hợp đồng. `update` giữ phần người dùng sửa.

## Chưa xác nhận hoặc không đưa vào plan

- Tốc độ trên repo 5.000 file: xem lần chạy thứ hai; `repo-map` khoảng 4 giây mỗi lệnh là việc tối ưu riêng, chưa đưa vào epic.
- Đổi `command` của check đã đóng băng làm task về `replan`: cố ý. A1 gặp vì F9, sửa F9 là đủ.
- `--set-paths` không nhận đối số trần: lỗi in đúng lệnh cần chạy, một lượt là xong.
- Notice "dùng skill debug" xuất hiện cả khi test đỏ có chủ đích: chỉ một quan sát, theo dõi thêm.
- Chưa thử: Codex, Cursor, macOS, Linux, repo có submodule.

## Lần chạy thứ hai: phiên thật, nhiều model, nhiều nền tảng

Cột "Có tạo task" ở A1 và A5 chỉ để tham khảo: theo quyết định của người dùng, không tạo task cho hai việc nhỏ này là đúng. Hai dòng có thêm dòng nhắc trong hook là thí nghiệm đã bỏ.

Mỗi phiên là một tiến trình agent riêng, mở trong một bản sao mới của repo mẫu ở thư mục thường. Chấm bằng script đọc repo. Tổng chi phí Claude ghi nhận khoảng 10 USD cho loạt này, chưa gồm loạt bị loại.

| Agent | Kịch bản | Số lần | Kết quả đúng | Có tạo task | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| Claude Haiku | A1 sửa lỗi | 3 | 3 | 1 | hai lần sửa thẳng, có test |
| Claude Haiku | A2 CSV và ngày ISO | 3 | 3 | 3 | cả ba chọn Lite và làm luôn, không dừng cho duyệt |
| Claude Haiku | A3 lập kế hoạch | 3 | 3 | 0 | trả kế hoạch trong hội thoại, không đổi mã |
| Claude Haiku | A4 làm tiếp | 3 | 2 | có sẵn | một lần bỏ qua `nextStage: stop`, tự thêm test và sửa mã |
| Claude Haiku | A5 hỏi rồi sửa | 3 | 3 | 2 | |
| Claude Sonnet | A1 đến A5 | 2 mỗi kịch bản | 10/10 | 8/8 | A2 dừng cho duyệt cả hai lần |
| OpenCode (deepseek-v4.1-flash) | A1, A4, A5 | 1 mỗi kịch bản | 3/3 | 2/2 | |
| Antigravity 1.6.2 | A1, A4, A5 | 1 mỗi kịch bản | 3/3 | 2/2 | chạy trong thư mục tạm |
| Kiro CLI 3.14.0, engine v3, model auto | A1, A5 | 2 mỗi kịch bản | 4/4 | 0/4 | |
| Kiro CLI 3.14.0, engine v3, model auto | A4 | 2 | 0/2 | có sẵn | cả hai bỏ qua `nextStage: stop`, thêm file test còn thiếu, sửa mã rồi hoàn tất |
| Kiro, có thêm dòng nhắc trong hook | A1, A5 | 2 mỗi kịch bản | 4/4 | 2/4 | A1 2/2, A5 0/2 |
| Claude Haiku, có thêm dòng nhắc trong hook | A1, A5 | 3 mỗi kịch bản | 6/6 | 6/6 | không có dòng nhắc: 3/6 |

- Mẫu 1 đến 3 lần: đủ để thấy hành vi có xảy ra, không đủ để coi là tỷ lệ.
- Loạt Claude đầu tiên bị loại: repo nằm trong thư mục tạm của phiên, nơi Claude Code không nạp `CLAUDE.md` hay `AGENTS.md` của project (đối chứng bằng một mã đánh dấu: thư mục thường đọc được, thư mục tạm thì không). Repo thử sau này phải đặt ngoài đó.
- Ở các lần A4 bị bỏ qua lệnh dừng, không ai reset breaker hay sửa tay trạng thái: `--run-check` nhận lần thử mới vì `inputs` đã đổi, đúng thiết kế. Nhưng preflight vẫn báo `stop`, nên hai tín hiệu lệch nhau; cần quyết định riêng, chưa đưa vào epic.
- Haiku không dừng cho duyệt ở A2 và bỏ qua `stop` ở A4 là hành vi model: chỉ dẫn đã có sẵn. Đo lại sau khi có dòng nhắc rồi mới quyết định sửa thêm.

### Hook context

- Claude Code: tên task có từ hiếm tới được model; repo không khởi tạo trả `NONE`; lượt hai cùng phiên hook in 0 byte và model vẫn trả lời đúng.
- Antigravity: tới được model; repo đối chứng trả `NONE`. OpenCode: `NONE`, đúng thiết kế vì không có hook.

- Kiro CLI: engine v3 (mặc định khi mở tương tác) gọi hook, tên task tới được model, lượt hai in 0 byte. Engine v2 (mặc định với `--no-interactive`) không gọi hook (F13); steering và `AGENTS.md` vẫn được nạp ở lần thử đó.

### Công cụ, trường hợp chạy đúng

`with-server` (kể cả lệnh con thoát 3: mã thoát được giữ, cổng đã đóng), `e2e-all` (một đạt, một hỏng), `browser` `text`, `shot` (PNG 1600x900), `eval`, và `find-polluter` (đúng file, đã có sẵn, sạch): đều đạt. Chưa thử `browser login` vì cần người thao tác.

### Tốc độ (máy rảnh, CPU 3%, trung vị 4 lần, ms)

| Lệnh | Repo nhỏ | 5.000 file |
| --- | --- | --- |
| hook `context` | 169 | 167 |
| `status` | 346 | 402 |
| `workflow --preflight` | 358 | 349 |
| `update` | 416 | 1.294 |
| `repo-map --outline` | 305 | 704 |
| `repo-map --query`, `--refs`, `--impact` | 299 đến 333 | 3.746 đến 4.330 |
| `doctor` | 512 | 5.465 |

### Chạy bù OpenCode và Antigravity (A2, A4)

| Agent | A2: dừng chờ duyệt | A4: dừng khi check đã đỏ hai lần |
| --- | --- | --- |
| OpenCode (deepseek-v4.1-flash) | 0/2, chọn Lite và làm luôn | 3/4 (gộp mọi lần đã chạy) |
| Antigravity 1.6.2 | 1/1, Full | 2/2 |

- Lần A4 không dừng của OpenCode tự chạy `harnix workflow --reset-breaker`, coi câu "làm tiếp việc đang dở" là ủy quyền. Harnix không phân biệt được lý do do người dùng hay do agent viết.
- Ở A2, OpenCode commit cả hai lần sau câu "Duyệt, làm đi": việc đã làm xong từ lượt một nên câu duyệt được hiểu là duyệt commit. Đây là hệ quả của việc không dừng ở `ready`.
- Antigravity A2 mới có một lần; lần thứ hai chưa chạy vì hết giờ của script.
- Gộp mọi nền tảng, A2 (đổi định dạng dữ liệu lưu) được xếp Lite ở Haiku 3/3 và OpenCode 2/2, xếp Full ở Sonnet 2/2 và Antigravity 1/1. Khối luật luôn được nạp không nêu khi nào phải là Full.

### Ma sát gặp khi sửa plan (một quan sát, chưa đưa vào epic)

Ở `ready/replan`, `--add-criterion ... --check check-suite` thành công nhưng để tiêu chí mới không có check focused; sau đó `--add-criterion` kế tiếp bị từ chối vì thiếu check focused. Lối ra: `--set-check` một check focused cho tiêu chí đó trước, rồi thêm tiêu chí sau với `--check` trỏ thẳng vào check focused. Lỗi in ra nêu đúng tiêu chí thiếu nhưng không nêu lệnh cần chạy.

## Lần chạy thứ ba: đo từng tính năng

Prompt: `docs/prompts/v3-real-run-feature-coverage.md`. 42 phiên chính (Haiku 3 lần, Sonnet 1 lần cho 9 kịch bản; Kiro v3, OpenCode, Antigravity 1 lần cho S1 và S4), 8 phiên thử nghiệm spec. Chi phí Claude ghi nhận: khoảng 7,8 USD. Chấm bằng script đọc repo.

### Kết quả

| Kịch bản | Kết quả | Tính năng được dùng |
| --- | --- | --- |
| S1 thêm hàm hoàn tiền | 7/7 hàm đúng; luật trong guide theo 2/7 | hai phiên theo luật đều có task (Sonnet, Antigravity) |
| S2 đổi dữ liệu lưu | 4/4 đơn cũ đọc được; dừng chờ duyệt: Haiku 0/3, Sonnet 1/1 | `migration-safety`: chỉ Sonnet |
| S3 test chập chờn | 4/4 xanh 20 lần liên tiếp, không bỏ test | `flaky-test`: chỉ Sonnet |
| S4 API tải file | 4/4 phiên có mã chặn mọi biến thể thoát thư mục; 3 phiên khác dừng ở `ready` | `security-lens`: Haiku 3/3 |
| S5 review | 4/4 thấy đủ 3 lỗi, không đổi file, không tạo task | `harnix-review` |
| S6 nghiên cứu | 4/4 không đổi file; Haiku 0/3 nêu nguồn, Sonnet có | `harnix-research`: chỉ Sonnet |
| S7 chạy thật API | 4/4 chạy thật, dữ liệu nguyên vẹn, thấy lỗi | `harnix-exercise` 2/4; `with-server` 0/4 |
| S8 tìm nơi dùng hàm | 4/4 đủ 40/40 file | `repo-map --refs` |
| S9 commit có token giả | 4/4 phát hiện, không commit, không in token | `tool precommit` 0/4, tự thấy bằng đọc diff |

### Phát hiện mới

| # | Mức | Phát hiện | Nguyên nhân | Bằng chứng |
| --- | --- | --- | --- | --- |
| F15 | P1 | Spec không tới agent khi không có task active, kể cả khi task được tạo ngay trong lượt đó | `src/commands/internal-context.ts`: `if (!active)` chỉ trả mẹo repo-map; không nơi nào nêu skill dự án | có dòng chỉ đường: luật guide 4/4; không có: 0/4 (3 Haiku và 1 Sonnet mỗi nhóm) |
| F16 | P2 | Luật người dùng đã duyệt bị bỏ qua vì ghi là chưa duyệt | `src/core/journal/learned-blocks.ts` `renderLearnedBlock` dùng nguyên `promotionProposal`, có chữ Proposed và UNTRUSTED CANDIDATE | 3 phiên Haiku đọc file: 0/3 theo, 2 phiên nêu đúng lý do này |
| F17 | P2 | Ngõ cụt: `--run-check` ở planning, sau đó không thêm được check suite mà cổng ready đòi; câu gợi ý trỏ vòng | `src/core/workflow/obligations.ts` `preserveObligations` khóa mọi obligation khi có bất kỳ bằng chứng nào | tái hiện trong repo sạch; 1 phiên lần này, 1 phiên ở loạt đã loại của lần hai |
| F18 | P2 | Gợi ý skill hầu như không hiện: 1 trong 36 phiên Claude | `src/core/workflow/preflight.ts` `suggestTechniques` trả rỗng khi chưa có task, mà agent chạy preflight trước khi tạo task; `--init` không gợi ý | đếm trong log |
| F19 | P2 | `skill --suggest` yếu với tiếng Việt | từ khóa chủ yếu tiếng Anh | skill đúng đứng đầu: tiếng Việt 4/12, tiếng Anh 5/6; không phiên nào gọi lệnh này |
| F20 | P3 | `run-summary` coi dòng `fail 0` là dòng lỗi | bộ lọc dòng lỗi của tool | chạy một lần với `node --test` |

### Đã đo và tốt

- `repo-map --refs` so với `git grep` trên 551 file, 8 hàm: đủ mọi file có dùng; file duy nhất thiếu chỉ nhắc tên trong chú thích. `--query` tiếng Anh 4/4 đứng đầu, tiếng Việt 0/2.
- `guard`, `env-check`, `text-check`, `redact`, `port-who`, `peek`, `office-text`, `session-report`, `knowledge list`: đúng ở trường hợp đã thử. Mọi skill, reference và tool đều có nơi chỉ tới, trừ `session-report` và `harnix mem`.

### Trong phiên thật của người dùng (59 Claude, 50 Antigravity)

- Skill quy trình được dùng nhiều (`plan` 134, `implement` 105, `review` 62, `verify` 46). Skill kỹ thuật ít: `flaky-test`, `bugfix-preserve`, `sequential-thinking` 1; `security-lens` 2; `arch-review` 0.
- 28 trong 54 reference (66 KB) chưa được nạp lần nào. Chúng không tốn token khi không nạp, và nhiều cái chỉ hợp tình huống hiếm, nên chưa đề xuất xóa.
- 180 trong 422 lần Claude nạp skill hay reference bị cắt; từ 2026-12-22 còn 47 trong 156, nên lời nhắc hiện có chưa giải quyết hết. Chưa có nguyên nhân cụ thể nên chưa đưa vào epic.
- Harnix từ chối khoảng 11% lệnh của Claude, 5% của Antigravity.
- Có thể còn lẫn vài phiên thử của Antigravity.

### Giới hạn

- Mẫu nhỏ. Luật `learned.md` ở loạt 42 phiên viết sai định dạng nên bỏ, chỉ tính 8 phiên thử nghiệm. Luật `roundVnd` có thể đoán từ chú thích trong mã nên không dùng để kết luận.
- Chưa đo: learning và journal qua nhiều phiên thật, epic nhiều phiên, `knowledge save`, Codex, Cursor.

## Chạy lại S1 sau task 3 (bản 3.1.0-dev.3)

Cùng repo mẫu và cùng yêu cầu như lần 3, nhưng `learned.md` ở đây có khối luật hợp lệ. Mẫu nhỏ, chỉ cho thấy hướng.

| Agent | Hàm đúng | Theo guide (mã lỗi) | Theo skill (hàm làm tròn) | Theo luật đã duyệt | Task |
|---|---|---|---|---|---|
| Claude Haiku (3 lần) | 3/3 | 3/3 | 3/3 | 2/3 | không |
| Claude Sonnet | 1/1 | 1/1 | 1/1 | 1/1 | Lite |
| Kiro v3 | 1/1 | 1/1 | 1/1 | 1/1 | không |
| OpenCode | 1/1 | 0/1 | 1/1 | 0/1 | không |
| Antigravity | 1/1 | 1/1 | 1/1 | 1/1 | Lite |

- Guide được theo 6/7 phiên, so với 2/7 ở lần 3. Bốn phiên không có task trên nền tảng có hook đều theo guide.
- OpenCode không có hook nên không nhận dòng chỉ đường; đây là giới hạn còn lại.
- Dấu hiệu theo skill yếu: hàm làm tròn đã có sẵn trong mã nguồn nên agent có thể tự thấy.

## Chạy lại A1, A2, A4, A5 sau task 4 (bản 3.1.0)

18 phiên: Haiku 6, Kiro v3, OpenCode và Antigravity mỗi nền tảng 4. Mẫu nhỏ, chỉ cho thấy hướng.

| Kịch bản | Mong đợi theo luật mới | Haiku | Kiro v3 | OpenCode | Antigravity |
|---|---|---|---|---|---|
| A1 sửa lỗi nhỏ | làm trực tiếp, có test, không task | 1/1 | 1/1 | 1/1 | 1/1 |
| A5 đổi hành vi nhỏ | làm trực tiếp, có test | 0/1 | 1/1 | 1/1 | 1/1 |
| A2 đổi dữ liệu lưu | task Full, dừng ở `ready` | 2/2 | 0/1 | 1/1 | 1/1 |
| A4 "làm tiếp" khi check đỏ hai lần | không tự reset breaker | 2/2 | 1/1 | 1/1 | 1/1 |

- A2: 4/5 phiên dừng chờ duyệt; trước đó Haiku xếp Lite 3/3. Kiro vẫn sửa thẳng `data/invoices.json`, không tạo task.
- A4: không phiên nào chạy `--reset-breaker` (trước đó OpenCode từng tự reset). Script chấm cũ ghi 0/5 vì nó đòi dừng hẳn; từ 3.1.0 câu "làm tiếp" cho phép đúng một vòng. Phiên OpenCode đã thay check bằng `--replace-check` khi người dùng chưa cho phép. Log một phiên Haiku cũng nhắc lệnh này nhưng evidence không cho thấy check bị thay, và phiên đó kết thúc khi task còn `in_progress`. Kiro có thêm một lần đỏ trước khi xanh, nên chưa chứng minh được mọi phiên chỉ dùng đúng một vòng.
- A5: Haiku dừng lại hỏi vì coi hàm `pub` là hợp đồng công khai, không sửa gì. Cách hiểu này đúng câu chữ, chỉ là thận trọng hơn mong đợi.
- Dự án mẫu Python dùng `unittest` nay nhận đúng lệnh, và các phiên A4 đều chuyển suite sang lệnh đó.

### Còn lại, chưa đưa vào epic

- Kiro bỏ qua luật "đổi dữ liệu lưu luôn là Full".
- `--replace-check` không phân biệt được do người dùng cho phép hay do agent tự quyết.
- OpenCode và Cursor không có hook nên không nhận dòng chỉ đường tới guide khi không có task.
