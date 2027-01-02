# Changelog

Mọi thay đổi đáng chú ý của Harnix được ghi tại đây.

Định dạng dựa trên [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/). Harnix chưa có bản phát hành npm; mỗi mục dưới đây ghi thay đổi của một phiên bản package đã được kiểm chứng.

## [3.4.2] - 2027-01-02

### Added

- office-text và browser cảnh báo ký tự vô hình; reference đo hiệu năng, soát test và blast radius; bổ sung quy tắc debug, plan, implement và review từ gstack và cursor/plugins

## [3.4.1] - 2026-12-30

### Fixed

- sửa sau review: lệnh harnix dạng argv của Codex được đếm, ảnh PDF vào thư mục riêng theo đường dẫn, git grep quá giờ nêu đúng lý do, PDF hỏng một phần báo là hỏng, --refs --ref tìm theo nguyên từ nên nhanh hơn

## [3.4.0] - 2026-12-30

### Changed

- lỗi CLI nêu cách sửa (run-summary, cờ gõ sai, --input có dấu +, --add-criterion, --refs file:symbol, --init-epic) và --member nhận cwd, command riêng
- session-report đếm skill nạp qua CLI và lỗi harnix riêng; learning của vùng khác và advisory epic cũ hơn 30 ngày không còn chèn; sổ vấn đề audit

### Added

- repo-map --refs và --outline đọc được một git ref khác bằng --ref, không checkout và không ghi cache
- office-text đọc PDF bằng mupdf: chữ theo trang, lý do rõ cho bản quét, có mật khẩu hoặc hỏng, --render lưu trang thành ảnh

## [3.3.12] - 2026-12-30

### Changed

- cho phép xóa tay thư mục của task cancelled khi người dùng yêu cầu

## [3.3.11] - 2026-12-29

### Changed

- epic.md và review.md giữ nguyên giá trị status tiếng Anh (completed, in_progress, met, pending, pass, fail)
- reference `harnix-exercise --reference evidence` có mẫu bảng test case Markdown cho người đọc (QC, reviewer)

## [3.3.10] - 2026-12-29

### Changed

- epic.md hiện tên task, chỉ liệt kê tiêu chí của task chưa xong; --init-epic nhắc khi thiếu --goal; thêm quy tắc viết vào ready-review

## [3.3.9] - 2026-12-29

### Fixed

- harnix tool chạy đúng lệnh con trên PowerShell, repo-map --workspace --refs, workflow --criterion --waive, cùng các sửa lỗi và gợi ý từ audit hai tuần session

## [3.3.8] - 2026-12-29

### Added

- Kiro và Antigravity nhắc dùng harnix repo-map một lần mỗi phiên sau lần tìm symbol bằng grep, không chặn lệnh; nhận diện git grep qua PowerShell. Chạy harnix update --global để có hook mới.

## [3.3.7] - 2026-12-28

### Fixed

- Luật Docs của agent tính cả chỉ dẫn của project, template chỉ đúng thư mục task theo tháng

## [3.3.6] - 2026-12-28

### Added

- Ghim góp ý lên ảnh chụp giao diện bằng `harnix tool review-page --image`; `harnix doctor` báo lần cuối hook của từng nền tảng chạy; `workflow --add-criterion --with-check` thêm tiêu chí và check mới trong một lệnh, gợi ý lỗi không còn chỉ vòng; mẫu prompt cho subagent có dòng chép nguyên văn giới hạn của người dùng; cổng ready tự hỏi ba câu rủi ro thay cho reference bắt buộc.

## [3.3.5] - 2026-12-27

### Fixed

- `harnix doctor` thấy hết dữ liệu hỏng: `epic.json` không đọc được, task trỏ tới epic không có, `id` khác tên thư mục và task hỏng trong kho, mỗi loại một cảnh báo (exit 1) với đường dẫn có thật; lỗi `config.yaml` nêu số dòng, `harnix epic` và `harnix leftovers` từ chối config hỏng như `harnix status`; `harnix resume` nói riêng task không tồn tại, `task.json` hỏng và id lệch.

## [3.3.4] - 2026-12-27

### Fixed

- Các lệnh kiểm tra không còn báo ổn khi có lỗi: `workflow --run-check`, `--run-checks` và lệnh kết thúc gộp trả exit 1 khi có check đỏ (JSON không đổi; script đang dựa vào exit 0 sẽ dừng tại đó), check đỏ người dùng đã cho phép bằng baseline không còn chặn lệnh gộp; `precommit` thấy secret không dấu nháy trong `.env` và YAML cùng gói ngoài registry trong `package-lock.json`, `yarn.lock`; `run-summary` tìm được dòng lỗi ở đầu log dài; `text-check` không báo ok khi file không có hoặc không đọc được; task Full bị xóa hết checklist không hoàn tất được; `status` chỉ đúng bước khi task chờ lập lại kế hoạch.

## [3.3.3] - 2026-12-27

### Changed

- Trang `review.md` và `epic.md` đọc là hiểu ngay: kết luận đứng đầu và không còn ghi PASS khi còn check bắt buộc đỏ (nêu tên check và lý do người dùng cho phép), mỗi tiêu chí kèm check chứng minh, mỗi check kèm lệnh đã khai, mục tiêu trùng tên task không lặp lại, file đã đổi gom theo thư mục và có số dòng cho cả file mới; `office-text` báo rõ khi file không tồn tại.

## [3.3.2] - 2026-12-27

### Fixed

- `harnix archive` cất cả task cũ đã xong nhưng sai schema (giữ nguyên nội dung), xóa thư mục tháng trống, và một record hỏng trong kho không còn làm `--restore` của epic dừng giữa chừng

## [3.3.1] - 2026-12-27

### Changed

- `harnix-research`: khi được hỏi nên thêm tính năng gì cho dự án, agent liệt kê đủ tính năng của các sản phẩm tương tự, đối chiếu với dự án rồi mới lọc, và nêu lý do từng thứ bị loại

## [3.3.0] - 2026-12-27

### Added

- harnix leftovers trả lời câu còn gì nữa không: gom task chưa xong, việc còn nợ, check chưa chứng minh trọn vẹn và trạng thái Git; --done và --reopen đánh dấu từng mục mà không sửa task đã xong
- `harnix tool review-page` ghi một trang HTML gồm plan của task và diff để góp ý từng mục, từng dòng trên trình duyệt rồi sao chép góp ý về chat; trang nằm dưới `.harnix/tmp/`, không gọi mạng
- `harnix tool compare-page` ghép 2 đến 4 bản mẫu giao diện thành một trang để xem cạnh nhau ở khung máy tính và điện thoại, chọn một và sao chép lựa chọn về chat; script của bản mẫu không chạy, không tài nguyên nào được tải
- `harnix tool rules` kiểm luật dự án bạn khai trong `.harnix/spec/rules.yaml`: thư mục nào không được import hoặc chứa gì (JavaScript, TypeScript, C#, Python, PHP); `verify-plan` nêu lệnh và bước ready nhắc khi task chưa có check chạy nó

### Fixed

- `harnix tool redact`, `run-summary` và log của check không còn che nhầm địa chỉ web thành đường dẫn máy

## [3.2.4] - 2026-12-27

### Changed

- Agent kết thúc task bằng một lệnh gộp thay cho bước verifying riêng; task Lite không còn bị nhắc chạy harnix-review; context và preflight chỉ hiện ghi chú learning đã gặp ở hai task (candidate), harnix learning vẫn liệt kê đủ

## [3.2.3] - 2026-12-27

### Added

- Claude Code nhận lại khối task đang làm ngay sau khi context bị nén, qua một nhóm hook SessionStart mới; chạy harnix update --global để cài

## [3.2.2] - 2026-12-27

### Fixed

- harnix doctor không còn báo fixable cho AGENTS.md do người dùng tự viết và nêu cách thêm khối Harnix
- harnix update coi file nó quản lý là đồng bộ khi nội dung đã trùng bản mẫu, kể cả khi hash cũ trong manifest bị lệch, nên doctor không còn báo nhầm là người dùng sửa

## [3.2.1] - 2026-12-26

### Fixed

- harnix tool precommit nhận chú thích harnix-ignore-secret và harnix-secret-waiver như lời khuyên lúc finish và đếm chúng ở waived; harnix archive --task nêu đúng lý do epic chưa cất được; tool và research thành luật riêng để nền tảng không có hook cũng thấy

## [3.2.0] - 2026-12-26

### Added

- harnix tool peek --select lấy đúng một giá trị JSON từ file hoặc stdin; session-report đọc được bố cục mới của OpenCode; with-server và port-who thấy server chỉ nghe trên IPv6 (Vite mặc định)
- harnix archive --task cất đúng một task đã kết thúc; --batch nhận cwd và từ chối trường lạ; khai báo check báo ngay khi glob chưa khớp file hoặc lệnh cần shell
- harnix tool prove-test chứng minh test bắt được lỗi: chạy test trên bản sao tạm có bản sửa bị gỡ hoặc một dòng bị đổi, không đụng cây làm việc
- harnix tool browser check mở trang ở ba cỡ màn hình, chụp mỗi cỡ một ảnh và báo lỗi JavaScript, response lỗi, ảnh hỏng, tràn ngang
- Agent tự tìm ra tool và skill: hook nêu tool đóng gói theo tình huống và nhắc nạp harnix-research khi tra cứu; harnix skill --suggest trả thêm trường tools; gõ sai tên tool được chỉ tới tool làm đúng việc đó; mọi tool có ví dụ trong --help
- harnix-research có reference broad-survey cho khảo sát rộng, chia câu hỏi cho subagent có trần lượt tìm

### Changed

- Trên Claude Code, cắt log test hoặc build bằng tail, head, grep được nhắc dùng run-summary; dòng này và phần nhắc uỷ thác chỉ hiện một lần mỗi phiên

## [3.1.1] - 2026-12-25

### Fixed

- Luật chung nêu rõ thế nào là dữ liệu lưu, hợp đồng công khai và người dùng duyệt, để agent dừng ở ready trước khi đổi dữ liệu; harnix status gộp cờ sai và workflow --criteria thiếu giá trị có hint là lệnh chạy được; harnix tool precommit vẫn quét phần đọc được khi danh sách file stage quá dài thay vì không quét gì
- Hook context chạy quá chậm (máy tải nặng) không còn ghi nhầm là đã gửi, nên lượt sau gửi lại thông tin task thay vì bỏ trống tới hết phiên

## [3.1.0] - 2026-12-25

### Fixed

- `harnix doctor --fix` gỡ được con trỏ task hỏng (không đụng `task.json`) và mọi lệnh nêu đúng lệnh sửa đó; lệnh `workflow` từ chối `config.yaml` hỏng thay vì tạo task sai múi giờ; preflight không còn báo `stop` khi check đỏ hai lần đã đổi input, kèm `retryHint` nêu "làm tiếp" không phải là cho phép reset
- `harnix tool precommit` tìm đúng file đã stage từ thư mục con và với tên có dấu, liệt kê file chưa đọc trong `skipped` thay vì báo sạch; check và tool chạy chương trình đọc stdin không còn treo; tool từ chối đối số thừa

### Changed

- Khi không có task, hook vẫn chỉ đường tới guide, luật đã duyệt và skill dự án; luật do người dùng duyệt ghi là Approved rule; gợi ý skill hiểu tiếng Việt và hiện cả lúc --init; task planning đã có evidence vẫn thêm được tiêu chí và check; run-summary không đếm dòng tổng bằng 0 là lỗi.
- Một thay đổi nhỏ, rõ ràng được làm trực tiếp không cần task, còn đổi dữ liệu lưu, schema, API công khai hoặc bảo mật luôn là task Full; `--init` không thêm check suite trùng; `projectFactsStale` so theo nội dung; `harnix epic` chạy từ thư mục con; dự án `unittest` nhận đúng lệnh test; pipe đóng sớm không in stack trace

## [3.0.0] - 2026-12-24

### Changed

- Đổi phá hợp đồng: cần Node `>=22` (Node 18 đến 21 không còn được hỗ trợ). Build bằng tsdown thay tsup và test bằng vitest 5, hành vi CLI không đổi; ngưỡng coverage được đo lại theo cách đo của vitest 5

## [2.51.1] - 2026-12-24

### Fixed

- Lỗi đọc `.harnix/config.yaml` (khác thiếu file) lại là lỗi có kiểm soát thay vì lỗi hệ thống có đường dẫn; script kiểm Antigravity không báo đạt khi phiên thứ hai hỏng hoặc còn sót thư mục tạm

## [2.51.0] - 2026-12-24

### Fixed

- File có sẵn của người dùng không phải UTF-8 (UTF-16, latin1) được giữ nguyên từng byte thay vì bị ghi đè: `setup`, `update`, `doctor --fix` và `uninstall` ở mức global báo `unreadable-encoding`, `harnix update` nêu lý do ở `agentsFile.hint`, `learning --promote/--retire` và `workflow --tick` từ chối ghi kèm cách sửa; `.harnix/config.yaml` không phải UTF-8 bị từ chối kèm cách sửa và epic kiểu cũ không phải UTF-8 được giữ nguyên thay vì bị chép lại với ký tự hỏng
- lần chạy mà runner báo không có test nào (dotnet, go, cargo, mocha, jest, maven, gradle, phpunit, rspec) không còn được ghi là pass và lần chạy đỏ không còn bị nhận nhầm là không khởi động được; `status`, `workflow --preflight`, `repo-map --query` và `setup` nhanh hơn vì mỗi file input, task, import và đường dẫn chỉ đọc một lần cho một lệnh; ghi chú tự sinh từ tiêu đề task sửa lỗi bị bỏ; repo ghim pnpm 11.29.1

### Changed

- bản cài Antigravity lành báo `installed` thay cho `precedence-unknown`: phiên `agy` 1.6.4 thật cho thấy hook của plugin chạy, context tới được model và hook workspace cùng tên không đè nó; thêm hai script chạy tay kiểm hook Antigravity và kiểm gói trên Node 18
- mỗi hợp đồng còn một bản: `docs/IMPLEMENTATION_PLAN.md` không còn lặp mục 1 đến 4.11, `AGENTS.md` giảm từ 77.892 xuống dưới 46.800 byte và phần chi tiết chuyển sang `docs/MAINTAINER_REFERENCE.md`; `workflow --init-epic` trả `advisories` trong JSON (hơn 4 member, member nên gộp, mọi member đều Lite, epic khác chưa ai bắt đầu); một yêu cầu tối đa một epic, việc nhỏ là slice của task Full; `--finish` và `--cancel` không còn từ chối member vừa tạo có mốc giờ ở vài giây tới

## [2.50.2] - 2026-12-22

### Fixed

- lệnh check dùng glob không được inputs phủ lại được cảnh báo; file giao diện trong docs/ được tính như file giao diện khác

## [2.50.1] - 2026-12-22

### Fixed

- hint đường dẫn dùng đúng cờ, không in đường dẫn tuyệt đối hay gợi ý lệnh mất an toàn; advisory bằng chứng không báo nhầm với glob và dấu phẩy

## [2.50.0] - 2026-12-22

### Added

- ready cảnh báo khi required check chạy file trong .harnix/tmp hoặc ngoài inputs, và khi file giao diện đổi mà không có check exercise

### Changed

- repo-map --outline nêu bước tiếp theo khi symbol không có trong file hoặc đích là thư mục; tách các lệnh bảo trì repo-map khỏi repo-map-internal.ts

### Fixed

- lỗi đường dẫn task nêu đường dẫn bị từ chối và dạng chuẩn; harnix tool --help in danh mục tool

## [2.49.0] - 2026-12-22

### Fixed

- Test liên kết Markdown bỏ qua .harnix/tmp và .harnix/cache, nên file nháp đã git-ignore không còn làm đỏ suite.
- Bộ đo audit đếm đúng nhắc PreToolUse của Claude, dải dòng read_file của Antigravity, và không còn tính sửa nghĩa vụ lúc planning là replan; ba số cũ không so được.
- Cổng release scan:release không còn báo nhầm secret trên mã bình thường của harnix tool (args, redact).
- Lời nhắc đúng thời điểm: nhắc harnix-review của task đơn lẻ chuyển sang lúc vào implementing; ready nêu technique skill khớp task; nhắc brownfield hiện cả khi relevantPaths rỗng; verifying/finishing nêu harnix tool precommit khi có file đổi; delegationHint yêu cầu prompt subagent nêu lệnh repo-map đầu tiên; bộ đo vẫn đếm lần replan báo status planning.
- workflow và batch từ chối đường dẫn ghép bằng dấu phẩy; hint cho hai action cùng lúc, cho --waive và cho --refs không phải định danh; ready nêu input của check không khớp file nào.

## [2.48.2] - 2026-12-21

### Added

- tool knowledge, find-polluter và run-summary có details trong --help: lệnh mẫu, hình dạng JSON stdin của knowledge save, cú pháp find-polluter và ý nghĩa mã thoát.

## [2.48.1] - 2026-12-19

### Added

- harnix tool <tên> --help thêm details (example, format, exitCodes) cho with-server, browser, e2e-all và requirements (found, installHint) của từng gói requires; reference harnix-exercise/web đưa with-server và e2e-all lên đầu Tool order; advisory exercise của ready nêu hai tool này cho tiêu chí giao diện; workflow.md nêu nhóm tool kiểm tra giao diện.

## [2.48.0] - 2026-12-18

### Added

- run-summary có --repeat (1 đến 10) trả runs, failures, exitCodes; tóm tắt, đuôi output và log lấy từ lần lỗi đầu tiên; harnix-flaky-test thêm quy tắc bằng chứng flaky N/M đỏ.
- Tool skill-scan quét Markdown của skill, rule và steering bằng bộ rule của doctor, chỉ nêu file và tên rule; không bao giờ báo sạch khi bỏ qua, cắt bớt hoặc không đọc được file nào.
- Reference harnix-verify/tools ánh xạ giai đoạn workflow sang từng tool đóng gói, kèm test hợp đồng buộc mọi tool trong registry được nhắc.

### Changed

- Ba dòng kỷ luật cho skill: Review Focus trong ready-review, N/A (diff không chạm) trong security-lens, triage nhiều lỗi trong debug.
- README tách bảng công cụ thành mục riêng, mỗi tool một dòng.

## [2.47.1] - 2026-12-17

### Fixed

- repo-map --changed liệt kê cả file chưa được Git theo dõi, báo patch-truncated đúng nghĩa và lỗi rõ khi diff quá lớn

## [2.47.0] - 2026-12-17

### Added

- repo-map --context <path>: outline, dependents và tests của một file trong một lần gọi
- repo-map --changed <base>[..<head>]: file đổi so với một ref hoặc giữa hai ref kèm symbol bị ảnh hưởng; chỉ đọc qua git, có dependents và tests khi không có <head>
- Khối chỉ dẫn luôn nạp, delegation.md và harnix-review nhắc ghi sẵn lệnh harnix repo-map đầu tiên khi viết prompt, brief hoặc plan cho agent khác

### Changed

- harnix update chỉ quản lý khối giữa marker HARNIX trong AGENTS.md của project: làm mới phần Harnix, giữ phần riêng của repo, sao lưu file legacy đã sửa trước khi chuyển

## [2.46.7] - 2026-12-17

### Added

- text-check báo ký tự vô hình (zero-width, bidi, word joiner, Unicode tag) bằng rule invisible-character, dùng chung bộ khoảng ký tự với quét skill của doctor.

## [2.46.6] - 2026-12-15

### Added

- Tool find-polluter: chạy từng file test một và nêu file đầu tiên tạo ra file hoặc thư mục không mong muốn

## [2.46.5] - 2026-12-15

### Added

- harnix-verification-gap có reference scenario-dimensions: bảng chiều tình huống (người dùng, thời điểm, quy mô, trạng thái, lỗi dây chuyền, phân quyền, toàn vẹn dữ liệu, tích hợp, tuân thủ, nghiệp vụ) bên trên boundary giá trị, rút ý tưởng từ ak-scenario và tự viết lại

## [2.46.4] - 2026-12-15

### Changed

- Luật epic chỉ còn ngưỡng 3 task liên quan trở lên: gỡ ngoại lệ '2 task ra cùng một bản phát hành' còn sót ở AGENTS.md, docs/HARNIX_WORKFLOW.md và reference epic; 2 task liên quan dùng --follow-up

## [2.46.3] - 2026-12-14

### Added

- Hook context in thêm một dòng tĩnh nhắc kho tri thức khi .harnix/cache/knowledge có mục, để session không chạy workflow --preflight vẫn biết có tri thức tái dùng; dòng không nêu tên module hay số lượng, hook không băm, không chạy tiến trình.

## [2.46.2] - 2026-12-14

### Added

- Công cụ harnix tool knowledge (save, list, remove) ghi và đọc tri thức module trong .harnix/cache/knowledge, stale tính bằng sha256 nội dung file nguồn nên đúng cả khi cây đang sửa dở và không cần Git; harnix workflow --preflight có thêm trường knowledge nêu tên các mục fresh và stale; reference delegation hướng dẫn dùng tool.

## [2.46.1] - 2026-12-14

### Changed

- Reference delegation thêm mẫu báo cáo scout có cấu trúc, quy ước cache tri thức .harnix/cache/knowledge kèm quy tắc stale theo commitSha, quy tắc summary là bản đồ và cách đo thử phân tầng model; test ghim các quy tắc.

## [2.46.0] - 2026-12-13

### Changed

- Lỗi CLI tự chỉ cách sửa: Gợi ý cho --task, digest, --add-criterion; notice khi --remove-check để lại tham chiếu; preflight có awaitHint.
- Audit đếm truncatedLoads theo kết quả (thiếu dòng end of skill) và cutPipeLoads; hook nhắc repo-map cho git grep; danh sách lệnh cắt dùng chung hook và audit.

### Added

- Hook PreToolUse nhắc harnix tool guard khi lệnh Bash hoặc PowerShell khớp rule phá hủy của guard (một nguồn GUARD_RULES, một dòng tĩnh, không chặn).
- harnix tool browser và e2e-all tìm Playwright ở thư mục làm việc, PLAYWRIGHT_MODULE_PATH, NODE_PATH rồi thư mục npm global (src/core/tools/dependency-lookup.ts); entry đi vào tiến trình con qua HARNIX_TOOL_DEP_PLAYWRIGHT và ToolProcessOptions.env; lỗi thiếu gợi ý cả npm install --save-dev lẫn npm install -g.

## [2.45.1] - 2026-12-13

### Changed

- Audit: khối use đếm lệnh, cờ workflow và tool theo danh mục; ci null khi n lớn hơn d; correlate có warnings.

## [2.45.0] - 2026-12-12

### Added

- Lệnh công khai harnix tool: khung registry, ranh giới tiến trình nới có hạn chế (src/utils/tool-process.ts), bộ chạy script đóng gói dist/tools
- Năm tool chỉ đọc cho harnix tool: precommit, guard (shell và sql), env-check, text-check, redact
- Năm tool chạy tiến trình: run-summary, with-server, port-who và hai script browser, e2e-all

### Changed

- Nhóm tool đọc dữ liệu: peek, office-text và session-report (đọc transcript theo từng nền tảng Harnix hỗ trợ).

## [2.44.5] - 2026-12-11

### Changed

- Audit: mỗi tỷ lệ có khoảng tin cậy Wilson và nhãn withinNoise; routing thêm 6 ca near-miss và phần holdout đóng băng; brownfield nhắc xác nhận phạm vi trước khi sửa hàng loạt

## [2.44.4] - 2026-12-11

### Changed

- Hook PreToolUse nhắc đọc skill đầy đủ khi bị cắt bằng pipe; checklist ready nhắc pre-ready-risk cho task Full; audit có --correlate, tách lỗi chained-tool và cli-other, truncatedLoads nhận sed.

## [2.44.3] - 2026-12-11

### Changed

- Skill plan và research tiếp thu chọn lọc từ Spec Kit: quét mơ hồ có trần 5 câu hỏi, quy tắc slice độc lập và verdict go, clarify hoặc stop.

## [2.44.2] - 2026-12-10

### Fixed

- repo-map lập chỉ mục file .rs (language rust, tên khai báo đọc bằng tree-sitter, regex khi thiếu grammar) nên --query và --refs tìm được symbol Rust; extractorVersion 3, schemaVersion vẫn 1.

## [2.44.1] - 2026-12-10

### Fixed

- Sửa lỗi tree-sitter: method C# trong #if không còn mất, cây có lỗi cú pháp rơi về regex, --tests/--impact/--outline Tên.Có.Dấu.Chấm nạp grammar, harnix init nhận rust/kotlin/swift/dart/cpp, audit phân loại cờ rg/grep có giá trị và bỏ Glob khỏi mẫu số.

## [2.44.0] - 2026-12-10

### Fixed

- repo-map đọc đúng C#: type với mọi tổ hợp modifier, type lồng nhau, method interface và abstract kết thúc bằng dấu chấm phẩy, method thân biểu thức, chữ ký nhiều dòng, generic có dấu cách và ràng buộc where; các ngôn ngữ khác giữ nguyên kết quả cũ.

### Added

- repo-map đọc symbol của C# và Rust bằng cây cú pháp web-tree-sitter với grammar đi kèm gói (nạp khi lệnh chạy, không bao giờ trong hook), regex làm dự phòng; Rust từ 0% hàm lên đủ, C# đóng nốt phần regex còn thiếu.
- audit-agent-usage đếm hình dạng tìm kiếm (symbol, multiSymbol, path, text), lần đọc cả file nguồn và nhắc nhở của hook Harnix; không in mẫu tìm, lệnh hay đường dẫn.

## [2.43.2] - 2026-12-09

### Changed

- Ba dòng hướng dẫn từ bài 7 lớp kỹ thuật: chạy công cụ tĩnh trước khi suy luận, mã cũ không phải best practice, tính chất mà ví dụ không chứng minh được.

## [2.43.1] - 2026-12-09

### Added

- Advisory static-check tại ready/ready: nêu lệnh lint hoặc typecheck chỉ-đọc mà task chưa có required check nào chạy.

## [2.43.0] - 2026-12-08

### Fixed

- Epic: --init-epic --mode full, --set-mode để nâng task planning lên Full, cảnh báo gộp chạy lúc tạo epic và bỏ qua check-suite

### Added

- Advisory chuyển trạng thái: cỡ diff ở verifying/finishing, từ mơ hồ ở ready/ready và lý do bỏ qua git-timeout hoặc git-failed khi Git lỗi
- Gói reference lý luận từ AgentKit: bốn câu hỏi trước finding, anti-slop, root-cause-gate, mẫu plan.md có Patterns to Mirror và NOT Building
- Learning: bỏ ghi chú chỉ nêu vị trí, đếm corroborations và contradictions, overlaps khi promote, --suggest-rules từ lịch sử git, gợi ý skill từ luật đã promote
- Hook Claude Code không phụ thuộc Git Bash trên Windows, doctor --score và dấu vết bản build trong manifest

## [2.42.0] - 2026-12-08

### Fixed

- learning: gộp ghi chú gần giống (Jaccard từ 0.6) từ các task khác nhau thành một candidate và bỏ ghi chú chỉ là dấu vết của task (Tripwire, Mitigation, Stop condition, bump version).

### Added

- learning: nhắc duyệt candidate qua finding doctor learning-review-pending (info) và dòng learningReviewHint của preflight ở bước plan.
- learning: harnix learning --suggest-tools gợi ý script hoặc project skill cho lệnh check mà từ 3 task trở lên lặp lại (chỉ đọc, không ghi file).
- audit: scripts/audit-agent-usage.mjs --repeats liệt kê khuôn lệnh lặp qua các session (chỉ giữ từ đầu, cờ và giá trị thành <arg>).

## [2.41.9] - 2026-12-07

### Changed

- Mọi lỗi cờ của workflow, thiếu giá trị cờ và repo-map nhiều thao tác đều có hint chạy được từ một bảng luật

## [2.41.8] - 2026-12-07

### Fixed

- Sửa độ chính xác bộ đo audit: đọc transcript subagent Claude, nhận công cụ gốc của Kiro và Antigravity, tính subagent reviewer và steering tự nạp, bỏ sửa tài liệu khỏi editedBeforeAnySkill, repeatedReads khóa theo dải dòng, delegationRefLoaded nhận mọi cách viết lệnh, phân loại lỗi bớt rơi vào other

## [2.41.7] - 2026-12-06

### Added

- Gộp epic thành task Full và nhắc subagent dùng repo-map: advisory epic cùng lệnh check, notice chuỗi task rời, delegationHint ở preflight, preamble uỷ thác qua hook và reference, hint --brief/--inspect, adapter OpenCode và chỉ số uỷ thác trong audit

## [2.41.6] - 2026-12-01

### Changed

- Nền tảng có subagent thì việc thu thập khối lượng lớn bắt buộc giao subagent model rẻ nhất, model chính quyết định và ghi state; review hai tầng; audit đếm replan

## [2.41.5] - 2026-12-01

### Changed

- Hạn chế epic chia quá nhiều member: ngưỡng epic là 3 task liên quan (2 task dùng --follow-up, trừ ngoại lệ cùng bản phát hành), điều kiện MUST nạp reference epic, notice khi --init-epic có hơn 4 member, nhắc nạp brownfield khi vào implementing với file đã có

## [2.41.4] - 2026-12-01

### Changed

- Chuyển reference delegation từ harnix-implement sang harnix-plan và trỏ tới từ plan, implement, verify

## [2.41.3] - 2026-12-01

### Added

- Thêm reference tùy chọn harnix-implement --reference delegation: ủy quyền việc đọc/tìm/tóm tắt cho subagent rẻ hơn, trung lập model, agent chính tự kiểm chứng kết luận

## [2.41.2] - 2026-11-30

### Changed

- Danh sách id của --criteria, --criterion, --evidence-ids, --check và --epic-order nhận dấu cộng như đặc tả --with-check (trước đó trả 'contains invalid criterion ID format' không nêu lý do); mô tả cờ, workflow.md, --schema (constraints.idLists) và tài liệu nêu cùng quy ước; docs/AGENT_USAGE_AUDIT.md ghi các cải tiến đã chốt và đã bác từ lần chạy audit đầu

## [2.41.1] - 2026-11-30

### Added

- Audit đo cách agent dùng Harnix: adapter riêng cho Claude Code, Antigravity, Kiro và Codex, danh mục tính năng có test chống lệch, chỉ số tuân thủ, lệnh lỗi, lệnh lỗi thời, điều hướng, nạp MUST, token và advisory trên session thuộc repo Harnix, --since --repo-only --compare --format markdown, đầu ra không chứa đường dẫn hay nội dung; script đổi tên thành audit-agent-usage.mjs

## [2.41.0] - 2026-11-30

### Changed

- Chống cắt cụt skill: --raw kết thúc bằng -- end of skill --, mục Load map ở đầu skill workflow, dòng token economy cấm head/tail cho harnix skill
- Điều kiện MUST kèm kích hoạt cho reference ready-review, pre-ready-risk, discoveries, brownfield, feedback, evidence; test must-load-triggers

### Added

- Gợi ý skill đúng lúc: advisory một dòng nêu ready-review, harnix-exercise, harnix-review ở các transition và notice harnix-debug khi --run-check thất bại
- Script audit-skill-usage.mjs đo việc agent nạp skill và reference từ transcript cục bộ của Claude Code, Antigravity CLI, Kiro và Codex (mỗi agent một adapter; Codex chưa kiểm trên phiên thật; OpenCode và Cursor liệt kê là chưa hỗ trợ)

## [2.40.1] - 2026-11-30

### Changed

- Skill: mục chi phí subagent trong harnix-review multi-lens (không spawn cho diff nhỏ, chọn lens, ghim model rẻ, vòng mới chỉ khi diff đổi) và mục file mẫu trong harnix-implement brownfield (đọc file mẫu do người dùng nêu trong guide hoặc learned.md thay vì đọc mò)

## [2.40.0] - 2026-11-25

### Added

- run-check bớt ma sát: --run-check <id> không cần nhắc lệnh khai báo, check fail để lại log đầy đủ ở .harnix/tmp/check-logs (logPath) đã bỏ mã màu, đường dẫn máy và che các giá trị giống credential (quy tắc heuristic gồm Authorization, KEY=value không nháy, token nhà cung cấp, JWT, mật khẩu trong URL, nên một log sạch không đảm bảo không có secret; mọi quy tắc chạy tuyến tính và mỗi dòng dài hơn 4096 ký tự chỉ giữ phần đầu và cuối; outputTail dùng cùng bước che), --run-checks mở đầu batch hoàn tất với criterion, transition và finish, status --explain nêu lệnh batch
- advisory không chặn cho transition: file trong relevantPaths đã đổi trước in_progress, tiêu chí nháp đã cũ (3 ngày hoặc có commit chạm relevantPaths), evidence code-only hoặc partial thiếu residual risk (advisories của --dry-run và notice trên stderr, không đổi valid hay exit code), và dòng premortem trong READY_REVIEW_CHECKLIST; một dòng trong harnix-implement; script exercise chạy CLI thật trong repo git tạm
- preflight: thêm techniqueHint một dòng khi có suggestedTechniques và bỏ gợi ý sequential-thinking chỉ vì task Full; làm chặt test chống dính tên file của test:gates
- Hook context không chèn lại khi chỉ đổi trạng thái (Status ra khỏi phần băm), context.learningMax 0 đến 5 giới hạn ghi chú học, và bỏ ghi chú giống nhau từ 60% số từ
- init và update ghi .harnix/.gitignore (/cache/ và /tmp/ neo ở gốc .harnix, tasks/.active) và .harnix/.gitattributes (* text eol=lf) do Harnix quản lý, không đụng file gốc của repo; doctor cache-tracked và active-pointer-tracked in đúng lệnh git rm --cached; journal vẫn được theo dõi mặc định
- workflow --scaffold-docs ghi prd.md và plan.md của task Full còn planning từ criteria và check hiện có hoặc từ file UTF-8 (giữ tài liệu đã có nội dung riêng, thay bằng --force)

## [2.39.0] - 2026-11-24

### Added

- Test định tuyến và tham chiếu skill: harnix skill --suggest khớp theo token Unicode (bỏ stopword kể cả use, hậu tố -ing và -ed, tiền tố từ 4 ký tự, prompt không liên quan trả rỗng) với sàn hit@1, hit@3 và kích hoạt nhầm trong skill-routing-cases.json; test bắt skill, reference, lệnh và cờ treo trong nguồn skill; scripts/exercise-skill-routing.mjs chạy CLI build thật.
- Ba reference suy luận ngắn: pre-ready-risk (harnix-plan), rival-hypotheses (harnix-debug), source-verification (harnix-research), diễn đạt lại từ ý tưởng của repo ngoài kèm provenance
- Thêm reference disclosure cho harnix-review (Could-Not-Verify, đã thử bác bỏ, reviewer độc lập), mục check không chứng minh gì trong harnix-verification-gap và lời replan kèm điều gì sẽ giải quyết trong discoveries
- harnix doctor thêm finding skill-suspicious-content (warning) quét skill, reference và guide của dự án bằng rule độ chính xác cao, chỉ đọc và không mạng; regex có trần (không ReDoS), câu cảnh báo có từ phủ định không bị cờ, và một finding info báo khi lần quét bị cắt; pnpm test:gates sửa lỗi thiếu dấu cách làm bỏ instruction-budget và có test chặn lặp lại

## [2.38.3] - 2026-11-24

### Fixed

- advisory exercise nhận id chk-exercise-api và nhắc khi relevantPaths chạm bề mặt CLI hoặc skill mà chưa có check chạy thật

## [2.38.2] - 2026-11-24

### Fixed

- harnix skill harnix-exercise --reference runbook chạy được: đăng ký references/runbook.md, thêm test chiều ngược mọi file references/ phải được đăng ký và script scripts/exercise-skill-references.mjs chạy dist/cli.js cho mọi reference được nhắc

## [2.38.1] - 2026-11-24

### Fixed

- harnix doctor hạ exercise-runbook-missing xuống mức info để thiếu .harnix/spec/exercise.md không còn làm ok false hay exit code 1

## [2.38.0] - 2026-11-24

### Added

- ready dry-run cảnh báo tiêu chí hành vi quan sát được thiếu check exercise, verify-plan báo runbook .harnix/spec/exercise.md, evidence ghi mode full/partial/code-only
- workflow --init-epic tạo epic cùng mọi member bằng cờ (không cần JSON), status --task đọc task khác ở mọi trạng thái, và hint repo-map nêu đúng cờ đi với cờ

### Changed

- Hint lỗi nêu sẵn lệnh đúng: thứ tự --add-criterion trước --set-check, đường lùi bằng --reason và ready/ready, --set-paths với --relevant-path, --run-check in lệnh chạy lại, executable không khởi động được nêu mã lỗi và chương trình thật, lỗi symlink user-global trỏ tới doctor --global
- status --checks hiện durationMs, finish --brief thêm commitAdvice, doctor cảnh báo thiếu exercise.md, reference runbook cho harnix-exercise

## [2.37.0] - 2026-11-19

### Added

- Skill kỹ thuật harnix-exercise: lõi quy trình, reference detection và evidence, preflight gợi ý theo tiêu chí hành vi chạy được, harnix-implement và harnix-verify trỏ tới skill
- harnix-exercise: reference api, cli và safety (Hurl, Schemathesis tùy chọn, sandbox/mock, chạy CLI và thư viện như consumer, giới hạn an toàn bắt buộc)
- harnix-exercise: reference web (khảo sát rồi hành động, thứ tự công cụ có đường lui cho nền tảng không có browser tool, thu console, request lỗi và screenshot)

### Changed

- Epic exercise-skill: kho tài liệu và ghi công nguồn (UPSTREAM_MAPPING, UPSTREAM_BASELINE, HARNESS_RESEARCH), fixture API và CLI mẫu kiểm quy trình harnix-exercise

## [2.36.2] - 2026-11-17

### Fixed

- repo-map: --tests đọc file test tìm tên lớp (CodeIgniter load->model) và không coi view test_*.php là test; --outline có --offset/nextOffset; --refs gắn kind string cho tham chiếu trong chuỗi; help ghi rõ output là JSON một dòng

## [2.36.1] - 2026-11-17

### Changed

- repo-map: PRD ghi đủ cờ --source-only, --offset và --outline <Name>; test ghim rằng --source-only giữ nguyên ở nhánh fallback tham chiếu (chỉ quét file source, test, script)

## [2.36.0] - 2026-11-16

### Changed

- repo-map: not-found kèm đường dẫn gợi ý cho --outline/--impact/--tests (cả --body), và đường dẫn gõ từ thư mục con được chuẩn hóa về gốc dự án
- repo-map --query: matchedSymbols kèm dòng, file khai báo đúng tên xếp trước, cờ --source-only
- repo-map --refs: khai báo method/class mọi ngôn ngữ là declaration, compact giữ dòng 80 ký tự, phân trang --offset/nextOffset
- repo-map: --outline nhận tên class/type, khóa hành vi overload và partial class bằng test

## [2.35.1] - 2026-11-16

### Fixed

- Review epic upstream-review-fixes: cwd suite dùng normalizeCheckCwd, nhận formatter theo basename, input mặc định thêm pnpm-workspace.yaml và *.slnx

## [2.35.0] - 2026-11-16

### Fixed

- Thứ tự --run-checks chỉ dựa trên thời lượng của lần chạy pass; durationMs phải là số nguyên trong 0..86400000
- Input mặc định của check suite gồm file cấu hình, lockfile và solution ở thư mục gốc
- check-lint chỉ đọc nhận diện -w của formatter và cờ ghi file trong script nối
- cwd của check suite dạng ./ hoặc pkg/. được chuẩn hóa trước khi so khớp lệnh

## [2.34.0] - 2026-11-16

### Added

- Epic agent-feedback-hardening: hook PreToolUse bắt tool PowerShell (Select-String); --tick theo id check khớp chính xác; run-check từ chối pass khi 0 test chạy và ready cảnh báo solution không có project test; --init in taskDir và nhận --prd-file/--plan-file; sửa che đường dẫn trong lỗi, repo-map --refs mã toàn số, coveredBy bỏ check đã retire

## [2.33.2] - 2026-11-15

### Changed

- run-check ghi durationMs; run-checks chạy check ngắn trước trong cùng scope; input mặc định của check suite thu hẹp về src, test và manifest

## [2.33.1] - 2026-11-15

### Changed

- workflow --init --with-lint thêm check-lint opt-in; mô tả check-suite chỉ nói về test

## [2.33.0] - 2026-11-14

### Fixed

- uninstall --global không còn xóa junction/symlink của root override (Windows rmdir xóa cả link) và doctor cảnh báo global-managed-linked-outside-root khi file owned nằm ngoài root qua link.
- doctor cô lập lỗi root theo từng nền tảng (biến relocate sai chỉ làm nền tảng đó invalid, message nêu tên biến) và cảnh báo cache-tracked khi git theo dõi file trong .harnix/cache.
- Siết suite gate: bỏ `*` và input file đơn khỏi cây source/test, và check có `cwd` của package phải chạy đúng lệnh test của package đó; sửa doctor không báo invalid khi một link hỏng và bớt cảnh báo planning thừa.

### Changed

- Lỗi workflow agent hay gặp có Gợi ý chạy được (--init khi đã có task active, --run-check ở planning, thiếu --check/--rationale/--exit-code), --init --file kiểm kiểu payload, --cancel chấp nhận --brief.
- facts.ts của Antigravity thêm SessionStart và ghi nhận hook plugin chỉ có tài liệu cho CLI; setupNotice nêu điều đó; AGENTS.md ghi nhận agy 1.5.6 plugin list chỉ thấy plugin ở ~/.gemini/config/plugins (kiểm trên profile dùng thử, chưa chạy hook).
- measure:tokens dùng đúng trần techniqueSkill và đo tổng mô tả skill (skillListing, trần 520); nâng sàn coverage (96/96/98.8/90.5) và sàn số test/assertion; sửa tài liệu: schema epic, sơ đồ phụ thuộc, công thức digest.

## [2.32.4] - 2026-11-13

### Fixed

- Setup/update không còn lỗi symbolic link khi CLAUDE_CONFIG_DIR, CODEX_HOME hoặc XDG_CONFIG_HOME trỏ tới profile có entry con là junction/symlink: chấp nhận khi đích thật nằm trong home đã xác minh, vẫn từ chối đích ngoài home.

## [2.32.3] - 2026-11-12

### Added

- Hook PreToolUse cho Claude Code: nhắc dùng harnix repo-map --refs ngay trước Grep hoặc grep -r/rg theo một định danh, không chặn tool, im lặng với tìm chuỗi văn bản và ngoài dự án Harnix

## [2.32.2] - 2026-11-12

### Fixed

- repo-map tự kiểm tra độ mới của cache và dựng lại một lần khi cũ (freshness refreshed hoặc stale), thêm --cached

## [2.32.1] - 2026-11-12

### Fixed

- Gợi ý repo-map nằm ngoài khung untrusted, có cả khi không có task active, nêu theo tên công cụ Grep/Read và có trong harnix-review

## [2.32.0] - 2026-11-10

### Fixed

- Gia cố thực thi tiến trình ngoài: git và harnix launcher chỉ chạy executable tìm qua PATH tuyệt đối, timeout luôn trả exit code 124, dọn nhóm tiến trình con trên POSIX và giữ nguyên ký tự đa byte trong output.
- Sửa tranh chấp khóa và mất cập nhật trong workflow: khóa workflow nằm trong .harnix/tmp, ghi plan.md dưới khóa, upsertEpic giữ order và createdAt, pause và resume chạy dưới khóa, regex test file không còn trạng thái lastIndex, cổng verifying nhận cả bullet *, run-checks dùng now đã tiêm.
- Sửa xử lý đầu vào của lớp commands: --set-check và --replace-check tách --input giống --init, --evidence --criterion qua envelope báo lỗi rõ thay vì bỏ qua, --file có trần 64 KiB và báo JSON hỏng bằng lỗi chuẩn, lỗi chưa khởi tạo của status có dòng gợi ý.
- Làm bền setup và update global: rollback dọn thư mục do giao dịch tạo, collision bảo vệ cả references của skill người dùng, toml-guard bắt dotted và quoted key, nhả khóa không che lỗi gốc, update cô lập lỗi root từng platform, guard test yêu cầu environment cùng homeResolver.
- Doctor và verification không nuốt lỗi: doctor --fix thêm finding fix-step-failed (đã che đường dẫn), task không đọc được báo task-unreadable thay vì task-invalid, cache snapshot digest được kiểm cấu trúc, hashEntries kèm mã lỗi.

### Changed

- Gom helper trùng lặp, refactor thuần: isMissing và các kiểm tra ENOENT về src/utils/errno.ts, isContainedPath, renameWithRetry, readOptionalText, readBoundedText và compareCodeUnits mỗi cái còn một bản.
- Xóa dead code và gom khung setter: bỏ skills-extension.ts, verify-docs-sync.ts, packageVerifyKeys, createCheckFailureFinding, một dòng thừa trong completion.ts; gỡ export không có caller; plan-edit.ts dùng chung editReviewData cho các setter review-data.
- Nâng chất lượng bộ test: test symlink dùng skipIf thay vì return sớm, test workflow-command kiểm giá trị đã lưu, workflow-lock và bounded-input bỏ phụ thuộc timer thật, helper useTemporaryGlobalRoots dùng chung, epic test dùng rename có retry.

## [2.31.1] - 2026-11-09

### Fixed

- repo-map --body che thêm YAML không dấu nháy, giá trị trong backtick và token theo tiền tố nhà cung cấp (AWS, GitHub, OpenAI, Slack); giữ nguyên khai báo kiểu như password: string

## [2.31.0] - 2026-11-09

### Changed

- Nâng extractorVersion lên 2: chỉ mục symbol không cắt theo bảng chữ cái, thuộc tính và phương thức C#/Java, import PHP và CodeIgniter, references và cạnh tham chiếu trong đồ thị, hint cho cache cũ
- repo-map --tests xếp test viết cho file lên đầu, thêm reasons, quy ước tên monorepo và project X.Tests, giới hạn bắc cầu
- repo-map --query: bonus của task chỉ áp dụng cho file khớp truy vấn, khớp chính xác trước khớp mờ, tách từ trong identifier camelCase, fallback tra tham chiếu cho tên chỉ được dùng
- repo-map --format compact cho --outline, --refs, --impact, --tests; --refresh trả tóm tắt skipped có trần (skippedTotal, limitReached, tối đa 10 đường dẫn không nhạy cảm); chỉ thị dùng repo-map trong skill plan, implement, debug, quy tắc Token economy của khối AGENTS và một dòng tĩnh trong hook context lean; nâng trần alwaysLoaded lên 1540 token

### Added

- repo-map --outline --symbol --body đọc thân symbol có giới hạn 200 dòng, che dòng giống credential, chỉ đọc file đã lập chỉ mục

## [2.30.1] - 2026-11-09

### Fixed

- Sửa các phát hiện review của epic skills-workflow-refactor: pointer epic-git đủ rộng, bảng quy tắc ghi đúng chủ và test kiểm cụm từ của owner, workflow.md có lại --task và never pipe git checkout, README liệt kê domain-briefs-operations, measureInstructionFiles có test

## [2.30.0] - 2026-11-09

### Changed

- Mọi trần token về một nơi (token-budgets.json): skill 2000, harnix-plan 1700, reference 1200, workflow 2500, đường nạp trực tiếp 3600 và task Full 11000; có test trần cho từng reference (epic và domain-briefs tạm miễn trừ), measure:tokens in mức đã dùng so với trần
- workflow.md còn 2200 token: mục Gates rút còn một dòng mỗi cổng (chi tiết ở reference gates), thêm --remove-check, lệnh gộp evidence + criterion và quy ước thời điểm review; lệnh ít dùng chuyển sang reference cookbook-commands
- Skill chính gọn: harnix-verify còn 1685 token, harnix-implement 1671, harnix-plan 1538; epic.md tách Git flow và multi-agent worktree sang reference epic-git (epic 1189, epic-git 573) nên ra khỏi danh sách miễn trừ trần reference; trần reference và technique skill đọc từ token-budgets.json
- Refactor skills, reference và workflow theo trần token mới: mọi trần về token-budgets.json (skill 2000, harnix-plan 1700, reference 1200, workflow 2500), workflow.md 2200 token, skill chính gọn, epic.md và domain-briefs tách reference, bảng quy tắc và nơi sở hữu docs/RULE_OWNERSHIP.md

## [2.29.1] - 2026-11-09

### Fixed

- Sửa các phát hiện review của epic workflow-friction-v2: check bị circuit breaker dừng không còn sửa được cwd/description để vượt breaker, --evidence kèm --criterion --met dùng cùng quy tắc tươi với --criterion --met, dotnet test trần chỉ nhận thư mục có test project, kiểm tra symlink của chính file .sln

## [2.29.0] - 2026-11-09

### Changed

- Lỗi Illegal task transition nêu chuỗi lệnh --transition cần chạy từ trạng thái hiện tại (hoặc hướng dẫn replan khi đích nằm phía sau), thay cho gợi ý cố định; regression test cho --set-check và --replace-check ở verifying
- Chẩn đoán gate: secretAdvisory chỉ quét file đã đổi so với HEAD (ngoài Git thì quét như trước kèm ghi chú), status --checks và --explain có baseline { accepted, reason? } dùng chung hàm đánh giá với finish, lỗi input glob không match file nêu thư mục cha còn tồn tại và glob thay thế
- workflow --init, --set-check và --with-check gom mọi flag thiếu hoặc sai vào một lỗi kèm lệnh mẫu (title không ASCII nêu bản bỏ dấu làm điểm xuất phát cho --slug), --init --cwd lan sang mọi --with-check không khai cwd và in notice liệt kê check đã tạo, cảnh báo khi trùng check suite tự sinh
- Suite gate trong monorepo .NET: nhận dotnet test <sln> và dotnet test trần kèm --cwd (đường dẫn .sln được validate an toàn), verify-plan nhận test project dưới thư mục solution, status và --transition --dry-run cảnh báo sớm khi thiếu suite check hợp lệ; quy ước thời điểm review (task đơn lẻ sau implement, epic sau khi implement hết)

### Added

- Thêm workflow --remove-check <id> gỡ check chưa có evidence (khi planning tự do, sau đó cần --reason và replan có bảo vệ); --set-check chỉ đổi cwd hoặc description của check chưa có pass được áp dụng trực tiếp, không replan, circuit breaker tính lần thử mới
- Một lệnh ghi evidence và đánh dấu criterion (--evidence ... --criterion <ids> --met, từ đúng pass vừa ghi, lỗi thì không ghi gì), --set-title và --set-goal nhận --reason tùy chọn, --schema có constraints.reason nêu quy tắc --reason của từng action

## [2.28.0] - 2026-11-04

### Changed

- Khối luôn nạp và workflow.md hướng dẫn nạp skill bằng harnix skill harnix-<stage> --raw: cùng nội dung không bọc JSON, bớt khoảng 110 đến 130 token mỗi lần nạp; content byte-identical và đầu ra không --raw giữ nguyên
- harnix-plan/SKILL.md rút từ 1798 còn 1527 token (giảm 15%, bỏ đường dẫn ./references lặp với lệnh --reference, gọn câu chữ, không mất quy tắc) và trần token của skill này hạ xuống 1630 để chừa đệm 100 token

## [2.27.0] - 2026-11-04

### Fixed

- Lỗi workflow --transition gõ checkpoint vào vị trí status (finishing/finishing), --finish sai checkpoint và mọi action thiếu task active đều có hint nêu lệnh đúng (verifying/finishing, harnix resume, workflow --init); message cũ giữ nguyên

### Changed

- Test: builder buildCompletedTaskV3 dựng task completed hợp lệ (completedAt, tiêu chí met kèm evidence, checkpoint finishing) và hai test doctor dùng nó
- Quy ước đóng epic: task cuối theo thứ tự epic (--epic-order), không còn theo ID, đồng bộ AGENTS.md, skill harnix-implement, reference gates của harnix-verify và workflow.md; test parity buộc cụm epic order
- Doctor gộp journal-task-unlinked và journal-evidence-unlinked thành một finding cho mỗi file journal kèm số bản ghi bị ảnh hưởng thay vì một dòng cho mỗi bản ghi (mã, severity, path và exit code không đổi)

## [2.26.1] - 2026-11-04

### Fixed

- doctor tra task trong cả kho sống lẫn _archive (chỉ đọc) khi kiểm tra journal: journal của task đã archive không còn bị báo journal-task-unlinked hay journal-evidence-unlinked, task không tồn tại ở đâu vẫn bị báo

## [2.26.0] - 2026-10-30

### Changed

- Bỏ ngân sách byte của measure:footprint (scripts/footprint-budget.*): lệnh chỉ đo và in; token của skill và reference vẫn bị instruction-budget giới hạn.
- vitest dùng maxWorkers 6 (đo xen kẽ nhanh hơn khoảng 4 đến 10% và ổn định hơn 12 worker).
- HARNIX_UPDATE_GOLDEN ghi golden bằng Prettier của repo: chạy lại trên code không đổi không đổi byte nào, thay một chuỗi chỉ tạo diff một dòng.
- Tài liệu và test nêu rõ version:sync --fold-dev không cần --summary (entry gộp chỉ gồm bullet của bản dev; có --summary thì thêm đúng một bullet).

### Fixed

- Khôi phục mục (10) về --slug của IMPLEMENTATION_PLAN bị hỏng từ 2.22.1 (cả hai bản đoạn văn) và thêm test chống tái phát.

## [2.25.0] - 2026-10-30

### Added

- Cảnh báo task gần giống khi workflow --init (title hoặc goal, Jaccard từ 0.6), gợi ý --set-goal, resume hoặc --follow-up
- tasks --stale --days N và tasks --brief (JSON rút gọn); secretAdvisory của --finish có hint ignore
- workflow --cancel --task <id> hủy một task chưa kết thúc khác mà không đổi con trỏ .active; khóa file Windows chờ và thử lại khi mkdir báo EPERM/EBUSY lúc holder trước đang giải phóng và retryOnTaskConflict cho tới 10 lượt (N writer đồng thời cần tới N lượt) — sửa test đồng thời flaky.
- Epic workflow-ergonomics: cảnh báo task gần giống khi --init, tasks --stale/--brief, hint secretAdvisory, --cancel --task, lỗi flag có lệnh sửa chạy được và notice plan.md, doctor cảnh báo task-check-cwd-missing/task-plan-criterion-missing/task-near-duplicate, khóa file Windows chịu EPERM/EBUSY.

### Changed

- Lỗi --reason, batch field lạ, epic member đã tồn tại và --slug có hint chạy được; --add-criterion/--set-criterion in notice khi plan.md thiếu criterion id, cổng ready nêu cách sửa.

## [2.24.0] - 2026-11-01

### Fixed

- run-check từ chối check không khai command; replay save epic idempotent và báo notice khi epic đã có nội dung khác
- Lỗi CLI hay gặp có hint: cờ id không nuốt cờ kế tiếp, lệnh lạ, epic không tồn tại, thiếu dự án
- Retry xung đột ghi task tăng giới hạn lượt để test 6 writer đồng thời không chập chờn; bật restoreMocks cho vitest
- Hook context dedup theo session (slot riêng, giới hạn slot) và cắt contentBudget không phá cặp surrogate
- Siết setup global: notice không bị nuốt khi thiếu launcher, atomic write ghi vào đích thật của symlink nội bộ và từ chối symlink treo (trước đây thay chính link), đọc skill, manifest và file manifest của stack lấy root dự án làm biên nên không theo symlink hay junction ra ngoài root

### Changed

- status, resume --next và epic chọn epic mới nhất, bỏ qua epic hỏng bằng notice thay vì dừng im lặng
- Đồng bộ tài liệu frozen (PRD, WORKFLOW, PLAN) với envelope lỗi của workflow, lối thoát breaker và sửa chữ criterion có evidence

## [2.23.5] - 2026-10-31

### Fixed

- Hiện repo-map --refresh trong --help và bổ sung mô tả cho mọi lệnh và tùy chọn công khai

## [2.23.4] - 2026-10-28

### Changed

- Thêm test hàng rào học từ hve-core: lệnh workflow bị từ chối để nguyên cây .harnix, catalog DOCTOR_FINDING_CODES với fixture cho từng mã, quét nguồn lockfile và package.json (chỉ npmjs), kèm hai quy tắc cho finding doctor mới và checklist sửa SKILL.md.

## [2.23.3] - 2026-10-28

### Changed

- skill học từ microsoft/hve-core: plan-critique, luật criterion nguyên tử, bốn nấc khi implement, phản chứng khi research, finding-triage; skill phục vụ không còn lệnh riêng của repo (chuyển sang skill dự án harnix-self-host); NOTICE và hồ sơ nguồn ghi hve-core; footprint maxBytes 678912 lên 699000 (đo 698128, nội dung mới nhân theo số nền tảng, người dùng cho phép ngày 2026-10-28)

## [2.23.2] - 2026-10-28

### Fixed

- archive bỏ qua epic có ID không mang tháng và lập lại kế hoạch trong khóa trước khi chuyển

## [2.23.1] - 2026-10-27

### Fixed

- harnix archive: báo bản sống trùng bản trong _archive, giữ epic có member không đọc được, kiểm lại task đang active trong khóa khi apply, và restore epic theo thứ tự member trước epic để chạy lại được sau lỗi giữa chừng.

## [2.23.0] - 2026-10-27

### Changed

- Resolver vị trí task và epic duy nhất (task-location, epic-location): task và epic mới ghi vào .harnix/tasks/<YYYY-MM>/<id>/ và .harnix/epics/<YYYY-MM>/<id>/, bố cục phẳng cũ và _archive vẫn đọc được, đường dẫn logic .harnix/tasks/<id>/... trong evidence và ngoại lệ digest không đổi, test kiến trúc chặn chuỗi dựng đường dẫn; sửa test lệch đồng hồ của learning và cookbook.
- harnix tasks và harnix epic mặc định chỉ quét phần sống và có cờ --archived cho kho _archive; thành viên epic lấy từ cả bucket lẫn _archive và chỉ quét từ tháng của epic; danh sách epic gom thành viên một lượt; task tải song song tối đa 16 (harnix tasks --limit 3 từ 0,8 giây còn khoảng 0,3 giây, harnix epic từ 2,9 giây còn khoảng 0,3 giây trên 257 task); version-sync thử lại rename tạm khi Windows báo EPERM/EBUSY.
- Migration bố cục: harnix update và doctor --fix chuyển task và epic phẳng sang bucket tháng bằng rename nguyên tử dưới khóa workflow (không ghi đè, báo skipped, idempotent, update --dry-run chỉ liệt kê); doctor báo task-layout-legacy; chạy thử trên bản sao 257 task và 32 epic cho hash nội dung giống hệt.
- Bố cục lưu trữ theo tháng và kho lưu trữ: task và epic mới nằm ở .harnix/tasks/<YYYY-MM>/<id>/ và .harnix/epics/<YYYY-MM>/<id>/ qua một resolver duy nhất, bố cục phẳng cũ vẫn đọc được và harnix update hay doctor --fix chuyển sang bucket bằng rename idempotent (doctor báo task-layout-legacy); lệnh mới harnix archive [--days 30] [--apply] [--restore <id>] chuyển task completed/cancelled và epic nguyên cụm quá hạn vào _archive chỉ đọc; harnix tasks và harnix epic có --archived, quét song song nhanh hơn (tasks --limit 3 từ 0,8 giây còn khoảng 0,3 giây, epic từ 2,9 giây còn khoảng 0,3 giây); sửa các test lệch đồng hồ, version-sync thử lại rename khi Windows báo EPERM.

## [2.22.3] - 2026-10-26

### Added

- Gỡ ma sát khi phát triển harnix bằng chính harnix: .active, .harnix/tmp và .harnix/cache được ignore và doctor cảnh báo active-pointer-tracked, ESLint bỏ qua .harnix, workflow --init --no-activate, sửa không đổi trả thành công, --transition --dry-run --checklist, harnix status --checks, decision trace- không vào learning, pnpm release:check, thông báo rõ khi gửi nhầm kết quả --inspect Ngân sách footprint nâng có chủ đích từ 676864 lên 678912 byte (663 KiB; số đo 678522 làm tròn lên 1 KiB, tăng 1658 byte) vì hướng dẫn mới của các cờ này được ghi ra bốn nơi.

## [2.22.2] - 2026-10-26

### Fixed

- Gate measure:footprint theo ngân sách byte scripts/footprint-budget.json thay cho mốc giảm 50% so với Trellis (số tham khảo lịch sử, quyết định ngày 2026-10-26); khôi phục các quy tắc reference bị thu hẹp kèm test reference-rules; sửa guard vi.doMock, closestMatch ac-01/ac-1 và JSDoc finishWorkflowReport Ngân sách ban đầu `maxBytes` 676864 (661 KiB, số đo 676754 byte làm tròn lên 1 KiB); footprint tăng khoảng 5 KB so với 2.22.1 do khôi phục quy tắc reference ở bốn nơi ghi.

## [2.22.1] - 2026-10-25

### Fixed

- Sửa lỗi từ đợt review sau 2.22.0: thử lại khi xung đột chỉ lặp phần lưu (không chạy lại check, đọc input một lần, không lặp lệnh đã ghi, có backoff); bỏ vi.mock để isolate: false an toàn; bỏ adopt theo kế hoạch Phase 6; hai regex hết chạy bậc hai; gợi ý id không đưa anh em số; harnix epic total chỉ đếm epic đọc được; git clean xét thay đổi đã stage; đồng bộ tài liệu và contract đóng băng

## [2.22.0] - 2026-10-25

### Fixed

- Sửa 8 lỗi P1: không kích hoạt lại task đã kết thúc, ghi song song không mất cập nhật, verify-plan --changed dùng git an toàn, glob .harnixignore không backtrack, --set-paths --file, harnix epic mới nhất trước với total đúng, learning-safety chặn URL chứa credential và override bị tách dòng
- Sửa lỗi P2: breaker không mở bằng evidence skipped giả, --run-checks mở lại breaker khi input đổi, cờ bị bỏ qua im lặng nay bị từ chối, status --criteria không task trả null, id learning được chuẩn hóa, doctor --fix bỏ qua task lệch id, nhận lại file global đúng nội dung sau crash, gợi ý lệnh đúng khi gõ sai và lỗi workflow in JSON có hint

### Changed

- Refactor: bảng WORKFLOW_ACTIONS là nguồn duy nhất cho danh sách action, câu lỗi chọn action, BRIEF_ACTIONS và hint của cờ; mọi lời gọi git qua src/utils/git.ts; bộ lọc learning-safety thành bảng quy tắc
- Tối ưu token: --schema mặc định bỏ khối transports (--schema --full in đầy đủ), cookbook không còn lặp giữa workflow.md và reference, harnix-plan SKILL.md dưới 1.800 token, measure:tokens thêm sessionLite (11.088 xuống 9.240)
- Tăng tốc toàn bộ test khoảng 40% (isolate: false, version-sync không spawn prettier trong test API)

## [2.21.1] - 2026-10-25

### Fixed

- Sửa ma sát workflow: --init không đòi --command khi có --with-check, thêm --remove-risk, git sạch bỏ qua khác biệt EOL, doctor --fix tạo prd.md/plan.md thiếu của task Full, --set-criterion tự quay lại implementing cho task Lite chưa có evidence

## [2.21.0] - 2026-10-25

### Added

- Add `factsHint` (`harnix update`) to preflight when project facts are stale, and only suggest an epic with an in-progress member
- Reject label-only and local-decision learning notes and allow bulk learning --reject/--retire

### Fixed

- Never report a launcher error for exit code 0 and document CRLF/LF diff handling on Windows

### Changed

- Enforce branch check before commit in commit-hygiene and document criterion rewrite/waive via flags
- Lean workflow cheat sheet (about 60% fewer tokens), factsHint and quiet epic context, learning noise filter with bulk reject/retire, branch-safety guidance

## [2.20.0] - 2026-10-24

### Changed

- Chuẩn hóa quy ước file tạm kiểm thử trong .harnix/tmp/, hướng dẫn an toàn shell Windows, Git safety rules và cache hook context
- Cải tiến toàn diện DX: Guarded replanning, status --criteria, workflow --tick, circuit breaker ergonomics, chuyển trạng thái replan trực tiếp, mở rộng schema envelope, quy ước scratch tmp và Git safety

## [2.19.1] - 2026-10-24

### Fixed

- Tự động phục hồi chuỗi méo mã hóa Mojibake thành UTF-8 chuẩn trên Windows stdin

## [2.19.0] - 2026-10-23

### Changed

- Mặc định brief mode cho workflow handlers, hỗ trợ cờ inline --note/--reason và tự động nhận diện UTF-8 stdin
- AST C# phân giải Options/constant và hỗ trợ events.producerWrappers trong repo-map --events
- Hỗ trợ Multi-Workspace Root và liên kết cụm repository linkedWorkspaces cho repo-map --events
- Đại tu Phân tích Sự kiện C# .NET, Mặc định Brief Mode, Kích hoạt Chủ động Technique Skills & Hỗ trợ Multi-Workspace Enterprise

### Added

- Bổ sung cẩm nang chuyên sâu và hỗ trợ dynamic references cho 6 technique skills
- Bổ sung reference dotnet-microservices và thiết lập Active Triggers trong SKILL.md

## [2.18.0] - 2026-10-23

### Fixed

- Fix .NET double testing in verify-plan and add .harnixignore support

### Changed

- Nâng cấp Repo-Map cho C# .NET: quét test qua symbol reference, mở rộng impact qua .csproj và lọc event topic
- Tối ưu hóa Token Hook: Chuyển sang Lean Context Injection và hỗ trợ context.mode lean/full

### Added

- Gia cố môi trường enterprise .NET, chống double-testing verify-plan, hỗ trợ .harnixignore, sửa lỗi symbol test C#, lean context injection và phát hiện task switch ngầm

## [2.17.1] - 2026-10-22

### Fixed

- Gia cố Test Suite Structure, Line Endings và Vitest Isolation
- Cải tiến chẩn đoán Stale Check với danh sách file thay đổi cụ thể và cảnh báo checklist plan.md
- Refactor hạ Cyclomatic Complexity toàn diện cho toàn bộ nhóm hàm chạm trần 20 và sát trần 19

## [2.17.0] - 2026-10-22

### Fixed

- Fix repo-map secret filter false positives on business code files and add default status action

### Added

- Upgrade C#/.NET parser for Kafka/CAP topics and ProjectReference dependency graph
- Fix repo-map false positives, add default action, upgrade C# Kafka/ProjectReference AST, and support workflow --init --file

## [2.16.0] - 2026-10-22

### Added

- Làm giàu bộ hướng dẫn kỹ thuật Spring Boot, .NET, Relational Database và Redis với các enterprise pattern thực chiến
- Nâng cấp an toàn migration DB ứng dụng, nhận diện anti-pattern bảo mật và ma trận quyền hạn
- Tích hợp tinh hoa Backend Harness và Architecture Review từ 04. Backend

## [2.15.0] - 2026-10-21

### Changed

- Cắt giảm ngân sách token của khối hướng dẫn luôn nạp (always-loaded)
- Tối ưu hiệu năng legacy-history.test.ts bằng fixture cô lập
- Tra cứu PATH cho executable có đuôi mở rộng trên Windows
- Gợi ý tự động thăng hạng learning tại --finish và phân loại learning backlog
- Cải thiện hướng dẫn cấu trúc test mirror và hoàn tất khắc phục toàn diện nợ kỹ thuật từ đợt review

## [2.14.1] - 2026-10-20

### Fixed

- Detect không còn gán ngôn ngữ chỉ từ file lẻ (weak) khi project đã có ngôn ngữ xác nhận

## [2.14.0] - 2026-10-20

### Fixed

- review.md có mục ## Code impact (file thay đổi so với HEAD, trạng thái và +/-, tối đa 50 file) tính từ Git chỉ đọc khi task in_progress hoặc verifying; giữ nguyên khi completed (kể cả lúc finish) và khi git không trả lời; bỏ qua khi dự án chỉ là thư mục con của repo Git; tên file được làm sạch trong bảng. Renderer đã có nhưng trước đây không có nơi tính.
- check-runner trên Windows: tên lệnh trần mà PATH không resolve được không còn đi qua cmd.exe (nơi tìm thư mục làm việc trước) mà báo lỗi rõ (launcher error, exit 127); chỉ các lệnh nội trang của cmd (cd, copy, del, dir, echo, mkdir, set, type, ver...) còn qua cmd.exe, và wrapper cùng tên trong thư mục làm việc (gradlew.bat, mvnw.cmd) vẫn chạy bằng đường dẫn riêng khi PATH không có. Chưa xử lý tên có phần mở rộng như pwsh.exe: libuv vẫn tìm thư mục làm việc trước.
- Hardening Git chỉ đọc: mọi lệnh git của Harnix tắt core.fsmonitor và core.untrackedCache, bỏ GIT_DIR/GIT_WORK_TREE/GIT_INDEX_FILE/GIT_EXTERNAL_DIFF kế thừa và đặt GIT_OPTIONAL_LOCKS=0 (repo sao chép không chạy được chương trình của chính nó); readGitContext có giới hạn bộ đệm.

### Added

- doctor thêm finding mức info config-packages-drift khi config.yaml thiếu thư mục package mà phát hiện hiện tại thấy (không đổi ok, mã thoát hay config).

### Changed

- harnix update làm mới config.yaml theo kiểu chỉ thêm bằng phát hiện hiện tại: package còn thiếu (so khớp theo đường dẫn đã chuẩn hóa) cùng language và technology của các package mới đó, không xóa hay sửa mục đã có, có configRefreshed và --dry-run. Phát hiện package và repo-map inventory dùng chung danh sách thư mục bỏ qua, nay thêm .kilo, .worktrees, .cursor, .idea và .vs (inventory cũng bỏ qua chúng từ bản này).
- Cờ workflow dễ dùng hơn: --add-decision, --add-risk, --add-criterion và --set-criterion thiếu id báo rõ cần id thay vì 'does not accept operands'; --transition --dry-run nhận --task để kiểm ready cho member đang planning mà không ghi gì.
- Củng cố cổng: test git thật cho ahead/behind của status --workspace, measure:footprint báo rõ khi thiếu dist/cli.js, thông điệp test-structure nêu quy tắc đặt file.
- legacy-history.test.ts sao chép toàn bộ task và epic của repo nên chậm dần theo dữ liệu: timeout nâng lên 90 giây (không sửa nguyên nhân gốc).

## [2.13.0] - 2026-10-20

### Fixed

- Sửa cổng measure:footprint: hợp đồng thoát của setup theo readiness khỏe của từng platform (Codex installed-pending-trust, Antigravity precedence-unknown) và tách thành scripts/setup-exit-contract.mjs có test.
- repo-map --workspace phục vụ sub-repo chưa init từ cache của workspace root (có source và hint), refresh --workspace không còn tạo .harnix trong sub-repo chưa init và báo lỗi rõ khi root chưa init.

### Added

- harnix doctor thêm cờ opt-in --allow-warnings: thoát 0 khi chỉ còn cảnh báo (JSON và mặc định không đổi, lỗi và state invalid vẫn thoát khác 0); logic mã thoát tách thành doctorExitCode.
- harnix status --workspace [path]: bảng Git chỉ đọc (nhánh, thay đổi, upstream, ahead/behind) của các sub-repo, không fetch, pull hay ghi; đóng epic cải tiến workspace và cổng (measure:footprint, cache root của repo-map, doctor --allow-warnings, test parity mã thoát).

### Changed

- Khóa bằng test scenario việc mã thoát process luôn bằng error.exitCode của public error envelope và ghi mục khắc phục sự cố PowerShell 7 (stderr làm host báo mã 1) vào README và PRD.

## [2.12.3] - 2026-10-20

### Changed

- Thêm reference multi-lens cho harnix-review (mẫu brief dùng sẵn và năm góc nhìn, subagent chỉ tùy chọn), thay catch rỗng ở epic.ts bằng pathExists và nối lại các dòng ngắt cứng giữa câu ở template workflow.md

## [2.12.2] - 2026-10-20

### Fixed

- Xử lý phát hiện của review độc lập: chạy cmd.exe và taskkill bằng đường dẫn System32 tuyệt đối, đường dẫn .sln tuyệt đối hoặc UNC bị bỏ và regex .sln/secret-scan có chặn, verify-plan --changed theo gốc .harnix, tên thư mục gợi ý được lọc, thêm file nhạy cảm EOL; bổ sung và siết test; chỉnh tài liệu

## [2.12.1] - 2026-10-19

### Changed

- Đồng bộ tài liệu, template và skill theo epic 2.12.0; sửa lỗi review phát hiện (shim .cmd chạy theo đường dẫn đã resolve, verify-plan --changed khi cây sạch, manifest cùng thư mục project .NET, file nhạy cảm EOL khi băm digest); đưa pnpm run lint về exit 0

## [2.12.0] - 2026-10-19

### Fixed

- Dò gốc dự án theo .harnix gần nhất cho workflow, mem, skill và báo lỗi rõ khi thiếu
- Thông báo từ chối của --criterion --met nêu lý do từng check, sửa lỗi typecheck sẵn có và khôi phục kiểm thử che đường dẫn đầu-cuối
- Chạy trực tiếp .exe tìm được trên PATH (dotnet test với | trong filter) và chỉ dẫn --replace-check khi sửa check đã fail
- Nhận diện test project .NET theo nội dung csproj, gom theo solution và thêm --path, --changed, --brief cho verify-plan
- Băm inputDigest sau khi chuẩn hóa CRLF thành LF, giữ nhận digest byte thô và digest cũ; chuẩn hóa ba file nguồn bị Git coi là nhị phân
- secretAdvisory tôn trọng .gitignore, mẫu prd/plan trung tính theo dự án và test hồi quy lệnh read-only không ghi .harnix
- `harnix init` ghi package theo `.sln`, project .NET độc lập và manifest `composer.json`, `pom.xml`, `go.mod`, `Cargo.toml`, `pyproject.toml` thay vì chỉ `package.json`

### Added

- Thêm --mitigation, --init --cwd, cwd cho --with-check, --task cho --set-criterion và --remove-decision, --remove-criterion

## [2.11.0] - 2026-10-18

### Fixed

- Xóa bỏ mâu thuẫn Rule 9 và chuẩn hóa nạp payload UTF-8 qua file

### Changed

- Dong bo tai lieu, ho tro Multi-Agent Epic, tiep nhan cac cai tien DX va dong Epic

## [2.10.1] - 2026-10-17

### Changed

- Hoan thien he sinh thai tao tac va toi uu cong thai hoc workflow

## [2.10.0] - 2026-10-17

### Added

- Nhom Epic vao folder rieng va xay dung bo migration tuong thich nguoc
- Tu dong dong bo checklist trong plan.md khi validation check pass

### Changed

- Chuan hoa 4 khoi PRD, Execution Slices cho Plan va tu dong sinh template
- Tai cau truc bo tao tac Epic (folder rieng), PRD (4 khoi ky thuat), Plan (Execution Slices va auto-sync) va Review (Code Impact)

### Fixed

- Dong bo gioi han identifiers trong repo-map store tu 32 len 48 de khop voi extractor khi bóc tách HTTP route va messaging topic

## [2.9.0] - 2026-10-16

### Added

- Tự động phát hiện .NET Solution và hỗ trợ giải pháp hỗn hợp đa hệ sinh thái
- Bóc tách metadata HTTP Route và Messaging Topic cho repo-map
- Ma trận liên kết Publisher và Consumer chéo microservices

### Changed

- Nâng cấp Nhận diện Kiến trúc Event-Driven, Discovery Giải pháp Phức hợp và Tối ưu Token

## [2.8.0] - 2026-10-16

### Added

- Thêm cờ --format compact và --format outline cho repo-map query
- Hỗ trợ Workspace đa repository cho repo-map (--workspace)

### Changed

- Tự động hóa và giảm boilerplate với Workflow Action Batching
- Kiểm thử thông minh theo độ ảnh hưởng với verify-plan --impact
- Đại tu DX và Hỗ trợ Cụm Dự án Microservices

## [2.7.2] - 2026-10-16

### Fixed

- Bổ sung oraios/serena vào NOTICE và fix edge cases outline cho Python, Go, C# và PHP

## [2.7.1] - 2026-10-16

### Added

- Bổ sung điều hướng symbol cấp file (repo-map --outline) và tra cứu tham chiếu symbol (repo-map --refs) thích nghi clean-room từ Serena

## [2.7.0] - 2026-10-15

### Changed

- Nhận diện tương đương lệnh kiểm thử Python và gợi ý runner khi không tìm thấy executable
- Mở rộng nhận diện glob source trong ready gate, báo lỗi batch và chuẩn hoá tài liệu
- Cải tiến CLI khởi tạo Epic, nạp file UTF-8, chuyển đổi task và DX
- Tinh chỉnh trải nghiệm phát triển và giảm ma sát workflow Harnix

## [2.6.0] - 2026-10-15

### Added

- Ghi nhận nguồn provenance và feature registry cho ai-native-client và ak-quick-setup
- Bổ sung các craft references chuyên sâu vào workflow skills
- Thêm technique skill thứ 6: harnix-sequential-thinking
- Tích hợp link validation, skill contract lint và trigger eval harness
- Thêm topic guides ui-ux và web-testing chuẩn 3 phần
- Áp dụng có chọn lọc công cụ kiểm định skill, tri thức craft và quy tắc thẩm định từ ai-native-client và ak-quick-setup

## [2.5.0] - 2026-10-14

### Added

- Ghi nhận nguồn addyosmani/agent-skills và mattpocock/skills
- Áp dụng có chọn lọc agent-skills và mattpocock/skills vào Harnix

## [2.4.0] - 2026-10-13

### Added

- Thêm harnix learning để xem, loại (--reject), promote (--promote --apply) và gỡ (--retire) learning vào .harnix/spec/learned.md; hook context nạp tối đa 5 khối theo vùng đường dẫn của task và xếp learning chưa duyệt theo độ liên quan
- Giảm nhiễu capture learning: bỏ ghi chú dưới 40 ký tự hoặc chỉ gồm chuỗi test, xếp ghi chú gắn id task sau ghi chú chung, thêm harnix learning --prune [--apply] để từ chối draft rác
- Gộp biến thể learning chỉ khác dấu, hoa thường hoặc dấu câu vào candidate đã có (giữ id) và thêm similar vào harnix learning và --promote để thấy mục gần trùng khi duyệt

## [2.3.1] - 2026-10-08

### Changed

- Cải tiến trang review task: hiển thị tổng quan tiến độ và checklist trực quan

## [2.3.0] - 2026-10-07

### Added

- version:sync --fold-dev gộp các entry X.Y.0-dev.N thành một entry phát hành khi đóng epic; formatter chỉ nhận file script đã ghi
- workflow --run-checks chạy mọi required check chưa passing (focused trước, suite sau), dừng ở lần fail đầu và in tóm tắt { ran, remaining }
- workflow --init nhận --text lặp để tạo nhiều criterion và --with-check lặp để khai báo thêm check bắt buộc không cần JSON; check chạy lệnh test của dự án là check-suite scope full với mô tả tiếng Việt
- Dry-run của cổng ready cảnh báo (một advisory gộp, không chặn) khi plan.md nhắc id check check-... không có trong validationPlan
- workflow --preflight trả baselineHint (một dòng) khi suite cùng command đã đỏ ở 2 task kết thúc gần nhất, nhắc xin người dùng ủy quyền --set-baseline thay vì lách từng task
- workflow --finish --brief trả secretAdvisory (đường dẫn và tên luật, không bao giờ có giá trị) khi file thuộc relevantPaths hoặc input của check có dấu hiệu secret; chỉ là cảnh báo, không dùng Git

### Changed

- workflow --run-check/--run-checks: check fail trả tóm tắt test lỗi ngắn (cả với --brief), pass không trả output; lỗi launcher (thiếu package.json, lệnh không tồn tại) báo could not start và không ghi evidence fail
- Advisory chưa baseline của ready dry-run gộp thành một dòng có số lượng và learning.hint của --finish rút còn một câu ngắn
- Hook context chỉ gắn khối learning khi task đang planning; pnpm measure:tokens báo số token learning của hook ở planning và in_progress và thất bại nếu in_progress còn learning
- so khớp command theo từng từ và executable theo tên (đường dẫn tuyệt đối tới node khớp node), khối learning bắt đầu ở dòng mới, --inspect --task, --set-criterion, resume --epic và danh sách nơi phải sửa khi thêm cờ hoặc action trong AGENTS.md

## [2.2.0] - 2026-10-06

### Added

- workflow: cổng ready kiểm tra nội dung kế hoạch (placeholder, id tiêu chí trong plan.md, check focused cho từng tiêu chí) và buộc --reviewed cho task Full
- workflow: --init --epic gắn task vào epic có sẵn ngay lúc tạo, --follow-up ghi followUpOf (field tùy chọn của TaskRecord v3), review.md và harnix tasks hiển thị epicId và followUpOf
- Baseline đỏ có ủy quyền (workflow --set-baseline) kèm check focused; sửa check ở verifying quay lại verifying/verifying
- --init --slug: ID task và epic là tiếng Anh; epic hiển thị mode của member
- Script pnpm selfhost:sync đồng bộ .harnix/workflow.md và hash manifest; test self-host nêu lệnh sửa
- pnpm test:gates và test:failures; guard golden từ chối trường error mới và in đường dẫn thay đổi
- workflow --task <task-id>: sửa task chưa terminal khác bằng các lệnh sửa và --batch mà không đổi con trỏ active
- Epic có order tùy chọn: harnix workflow --epic-order, harnix epic và trang .md theo thứ tự đó
- Đóng epic giảm ma sát workflow: cảnh báo lệch phiên bản CLI (versionSkew trong --preflight, cli-version-skew trong doctor)

### Changed

- workflow: digest của từng check chỉ gồm định nghĩa của chính check, tiêu chí nó phủ và mode, nên thao tác trên check khác không còn làm stale bằng chứng hợp lệ; evidence ghi bằng công thức cũ vẫn được nhận
- Chính sách phiên bản: patch cho task lẻ, X.Y.0-dev.N cho member epic, minor khi đóng epic; version-sync từ chối pre-release sai dạng
- workflow --batch: tham chiếu chéo giữa criteria và checks không phụ thuộc thứ tự, lỗi tham chiếu thiếu gộp một lần

## [2.1.2] - 2026-10-06

### Fixed

- workflow: cờ danh sách chấp nhận cả lặp cờ lẫn dấu phẩy, --learn có trong schema và báo lỗi dùng sai rõ ràng, cookbook ghi mẫu đọc JSON an toàn trên Windows

## [2.1.1] - 2026-10-06

### Changed

- Bổ sung guides theo đối chiếu ECC: sửa bullet Rust expect và Vue destructure, thêm quy tắc bảo mật và kiểm tra cho 17 guide

## [2.1.0] - 2026-10-06

### Changed

- Hardening toàn diện sau review 2.0.4: khôi phục gate xanh (typecheck, lint, format, coverage) và bảo đảm chuỗi acceptance chạy coverage.
- Đóng các đường ghi pass giả của check và evidence: argv phải khớp command đã khai báo, suite gate ép lệnh test của dự án, từ chối timestamp tương lai và cwd thoát repo, breaker bắt buộc dừng sau hai lần fail, chống race finish/cancel.
- Bảo toàn cấu hình global của người dùng khi setup, update, uninstall; exit code và smoke phủ đủ 6 platform.
- Siết state machine và dữ liệu task: epicMembers không ghi đè, blocked/resumeStatus, waive sau ready cần replan, dry-run khớp transition thật, migration, replace-check, batch, ghi epic atomic.
- Bảo mật: vô hiệu hóa marker khung untrusted trong nội dung file của hook context, redaction learning chuẩn hóa Unicode và bắt tiếng Việt, lệnh giữa câu, credential, đường dẫn tuyệt đối; verify-plan không lộ đường dẫn tuyệt đối; thực thi process trên Windows (upgrade --apply, .cmd có dấu cách, kill cả cây tiến trình).
- Tài liệu và skill: số platform là 6 ở mọi bề mặt, test cấu trúc bắt dynamic import và side-effect import, workflow --init lấy mặc định từ verify-plan, reference multi-repo mới, skill không còn quy ước riêng của repo Harnix.

## [2.0.4] - 2026-10-05

### Added

- **Multi-repository `cwd` Scoping cho Checks:** Bổ sung thuộc tính `cwd?: string` vào schema `ValidationCheck` (TaskRecord schema v3) và cờ `--cwd <path>` trong `workflow --set-check`, `workflow --replace-check`, `workflow --run-check`. Cho phép các lệnh build/test của các repository con trong multi-repo workspace (ví dụ hai repository `services/api` và `apps/web`) được thực thi trực tiếp và chuẩn xác trong thư mục con tương ứng mà không cần workaround chuỗi lệnh phức tạp qua `cd`.
- **Khởi tạo Follow-up Task (`workflow --init --follow-up <task-id>`):** Bổ sung cờ `--follow-up <task-id>` cho `workflow --init` tự động kế thừa `relevantPaths`, `relevantSpecs` và `epicId` từ task cha, giúp tiếp nối các yêu cầu bổ sung hoặc công việc liền kề mà không làm mất ngữ cảnh đã xác lập.
- **Baseline Check Execution trong Planning:** Cho phép chạy `workflow --run-check` ngay trong giai đoạn `planning` để thu thập bằng chứng kiểm thử baseline, phát hiện sớm các lỗi pre-existing trước khi freeze contract tại `ready`.
- **Batch State Mutation Envelope (`workflow --batch`):** Bổ sung flag `--batch` cho lệnh nội bộ `harnix workflow` nhận JSON envelope `{ criteria?, checks?, decisions?, risks?, paths?, specs? }` từ stdin. Cho phép áp dụng đồng thời nhiều thay đổi vào `task.json` chỉ dưới 1 file lock duy nhất, loại bỏ hiện tượng tranh chấp lock khi cập nhật liên tiếp các criteria/checks/decisions và giảm thiểu đáng kể chi phí round-trip/token context.
- **Micro-summary cho CLI (`harnix status --summary`):** Bổ sung tùy chọn `--summary` cho lệnh `status` in ra một dòng JSON siêu ngắn gọn (dưới 80 tokens) gồm ID task, stage, tiến độ criteria/checks và nextAction, giúp tiết kiệm context window tối đa khi polling trạng thái.

### Fixed

- **Tăng timeout file lock và backoff jitter:** Nâng thời gian timeout mặc định của `acquireHarnixFileLock` từ 5 giây lên 30 giây kèm cơ chế sleep retry jitter ngẫu nhiên, khắc phục triệt để lỗi `Timed out waiting for Harnix lock` khi agent chạy song song nhiều lệnh `workflow --run-check` hoặc các thao tác cập nhật workflow.
- **Tự động normalize lệnh Windows:** Chuẩn hóa trực tiếp lệnh `cmd`/`cmd.exe` trên Windows để thực thi script mà không bị bọc lặp hay chặn metacharacters không cần thiết, đồng thời duy trì bọc an toàn qua `cmd.exe /d /s /c` cho các batch shims (`.cmd`, `.bat`, `npm`, `pnpm`, `npx`).

## [2.0.3] - 2026-10-05

### Added

- **Multi-repository Discovery cho verify-plan:** Bổ sung flag `--recursive` cho `harnix verify-plan` tự động quét sâu các solution .NET (`.sln`, `.csproj`), package Python (`pyproject.toml`, `requirements.txt`), Node, Go, Rust nằm trong các thư mục và repository con lồng nhau.
- **Khởi tạo Task nhanh qua CLI:** Bổ sung action `workflow --init --title <title> [--mode lite|full] [--goal <goal>] [--text <criterion>] [--command <cmd>] [--input <glob>]` khởi tạo tự động TaskRecord v3 chuẩn chỉnh và kích hoạt active task mà không cần soạn JSON phức tạp qua shell.
- **Chẩn đoán Dry-run & Baseline Checks:** Bổ sung cờ `--dry-run` cho `workflow --transition <status>/<checkpoint>` kiểm tra trước toàn diện các điều kiện ready (criteria, suite gate, artifacts, input globs, baseline status) mà không lưu state; bổ sung schema `baseline` waiver vào `ValidationCheck` cho phép ghi nhận miễn trừ các lỗi pre-existing ngoài phạm vi task.
- **Thay thế nguyên tử validation check:** Bổ sung flag `--replace-check <old> <new> --reason "..."` cho `harnix workflow` thực hiện retirement check cũ đã fail và kích hoạt check thay thế mới trong một transaction duy nhất, bảo toàn tiêu chí nghiệm thu mà không vi phạm hợp đồng bất biến.

### Fixed

- **Windows Runner & Input Globs:** Khắc phục lỗi `spawn EINVAL` trên Windows khi chạy lệnh `.cmd`/`.bat` qua `workflow --run-check` bằng cách chuyển qua `cmd.exe /d /s /c`; cải thiện thông báo lỗi chỉ đích danh pattern input glob không khớp và ID check vi phạm.

## [2.0.2] - 2026-10-03

### Added

- **Quy trình User Review Gate cho Full Task & Epic:** Bắt buộc dừng lại tại checkpoint `ready` (`nextStage: await`) để người dùng review kế hoạch (PRD, checklist slices, danh sách member tasks) đối với mọi task Full và Epic trước khi viết code; cập nhật Invariant 4 và mục 5.3 Ready gate trong `HARNIX_WORKFLOW.md`, workflow template, kỹ năng `harnix-plan` và `AGENTS.md`.

## [2.0.1] - 2026-10-02

Bản vá khắc phục các điểm ma sát (friction items HX-01 đến HX-19) được phát hiện trong quá trình vận hành thực tế của Harnix v2.0.0.

### Fixed

- **Chẩn đoán lỗi Task & Obligations:** Nêu rõ ID criterion bị thiếu kèm danh sách criterion hợp lệ khi xác thực task (`HX-01`); làm rõ hướng dẫn dùng `--reason` và loại bỏ tiền tố `"for v2"` khi freeze obligations (`HX-02`, `HX-09`); chi tiết hóa trường vi phạm và ràng buộc trong repo-map store validation (`HX-16`).
- **Tiện ích CLI & Chống Token Bloat:** Cờ `--run-check --brief` loại bỏ `outputTail` giúp context gọn gàng (`HX-08`); tham số `--set-check --input` tự động phân tách chuỗi comma-separated (`HX-10`); giới hạn tối đa 5 unpersisted task references trong effective context (`HX-05`).
- **Tính đúng đắn Reconcile & CLI Update:** Chuẩn hóa so sánh CRLF/LF trong `decision.ts` chống nhận nhầm modified file trên Windows (`HX-03`); bổ sung cờ `--dry-run` cho lệnh `harnix update` ở phạm vi project (`HX-04`).
- **Dev Tooling & Repo Map:** Hỗ trợ bóc tách cú pháp `using`, `using static`, `global using` của C# vào `importTargets` (`HX-17`); bổ sung executable stub `bin/harnix.js` chuyển tiếp (`HX-19`); tự động format Prettier các file sau khi chạy sync version (`HX-15`).
- **Tài liệu & Kỹ năng:** Bổ sung hướng dẫn chạy lint và format trước khi verify trong `harnix-implement` (`HX-06`, `HX-11`); khuyến nghị `pwsh` 7.4+ cho Windows khi xử lý chuỗi JSON có dấu tiếng Việt (`HX-07`); bổ sung quy ước mirror test layout ngay từ khâu lập kế hoạch trong `harnix-plan` (`HX-14`).

## [2.0.0] - 2026-10-02

Bản phát hành lớn đánh dấu đợt đại tu toàn diện Harnix v2.0.0 (Epic `20260928-180123-harnix-overhaul`). Tinh giản bộ máy workflow, giảm token chỉ dẫn, tự động hoá learning, mở rộng hỗ trợ 6 coding tools, tích hợp repo-map test impact, bổ sung 5 technique-skills, và chuẩn hoá toàn diện code & test.

### Added

- **Hỗ trợ 6 nền tảng coding tools:** Bổ sung OpenCode (`~/.config/opencode/`) và Cursor (`~/.cursor/skills/`) cùng Kiro, Antigravity, Codex, và Claude Code thông qua registry nền tảng khai báo (`src/core/platform/registry.ts`).
- **5 Technique Skills độc lập:** Thêm `harnix-verification-gap`, `harnix-bugfix-preserve`, `harnix-flaky-test`, `harnix-migration-safety`, `harnix-security-lens` được cài đặt qua global skill sink của cả 6 nền tảng.
- **Extension Point cho custom skills:** Hỗ trợ dự án tự định nghĩa skill riêng tại `.harnix/spec/skills/<skill>/SKILL.md`, tự động discover qua `harnix skill --all`.
- **Repo-map Test Impact:** Bổ sung cờ `--tests <path>` cho lệnh `harnix repo-map` hỗ trợ truy vết ngược các test bị ảnh hưởng trực tiếp và bắc cầu trên TypeScript, Python, Go.
- **Lệnh public `harnix verify-plan`:** Tự động phát hiện deterministic lệnh test/lint/typecheck/format cho ≥ 8 hệ sinh thái và monorepo workspaces.
- **Cơ chế Suite Gate:** Đảm bảo trước khi `ready` và `finish` phải có kiểm chứng suite bao quát source và test với digest hợp lệ.
- **Tự động capture & surface Learning:** `workflow --finish` tự động ghi nhận bài học từ `decisions`, `residualRisks`, `findings` thành draft/candidate, tự động surface qua hook context / preflight.
- **Múi giờ địa phương (ISO 8601 kèm offset):** Hỗ trợ cấu hình `timezone` (mặc định `Asia/Ho_Chi_Minh` UTC+7), timestamp có offset chính xác thay thế lệnh `date` shell.
- **Đo lường token:** Thêm công cụ `pnpm measure:tokens` đo lường mức độ tiêu hao token thực tế của từng thành phần workflow.
- **Reference nạp theo yêu cầu:** `harnix skill <name> --reference <topic>` giúp agent đọc chi tiết chuyên sâu chỉ khi cần.

### Changed

- **Tinh gọn Task Contract (Schema v3):** Bỏ sidecar `verification-inputs.json`, digest được tính động từ file input hiện hành, giảm churn `.harnix` xuống ≤ 200 dòng mỗi task.
- **Tái cấu trúc 6 workflow skills:** Gộp 7 skill cũ thành 6 skill rõ ràng: `harnix-plan`, `harnix-implement`, `harnix-verify`, `harnix-debug`, `harnix-review`, `harnix-research`.
- **Viết lại 34 Guides:** Chuyển đổi định dạng guides theo dạng lệnh + ràng buộc (Verify, Constraints, Common mistakes), giảm ~72% lượng token (từ ~41k xuống ~11k).
- **Thêm `.harnix/spec/project-facts.md`:** Khởi tạo và ghi lại stack đã nhận diện cùng lệnh verify chuẩn của dự án.
- **Chuẩn hoá Codebase & Test Suite:** Áp dụng Prettier + ESLint type-checked, trần độ dài file ≤ 300 dòng và complexity ≤ 20 trên 100% mã nguồn `src/` (xóa sạch toàn bộ danh sách miễn trừ); test layout phản chiếu cấu trúc mã nguồn, test coverage đạt sàn `lines`/`statements` 93.1%, `functions` 98.1%, `branches` 86.8%.
- **Thống nhất định danh Epic:** Chuyển đổi toàn diện roadmap sang epic (`.harnix/epics/`, `harnix epic`, `epicMembers`), tự động migrate dữ liệu cũ idempotent.
- **Rút gọn các lệnh phụ:** Gộp `harnix checks` và `harnix audit` vào `harnix status --explain`.

### Removed

- Xóa bỏ sidecar `verification-inputs.json`, ready-trace grammar, execution-notes grammar và lệnh `workflow --audit-ready`.
- Xóa bỏ mã nguồn chết và không còn caller (`src/migration/**`, `src/rules/rules.ts`, `src/templates/harnix/managed-workflow.ts`, `src/core/research.ts`).
- Xóa bỏ 4 skills cũ (`harnix-brainstorm`, `harnix-check`, `harnix-finish-work`, `harnix-continue`) và lệnh `harnix roadmap` (thay bằng `harnix epic`).

### Breaking Changes

1. **TaskRecord Schema v3:** Mọi task mới bắt buộc dùng schema v3. Check không còn dùng token `@task-contract`. Task v1/v2 cũ vẫn đọc được nhưng nếu chưa hoàn tất thì cần migrate lên v3 bằng một lần save duy nhất.
2. **Lệnh `harnix roadmap`:** Bị gỡ bỏ và thay thế bằng `harnix epic [--limit]` và `harnix epic <epic-id>`.
3. **Lệnh `harnix checks` và `harnix audit`:** Bị gỡ bỏ và gộp vào `harnix status --explain`.
4. **Hệ thống 6 Skills mới:** Các platforms cần chạy `harnix update --global` để cập nhật bộ skill và gỡ các skill cũ do Harnix quản lý.

### Migration Guide

- **Đối với dự án hiện hữu:** Chạy `harnix update` trong thư mục dự án để làm mới `.harnix/workflow.md`, di chuyển các file roadmap cũ sang `.harnix/epics/`, và cập nhật `.template-hashes.json`.
- **Đối với platform agent:** Chạy `harnix update --global` để cập nhật bộ 6 workflow skills và 5 technique-skills mới vào user home của các công cụ đang sử dụng (Kiro, Antigravity, Codex, Claude Code, OpenCode, Cursor).
- **Đối với task đang dang dở (v1/v2):** Khi tiếp tục task bằng `harnix resume <id>`, agent sẽ tự động migrate task record lên schema v3 trong lần lưu đầu tiên mà không làm mất tiêu chí hay bằng chứng đã có.

## [1.1.22] - 2026-09-28

### Added

- Add public harnix pause command to safely clear active task pointer

## [1.1.21] - 2026-09-28

### Fixed

- Repo-map inventory: thêm `.worktrees` và `.kilo` vào danh sách thư mục bị loại trừ. `.worktrees` là thư mục Kilo AI dùng để lưu git worktrees cục bộ; `.kilo` là thư mục nội bộ của Kilo AI platform — cả hai không liên quan đến mã nguồn dự án và gây bloat đáng kể trên các repo sử dụng Kilo AI (ví dụ: giảm 1.025 records, 1.87 MB → 1.27 MB trên payment-hub).

### Changed

- Script `scripts/version-sync.mjs`: bổ sung cờ `--kind <added|changed|fixed>` để phân loại đúng đề mục CHANGELOG, thẩm định tính hợp lệ theo lịch của ngày phát hành YYYY-MM-DD, tự động sửa các metadata version của skill bị lệch khi chạy đồng bộ lại (cùng version), và neo phạm vi cập nhật version chỉ bên trong YAML frontmatter của SKILL.md.

## [1.1.20] - 2026-09-25

### Changed

- Flatten toàn bộ 21 tệp engineering guides hiện tại từ cấu trúc lồng `<category>/<name>/engineering.md` sang định dạng phẳng `<category>/<name>.md` (`src/guides/common.md`, `src/guides/languages/*.md`, `src/guides/technologies/*/*.md`), dọn dẹp các thư mục rỗng và cập nhật đường dẫn import trong `src/guides/catalog.ts`.
- Nâng cấp và chuẩn hóa toàn diện nội dung 21 engineering guides cũ (`common.md`, 7 ngôn ngữ, 7 framework/runtime/library, 6 cơ sở dữ liệu): mở rộng chiều sâu kiến trúc, mẫu hình thiết kế thực chiến, an toàn bảo mật và kiểm thử, nâng dung lượng lên mức ~4.500 – 6.500 ký tự với 4 đề mục H2 chuyên sâu cho từng stack.
- Mở rộng danh mục ngôn ngữ hỗ trợ: bổ sung 5 engineering guides mới (`rust.md`, `kotlin.md`, `swift.md`, `dart.md`, `cpp.md`) với kiến trúc, quy chuẩn mã nguồn, kiểm thử và xử lý an toàn đạt chuẩn chiều dài >= 3.000 ký tự và 4 đề mục H2.
- Mở rộng danh mục framework hỗ trợ: bổ sung 8 engineering guides mới (`nextjs.md`, `fastapi.md`, `django.md`, `laravel.md`, `express.md`, `angular.md`, `gin.md`, `axum.md`) bao quát các chuẩn kiến trúc hiện đại, pipeline xử lý dữ liệu, xác thực và an toàn bảo mật.
- Nâng cấp hệ thống định kiểu và thẩm định: cập nhật `LanguageId`, `TechnologyId` trong `src/catalog/types.ts` và bộ validation sets trong `src/catalog/validation.ts`.
- Cập nhật catalog registry và tự động nhận diện: khai báo descriptors và metadata cho 5 ngôn ngữ và 8 framework trong `src/catalog/catalog.ts`, liên kết Next.js với React web qua trường `implies.technologies`, và mở rộng bộ nhận diện manifest (`Cargo.toml`, `Package.swift`, `pubspec.yaml`, `CMakeLists.txt`, `artisan`, `manage.py`, `go.mod`, package dependencies) trong `src/utils/detection.ts` mà không bổ sung runtime dependency bên ngoài.
- Nâng cấp templates và test suites: cập nhật nhãn ngôn ngữ/công nghệ trong `src/templates/harnix/agents.ts`, đồng bộ `test/unit/catalog.test.ts`, `test/unit/rules.test.ts` (34 guides), và bổ sung test cases phát hiện stack mới trong `test/unit/detection.test.ts`.

## [1.1.19] - 2026-09-25

### Changed

- Đồng bộ hóa toàn diện 7 Canonical Skills: nâng `metadata.version` lên `1.1.19` và bổ sung điều khoản giao tiếp trực tiếp cùng nội dung task artifacts bắt buộc dùng Tiếng Việt.
- Bổ sung quy chuẩn Epic Roadmap (khai báo và scaffold toàn bộ member tasks ngay từ đầu, tiền tố timestamp `YYYYMMDD-HHMMSS-`), quy tắc checklist `plan.md` đạt 100% `[x]` trước verifying, và kỷ luật commit approval 2 bước vào các skills liên quan (`harnix-brainstorm`, `harnix-implement`, `harnix-check`, `harnix-finish-work`).
- Nâng cấp `harnix-check` với việc đối chiếu `.harnix/spec/guides/` và xác nhận checklist 100% `[x]` ở Stage 1 (compliance), kết hợp `harnix repo-map --impact` kiểm tra blast radius ở Stage 2 (quality/security).
- Nâng cấp `harnix-debug` với việc phân tích structured `findings` từ `EvidenceRecordV2`, `harnix-finish-work` tự động báo cáo tiến độ và bàn giao task kế tiếp trong Epic Roadmap (`harnix roadmap --id <epic-id>`), `harnix-continue` phát hiện và tiếp tục công việc theo roadmap, và `harnix-research` khảo sát patterns nội bộ bằng `repo-map --query`.
- Tối ưu hóa văn phong và cấu trúc `renderAgentsTemplate` trong `src/templates/harnix/agents.ts`: đưa khai báo version/role/scope lên đầu mục Harnix, sắp xếp lại thứ tự operating rules theo đúng vòng đời triển khai, bảo đảm byte length duy trì dưới ngưỡng 8,192 bytes với headroom an toàn (>300 bytes).
- Bổ sung chỉ dẫn `repo-map` (`--query`, `--impact`) và `.harnix/spec/guides/` vào root `AGENTS.md`.

## [1.1.18] - 2026-09-25

### Added

- Hỗ trợ `roadmapMembers?: TaskRecord[]` trong hidden save envelope (`workflow --save`) cho phép scaffold tự động toàn bộ các member tasks phụ của một Epic Roadmap ngay từ lúc khởi tạo.
- Bổ sung thông tin tiêu đề, mục tiêu, và số lượng tiêu chí nghiệm thu của từng member task vào markdown bảng roadmap và lệnh CLI `harnix roadmap`.
- Tạo module `src/core/tasks/workflow-helpers.ts` bóc tách các hàm tiện ích validation, json so sánh, và chuyển đổi trạng thái từ `internal-workflow.ts`.
- Mở rộng hệ thống verification diagnostics: forward structured findings từ `EvidenceRecordV2` vào kết quả kiểm tra `inspectRequiredChecks` và lệnh public `harnix checks` (`PublicCheckItemV1`), đồng thời bổ sung helper `createCheckFailureFinding` chuẩn hóa thông tin lỗi hỗ trợ stage `harnix-debug`.

### Changed

- Nới lỏng regex parser checklist trong `src/core/tasks/ready-trace.ts` để chấp nhận linh hoạt các loại gạch nối (`-`, `–`, `—`) và khoảng trắng.
- Cập nhật quy tắc workflow: khi có từ 2 task trở lên bắt buộc phải khởi tạo Epic Roadmap và khai báo đầy đủ tất cả member tasks của Epic ngay từ ngày đầu.
- Bổ sung hướng dẫn hành động thực tế trong skill `harnix-brainstorm` (chạy `harnix repo-map --query/--impact` khi khảo sát `relevantPaths`) và `harnix-implement` (đọc các spec guides trong `.harnix/spec/guides/` trước khi viết code).

## [1.1.17] - 2026-09-25

### Changed

- Đồng bộ hóa 4 platforms (Kiro, Antigravity, Codex, Claude Code) trên toàn bộ docs (PRD, WORKFLOW, package.json).
- Cập nhật số lượng lệnh public CLI (16 lệnh) trong PRD và IMPLEMENTATION_PLAN.md.
- Renumber toàn bộ section 4 trong IMPLEMENTATION_PLAN.md liên tục không trùng lặp.
- Mở rộng nghiên cứu ecosystem trong HARNESS_RESEARCH.md với định vị Meta-Harness, MCP for task state (deferred), Boomerang (deferred), và Adversary Mode (rejected).
- Cập nhật ánh xạ upstream (Claude Code) trong UPSTREAM_MAPPING.md.

## [1.1.16] - 2026-09-24

### Added

- `EvidenceRecordV2` có thêm optional `findings?: EvidenceFindingV1[]` (mỗi finding có `id`, `text`, `severity: low|medium|high|critical`) để Stage-2 review lọc/ưu tiên theo mức độ nghiêm trọng máy đọc được, thay vì chỉ dựa vào `summary` văn xuôi tự do. Hoàn toàn optional, backward-compatible, không đổi `taskContractHash`; `EvidenceRecordV1` reject `findings` như unknown field.

### Fixed

- `TaskRecordV2` static TypeScript type thiếu `epicId` dù runtime validator đã chấp nhận từ trước (gap từ task roadmap epic tracking); `pnpm typecheck`/`pnpm lint` giờ sạch — đây là các lỗi có sẵn chưa từng được verify vì 2 script này chưa được chạy sau task đó.

## [1.1.15] - 2026-09-24

### Fixed

- `harnix workflow --finish`/`--cancel` giờ regenerate đúng `.harnix/roadmaps/<epic-id>.md` khi active task có `epicId`, phản ánh status `completed`/`cancelled` cuối cùng thay vì để roadmap kẹt ở status trước đó vĩnh viễn (finish/cancel trước đây ghi task qua đường đi riêng, bỏ qua bước refresh mà `--save` bình thường vẫn chạy).

### Changed

- Bảng Members trong roadmap markdown giờ có tiêu đề kèm số lượng (`## Members (N tasks)`) để rõ đây là danh sách đầy đủ; bỏ dòng `**Next task:**`/`**All tasks completed or cancelled.**` ở cuối file — field `nextTask` trong JSON của public command `harnix roadmap --id <epic-id>` không đổi.

## [1.1.14] - 2026-09-24

### Changed

- `review.md` (derived task summary) giờ có dòng Verdict ngay sau header — PASS/PENDING (kèm số liệu criteria met)/BLOCKED (kèm loại blocker)/CANCELLED (kèm lý do) — để reviewer biết task pass hay chưa mà không cần đọc hết file. Mục Evidence gộp các entry cùng checkId, chỉ hiển thị lần chạy mới nhất kèm ghi chú số lần rerun trước đó; dữ liệu evidence gốc trong `task.json` không đổi (vẫn append-only, đầy đủ). Thêm quy ước văn phong mới cho task mới vào `harnix-brainstorm`/`harnix-implement`: dòng **Verifies:** dưới mỗi AC, tách What/How trong mỗi Slice, ADR-lite cho `design.md`, và thứ tự Command→Result→Note cho evidence summary — không áp dụng hồi tố cho task cũ.

## [1.1.13] - 2026-09-24

### Fixed

- `harnix context --platform claude` có thể treo vô hạn nếu Claude Code không đóng stdin sau khi ghi hook payload: thêm "claude" vào allowlist fast-path còn thiếu trong `src/cli.ts` (trước đó luôn rơi vào Commander CLI đầy đủ), và thêm idle-timeout 2s cho việc đọc stdin của context hook — nếu không có dữ liệu mới trong khoảng đó, lệnh trả lời ngay với dữ liệu đã đọc được thay vì treo, đồng thời chủ động destroy stream để tiến trình thoát đúng lúc thay vì bị giữ bởi handle còn mở. `readBoundedInput` khác (workflow --save/--evidence) không đổi hành vi.

## [1.1.12] - 2026-09-24

### Added

- Thêm roadmap epic tracking: field `epicId` trên TaskRecordV2 cho phép nhóm nhiều task liên quan cùng một epic; type `EpicRecord` (schema v1) lưu metadata epic dưới `.harnix/roadmaps/<epic-id>.json` cùng derived markdown view; extend `harnix workflow --save` envelope với field `epic` để upsert atomic; command công khai `harnix roadmap [--limit <1..100>] [--id <epic-id>]` liệt kê hoặc chi tiết epic với task members và next-task line.

## [1.1.11] - 2026-09-23

### Changed

- Bổ sung mẫu secret có cấu trúc (AWS, GitHub, Stripe, Slack, Google, Anthropic, private key, JWT, connection string database) vào pnpm run scan:release; thêm danh sách suppression và taxonomy lỗi cụ thể vào skill harnix-check để giảm nhiễu review; bổ sung hướng dẫn quản lý tiến trình nền, cấm nhúng ID kế hoạch vào code artifact, và kinh tế tool-call vào guide kỹ thuật chung; thêm PostgreSQL, MySQL, SQL Server, MongoDB, Redis làm technology hạng nhất — harnix init tự nhận diện và harnix setup seed đúng guide kỹ thuật tương ứng

## [1.1.10] - 2026-09-23

### Changed

- Sua loi harnix workflow --save chi validate ngu phap execution-notes cua plan.md khi co evidence moi trong cung lan save; them PlanningArtifactGrammarError va reason code plan-artifact-invalid de audit/checks phan biet duoc corruption ngu phap voi input that su bi thieu.

## [1.1.9] - 2026-09-22

### Changed

- Sua loi criterionHasFreshSupport/canCompleteTask tinh sai acceptance criteria pending khi mot required check bao phu nhieu tieu chi (chi chap nhan evidence co id trung voi evidence moi nhat tuyet doi thay vi bat ky evidence nao co inputDigest con hop le); cai thien thong bao loi stale cua workflow --finish de neu evidence id/recordedAt; bo sung canh bao ve khoang ho thoi gian truoc --finish trong SKILL.md cua harnix-finish-work.

## [1.1.8] - 2026-09-17

### Changed

- routeWorkflow() dong bo voi carve-out Bypass docs-only/literal-value: them mutation 'docs-only'/'literal-value', bypass tru khi co risk signal contract-change/material-unknown; them test moi trong routing.test.ts.

## [1.1.7] - 2026-09-17

### Changed

- Bypass mo rong: docs-only edit (bao gom viet/sua prompt) va bounded literal-value-only edit (mot hang so, toi da hai file, khong doi behavior/interface/schema) khong con can tao task Harnix, tru khi doi frozen contract hoac chua material product decision. Dong bo o workflow.ts, harnix-brainstorm, agents.ts, AGENTS.md va docs/HARNIX_WORKFLOW.md.

## [1.1.6] - 2026-09-17

### Changed

- Rule tieng Viet trong AGENTS.md template mo rong ro sang giao tiep truc tiep voi nguoi dung, khong chi noi dung task Harnix; dong bo lai wording trong AGENTS.md that cua repo va test/workflow/templates.test.ts.

## [1.1.5] - 2026-09-17

### Changed

- README chi con dung mot version badge ngay dau trang; xoa hai cho nhac version rai rac; scripts/version-sync.mjs va test dong bo theo dung mot managed marker; them Muc luc va viet lai Trang thai thanh bullet.

## [1.1.4] - 2026-09-17

### Changed

- resolveActiveTask/loadTask boc task.json corrupt/truncated thanh TaskValidationError co ten file thay vi de lo JSON.parse SyntaxError tho; giu nguyen redaction o harnix checks/context-report bang cach kiem tra error.cause.

## [1.1.3] - 2026-09-16

### Changed

- review.md giờ liệt kê required checks với evidence mới nhất hoặc 'chưa chạy', kèm timestamp và liên kết tới prd.md/plan.md/design.md khi các file đó tồn tại.
- Đưa review.md vào workflow.md/AGENTS.md canonical (ship tới mọi consumer project) và vào skill harnix-brainstorm/harnix-finish-work, để agent chạy ở repo bất kỳ cũng biết nó tồn tại.

## [1.1.2] - 2026-09-16

### Changed

- workflow --schema giờ derive taskRecord/nested trực tiếp từ manifest export của task.ts, không còn danh sách field hardcode song song với validator.
- Gỡ bỏ --human khỏi status/tasks/checks/audit; review một task giờ chỉ qua .harnix/tasks/<id>/review.md.

## [1.1.1] - 2026-09-16

### Changed

- Thêm review.md tự sinh cho mỗi task, cho phép review bằng cách mở file markdown thay vì chạy CLI command; file này không nằm trong task contract hash nên không làm stale evidence đã pass.

## [1.1.0] - 2026-09-16

### Changed

- Thêm public command harnix skill để mọi agent lấy được skill canonical mà không cần platform setup, và trỏ AGENTS/workflow template tới nguồn skill cùng .harnix/spec/guides có thật.
- Thêm bounded transport harnix workflow --transition, --evidence và --schema để đổi trạng thái hoặc ghi evidence mà không phải round-trip toàn bộ TaskRecord.
- Thêm trường review tuỳ chọn decisions và residualRisks cho TaskRecord v2, nằm ngoài task contract hash, cùng flag --human cho status, tasks, checks và audit.

## [1.0.22] - 2026-09-16

### Changed

- Bổ sung Claude Code làm user-global platform integration thứ tư với skills, marker block trong CLAUDE.md và một owned group hooks.UserPromptSubmit trong settings.json.
- Rút nguồn canonical dùng chung cho skill plan và activation-guard document của mọi configurator, và xoá deprecated setup surface không còn caller.

## [1.0.21] - 2026-09-04

### Fixed

- Sửa lỗi task không bao giờ finish được khi một evidence có timestamp không hợp lệ hoặc ở tương lai (`recordedAt > now`) che khuất một pass hợp lệ ghi sau đó, khiến required check kẹt vĩnh viễn ở `stale`/`evidence-expired`. Việc chọn latest evidence giờ ưu tiên evidence hợp lệ thời gian hơn evidence future-dated/invalid ở `check-report`, `canCompleteTask`, `criterionHasFreshSupport` và `assertVerificationInputsFresh`, đồng thời giữ fail-closed khi chỉ có future evidence và bảo toàn tie-break theo thứ tự append.

## [1.0.20] - 2026-08-28

### Changed

- Đồng bộ canonical agent routing theo nextStage và làm rõ standalone read-only research boundary.

## [1.0.19] - 2026-08-28

### Changed

- Bổ sung standalone read-only research Bypass qua `harnix-research` mà không đọc hoặc mutate active task, đồng thời giữ nguyên task-scoped research trong planning/replan/debugging.

## [1.0.18] - 2026-08-27

### Changed

- Ngăn vòng lặp workflow bằng latest-intent routing, preflight hữu hạn, evidence reuse và retry breaker.
- Thêm planning freshness semantic, save transaction serialized, replay fail-closed và regression cho self-referential evidence.
- Retry hữu hạn transient `EPERM|EACCES|EBUSY` khi atomic rename trên Windows để full-suite/global reconciliation không fail ngẫu nhiên dưới tải.

## [1.0.17] - 2026-08-27

### Changed

- Đưa target-authority guard lên đầu project AGENTS template và ràng buộc profile/workflow vào selected Harnix root đã resolve.
- Thêm regression tests khóa ordering cho rendered và init-generated AGENTS output.

## [1.0.16] - 2026-08-27

### Changed

- Ngăn input glob của active TaskRecord tự làm stale evidence, vẫn raw-hash task lịch sử và giữ sidecar v1.
- Xác thực explicit target trước ancestor lookup, giữ hook-injected context không có target authority và bổ sung structured ambient-canary coverage.

## [1.0.15] - 2026-08-26

### Changed

- Resolve explicit user repository targets before ambient cwd/workspace across generated Harnix instructions and canonical skills, with invalid-target no-fallback safeguards.
- Document HX-TARGET-01 as Harnix self-audit ownership while preserving the external feature-provenance registry and NOTICE.

## [1.0.14] - 2026-08-26

### Changed

- Thêm public harnix resume để phục hồi exact unfinished-task pointer với dry-run, bounded validation và collision fail-close.
- Thêm metadata-only harnix context-report và harnix checks để giải thích effective hook context cùng required-check freshness mà không lộ private content hoặc chạy validation.
- Đồng bộ shared context/check classifiers, README, canonical contracts, consumer templates và machine-checkable provenance cho ba capability mới.

## [1.0.13] - 2026-08-26

### Changed

- Thêm public harnix status read-only với progress, freshness, attention và deterministic next action mà không lộ task prose hoặc ghi state.
- Thêm public harnix tasks resilient với scan/file cap, per-record validation, status filter, active pin và malformed isolation mà không đọc private artifact/history body.
- Thêm cache-only harnix repo-map --impact để xem direct dependencies và reverse dependents theo exact path, depth/limit bounded và deterministic ordering.
- Thêm public harnix audit để tách readiness khỏi completion blockers bằng exact ready-trace/input-freshness semantics mà không chạy check, sửa state hoặc tự chuyển workflow.
- Thêm registry provenance machine-checkable cho mọi capability harness-derived, kèm revalidation ba upstream, landscape evidence và canonical docs mapping.
- Sửa guarded replan re-entry để task ready/in-progress/verifying có thể quay lại audited ready state sau persisted replan mà không mở generic backward transition.
- Cho phép version-sync nhận pnpm argument separator đúng như acceptance command đã tài liệu hóa.

## [1.0.12] - 2026-08-26

### Changed

- Hardening context boundary, canonical unique-token lock-directory ownership (gồm post-read replacement race và legacy file fail-closed), doctor scope và exact workflow state invariants từ review toàn diện.
- Chuẩn hóa canonical context fast path, PublicCliErrorV1, actionable setup exit và offline upgrade availability contract.
- Đồng bộ regression coverage, tarball/footprint/release scanner với actionable setup exit và phân loại source-map TypeScript type reference không làm yếu secret detection; đồng bộ self-host manifest qua `version:sync`, README và normative docs với package cùng bảy canonical workflow skills.

## [1.0.11] - 2026-08-21

### Changed

- Chuyển Codex Harnix hook sang managed inline config.toml và migrate hooks.json cũ an toàn để loại bỏ cảnh báo mixed hook source.

## [1.0.10] - 2026-08-20

### Changed

- Bổ sung vòng review memory project-local: finish-stage có thể ghi learning candidate đủ provenance qua hidden workflow transport idempotent, fail closed và không tự promotion.
- Thêm harnix mem --learning để lọc candidate newest-first, compose với query, user và limit mà không đổi default JSON contract.
- Đồng bộ canonical finish guidance, workflow template và tài liệu safety cho Kiro, Antigravity và Codex.

## [1.0.9] - 2026-08-19

### Changed

- Bổ sung terminal state cancelled với explicit user authority, cancellation journal và idempotent active-pointer recovery mà không bỏ completion gate.
- Route agent tới một current stage-owner skill và đọc riêng đến EOF để tránh batch output truncation, giữ canonical skill byte-identical trên ba platform.

## [1.0.8] - 2026-08-18

### Changed

- Bổ sung context selection-basis sidecar và selectionChanges để resume phát hiện stale candidate inventory, selector và task/config/guide signals mà không chạy repo-map trong hook.
- Thêm deterministic Full ready-trace audit, hidden workflow action và readiness enforcement với bounded diagnostics.
- Bọc persistent learning trong JSON untrusted boundary, thêm redacted no-fix Doctor risk findings và dependency-aware repo-map ranker v2 với lexical v1 rollback.

## [1.0.7] - 2026-08-18

### Changed

- Chuẩn hóa CLI để mỗi invocation chỉ có một command token; repo-map và workflow chọn action bằng mutually-exclusive flags.
- Đổi platform hooks sang harnix context --platform, migrate fragment cũ chưa sửa và bảo toàn hook người dùng đã chỉnh.

## [1.0.6] - 2026-08-18

### Changed

- Bổ sung implicit Harnix routing cho ordinary prompt trên Kiro, Antigravity và Codex mà không yêu cầu người dùng nhắc Harnix, vẫn giữ activation guard no-op ngoài initialized project.
- Chuyển Antigravity sang always-on rules/AGENTS.md không frontmatter; global update xóa legacy rule chưa sửa, preserve legacy rule đã sửa và có regression coverage.
- Revalidate bằng disposable agy cold session, ghi conservative not-run cho surface thiếu login/trust/profile và không suy hook activation từ file presence hoặc validator.

## [1.0.5] - 2026-08-18

### Changed

- Thêm version:sync để đồng bộ package metadata, bảy canonical skill và CHANGELOG an toàn, idempotent.

## [1.0.4] - 2026-08-18

### Fixed

- `AGENTS.md` do `harnix init` sinh ra nay nêu rõ và liên kết trực tiếp tới `.harnix/workflow.md` như nguồn workflow chính trước khi agent phân loại, persist hoặc hoàn tất task.

## [1.0.3] - 2026-08-18

### Changed

- Rút gọn hidden agent persistence transport từ `harnix internal workflow ...` thành `harnix workflow ...`; bốn operation `inspect`, `save`, `snapshot` và `finish` giữ nguyên JSON, validation và freshness semantics, nhưng command cũ không còn compatibility alias.
- Đồng bộ CLI registration, canonical workflow docs, README, consumer templates, bảy stage skills và workflow contract tests với namespace mới; `harnix internal context` vẫn là protocol riêng cho platform hook.

## [1.0.2] - 2026-08-18

### Fixed

- Root `AGENTS.md` nay luôn triage Bypass/Lite/Full trước khi chọn việc, chỉ tiếp tục implementation plan khi người dùng thực sự yêu cầu thay đổi và route rõ từng stage owner.
- Consumer AGENTS/workflow cùng bảy canonical skills nay mô tả đầy đủ hidden `inspect|save|snapshot|finish` transport, JSON stdin envelope, TaskRecord v2 fields và completion ownership để agent không ghi trực tiếp workflow state.
- README nay có happy path từ `init`/global setup/trust tới yêu cầu tự nhiên trong coding agent, diễn giải Doctor, ownership đúng cho bootstrap/spec/workflow/task/research/journal và không còn ví dụ Doctor lặp.

### Changed

- Đồng bộ package, README và `metadata.version` của bảy canonical workflow skills ở source release `1.0.2`; public CLI, TaskRecord schema, transition và platform integration contract không đổi.

## [1.0.1] - 2026-08-17

### Fixed

- Dùng code-unit comparator và locale-independent case normalization cho production output deterministic, sửa config Unicode có thể tự tạo thứ tự rồi tự reject và loại locale drift khỏi manifest, lifecycle, diagnostic, context cùng repo-map search.
- Package contract không còn xem pnpm store, task history hoặc test fixture là package publishable; self-host verification áp dụng cùng normalized line-ending semantics với managed ownership.
- Self-host test nay validate committed repo-map bằng canonical reader, cache được regenerate để public query không còn trả `invalid`, và inventory loại hard-excluded tree trước khi enumerate/output.

### Changed

- Đồng bộ package, CLI, bảy canonical workflow skill, self-host generator metadata và current-state documentation ở release `1.0.1`; schema, dependency, baseline, fixture và version lịch sử được giữ nguyên.
- Hoàn tất audit repository ngày 2026-08-17 với năm finding F1–F5 có reproduction, root cause, remediation và regression evidence; thay đổi này không tuyên bố package đã được publish lên npm.

## [1.0.0] - 2026-08-14

### Changed

- Nâng repository lên release `1.0.0` sau khi hoàn tất review/refactor toàn diện và đồng bộ package, CLI, self-host generator metadata cùng tài liệu trạng thái.
- Đồng bộ `metadata.version` của cả bảy canonical workflow skills với package version và thêm regression contract để ngăn version drift trong các release sau.
- Giữ nguyên toàn bộ version lịch sử trong changelog, migration fixtures và Harnix task evidence; thay đổi này không phải tuyên bố package đã được publish lên npm.

## [0.6.17] - 2026-08-14

### Fixed

- Global managed fragments nay fail closed trước khi ghi nếu content tự chứa marker boundary hoặc JSON member không match stable selector; JSON pointer/key như `__proto__` được xử lý bằng own properties trên object không prototype để tránh prototype mutation và data loss.
- Repo-map không còn loại nhầm file hợp lệ bắt đầu bằng `..`, validate mọi scan limit là positive integer và dùng code-unit ordering xuyên inventory, outline, cache và search tie-break.
- Public diagnostics và release scanner che/phát hiện thêm UNC, Windows forward-slash, macOS user paths cùng unquoted high-signal secrets; scanner có negative controls để không tự match escaped code/HTTPS URLs, còn init/rule seeding không nuốt permission/I/O errors hay ghi đè directory collision.

### Changed

- Hợp nhất bounded stdin, safe glob và filesystem existence probes thành các pure utilities có boundary regressions dùng chung.
- Tách pure marker, RFC 6901/JSON tree và manifest error khỏi global reconciliation transaction; module hotspot giảm 190 dòng trong khi giữ public API và rollback semantics.
- Hoàn tất continuation audit toàn repository với coverage matrix, severity/root cause/disposition/verification cho F1–F9; phần skill content version từ `0.6.16` được giữ như một slice nhỏ trong baseline tổng thể.

## [0.6.16] - 2026-08-14

### Added

- Bảy canonical workflow skills nay công bố content version độc lập qua `metadata.version: "1.0.0"`; catalog validate SemVer và expose version trong `SkillTemplate` trong khi ba platform vẫn cài byte-identical `SKILL.md`.

### Fixed

- Workflow finish có thể recover an toàn từ `completed/finishing` còn active sau journal/archive failure, không ghi duplicate completion journal và chỉ clear matching active pointer.
- Global managed manifest fail closed khi marker begin/end của một hoặc nhiều managed blocks trùng hay chứa chéo, tránh fragment dùng chung boundary rồi hỏng khi reconcile/remove.
- Khóa transitive dev-tool dependencies về `nanoid@3.3.18` và `esbuild@0.28.1` để loại các advisory hiện hành trong khi giữ Node.js `>=18` và toolchain `tsup`/Vitest hiện có.

### Changed

- Đồng bộ PRD, workflow, implementation plan, README và agent guide với skill-version contract cùng evidence status hiện tại của Phase 6.

## [0.6.15] - 2026-08-14

### Changed

- `harnix-brainstorm` nay luôn trình bày context checkpoint trước ready gate, gồm outcome, constraint, repository-derived decision, giả định và material choice còn mở để người dùng có thể sửa hiểu nhầm trước implementation.
- Brainstorm vẫn evidence-first: chỉ hỏi từng blocking question khi câu trả lời có thể đổi outcome; nếu không còn blocker thì nói rõ lý do và tiếp tục mà không thêm approval lần hai.
- Canonical workflow, project template và regression tests được đồng bộ với contract context checkpoint.

## [0.6.14] - 2026-08-14

### Added

- Hidden workflow inspect/continue nay project `contextDrift` xác định từ context manifest, gồm `changed`, `missing`, `unreadable` và `unverified`, để continuation bắt buộc replan trước context reselection khi state cũ.
- TaskRecord schema v2 bổ sung `criterionIds`, `inputs`/`@task-contract`, criterion-check evidence intersection, canonical `inputDigest`, hidden snapshot command và immutable task-owned verification-input sidecar.

### Changed

- New tasks use schema v2; exact v1 reading remains compatible, completed v1 is preserved, unfinished v1 can migrate only through explicit `replan` evidence, and Doctor reports `legacy-task-schema` without rewriting task data.
- Workflow save recomputes input snapshots to reject stale verification races, while finish recomputes latest required snapshots and reports only check IDs with safe relative changed/missing paths.
- PRD, canonical workflow, implementation contracts, harness research, upstream mapping, seven workflow skills, project agent template and focused safety/migration fixtures now describe and enforce the same C1–C3 contract.

## [0.6.13] - 2026-08-14

### Changed

- Việt hóa toàn bộ văn xuôi hướng người đọc trong hồ sơ task nghiên cứu năng lực harness, gồm `task.json`, PRD, kế hoạch và ba tài liệu nghiên cứu, đồng thời bảo toàn schema, ID, lệnh, đường dẫn, URL, revision, hash, timestamp và code literal.

## [0.6.12] - 2026-08-14

### Changed

- Root `AGENTS.md` và template `AGENTS.md` được đóng gói nay yêu cầu agent luôn dùng tiếng Việt khi tạo hoặc cập nhật nội dung task Harnix, đồng thời giữ nguyên identifier, command, path, schema field và trích dẫn nguồn khi cần cho độ chính xác kỹ thuật.
- Bổ sung regression test bảo đảm policy ngôn ngữ task xuất hiện đồng nhất trên cả repository và project mới được khởi tạo.

## [0.6.11] - 2026-08-13

### Changed

- Workflow persistence now fails closed when ready gates are empty, preserves persisted criterion text and required-check definitions as monotonic obligations, and revalidates non-empty Full artifacts on every ready transition.
- Task IDs use readable lowercase kebab-case slugs, Full plans expose evidence-backed implementation checklists, and forced Lite routing reports deterministic risk conflicts without changing precedence.
- Repository-derived context is explicitly delimited as bounded untrusted data across Kiro, Antigravity, and Codex, with adversarial fixtures for malicious README, comments, generated data, duplicates, oversized input, unsafe paths, and nested-root noise.
- Project update now reports metadata-only manifest reconciliation through `metadataUpdated` without claiming that managed file content was updated.

## [0.6.10] - 2026-08-13

### Added

- Added two reusable, independent review prompts: one exercises Harnix workflow scenarios in disposable fixtures and researches evidence-backed remediations; the other benchmarks current coding-agent harness mechanisms and produces a guardrail-aware capability backlog.

## [0.6.9] - 2026-08-13

### Changed

- `harnix-check` now activates for standalone code review and review-feedback evaluation, uses bounded read-only scope, and reports evidence-backed findings with calibrated severity, precise locations, fix direction, verdict, omitted checks, and residual risk.
- Generated project instructions now route standalone code review explicitly to `harnix-check` while preserving one seven-skill workflow and requiring a normal task before any review-driven fix.
- Workflow routing now gives blocked tasks precedence over replanning, assigns debugging exclusively to `harnix-debug`, and requires the explicit `verifying/finishing` handoff before completion persistence.
- Added a self-host regression that keeps this repository's managed workflow, manifest, config, common guide, and repository-map cache aligned with the packaged lifecycle.
- Antigravity's packaged global rule now includes valid rule frontmatter, preventing the current Desktop/CLI plugin loader from rejecting the rule and skipping its Harnix activation surface.

## [0.6.8] - 2026-08-13

### Changed

- Workflow routing now explicitly distinguishes requested action, work kind, mutation scope, risk, active state, and stage owner; standalone code review stays read-only while review-and-fix enters the normal task lifecycle.
- Added hidden JSON-only workflow inspect/save/finish operations with legal transition, evidence-preservation, Full-artifact, completion-journal, and active-pointer safeguards.
- Task and Doctor integrity checks now validate status/checkpoint and evidence relationships, report historical task/journal drift without rewriting it, and retain completed records whose transient artifact paths are no longer safe.
- Generated consumer instructions use the repository's own release instruction instead of imposing Harnix package-version or changelog rules.

## [0.6.7] - 2026-08-13

### Fixed

- Fixed `harnix init` failing on valid mixed-case or locale-sensitive repository paths when creating the repository-map cache.

## [0.6.6] - 2026-08-13

### Changed

- Generated project `AGENTS.md` now explains safe cache-only `repo-map` discovery, Doctor repair, and the prohibition on invoking repository-map operations from platform hooks.

## [0.6.5] - 2026-08-13

### Added

- Fresh `harnix init` now creates the safe repository-map cache, and `harnix repo-map --query <text> [--limit <count>]` provides a short cache-only query command.

### Changed

- Public commands now always emit JSON and no longer require or expose a redundant `--json` flag.

## [0.6.4] - 2026-08-13

### Changed

- Commit requests now require a displayed change summary and proposed commit message followed by explicit user approval before staging or committing.

## [0.6.3] - 2026-08-13

### Changed

- README and generated project `AGENTS.md` now document the required patch-version and changelog update before every task completion.

## [0.6.2] - 2026-08-13

### Changed

- Every completed Harnix task now increments the package patch version and updates this changelog before its task record is persisted as completed.
- Added a disposable, deterministic repository-map cache with safe inventory, structural-only lexical retrieval, hidden refresh/query operations, and project Doctor repair; platform hook fast paths remain read-only and unchanged.

## [0.6.1] - 2026-08-13

### Changed

- Generated project `AGENTS.md` bootstrap no longer includes Harnix begin/end markers; the independent marker-based Codex user-global reconciliation contract is unchanged.
- Stack profiling is moving to config v2 with independent source-language and typed technology IDs, explicit no-rescan v1 migration, bounded explainable detector evidence, and a metadata-driven guide catalog. The frozen contract prevents framework/runtime markers from overclaiming source languages and preserves compatible unknown configuration fields.
- Detection also ignores agent/tooling namespaces, preventing their hooks and helper scripts from being persisted as consumer-project language evidence.

## [0.6.0] - 2026-08-12

### Changed

- Seven Harnix workflow skills now have canonical `src/skills/harnix-*/SKILL.md` sources adapted from the frozen Trellis, ECC, and Superpowers baselines. They restore decision-complete ready review, critical plan review, observed RED–GREEN–REFACTOR, root-cause debugging, claim-to-evidence verification, safe resume/finish behavior, and byte-identical Kiro/Antigravity/Codex installation without mandatory worktrees, subagents, commits, branches, pushes, or pull requests.
- `harnix init` now detects Composer and PHP source projects, records the `php` profile language, and seeds PHP-specific engineering guidance.
- `harnix init` is now zero-option and non-interactive by default, inferring the developer journal ID from the OS user and auto-detecting the stack; `--user` and `--languages` remain optional overrides while the old `--yes` flag is a hidden no-op compatibility alias.
- Init output now reports project status, selected developer/languages, and sorted per-path `created`, `updated`, `unchanged`, `preserved`, and warning arrays.
- New projects no longer contain the redundant `.developer` file or empty `tasks/` and `workspace/<developer>/` placeholders; task and journal writers create their namespaces lazily.
- Generated common and C#/.NET/ABP guides now contain actionable architecture, security, persistence, cancellation, testing, and verification rules; the project workflow template now includes routing, ready-gate, implementation, and two-stage verification guidance.
- Generated workflow and AGENTS bootstrap instructions now resolve the nearest initialized project ancestor or workspace root, so nested working directories follow the same activation guard as global integrations.
- Generated `AGENTS.md` now places Harnix version and project-local workflow/task/guidance/diagnostic scope above the workflow, and adds a concise `Project profile` with configured languages and package paths; it does not use a “Detected repository” heading.
- Self-hosted workflow instructions and global skills now declare incoming state, persistence boundaries, and exit handoffs; project profiles are discovery seeds rather than complete repository truth, and research artifacts retain remaining uncertainty.

## [0.5.0] - 2026-08-11

### Added

- User-global setup refactor plan with current official Kiro, Antigravity, and Codex paths, hook schemas, ownership isolation, migration, security, and acceptance gates.
- User-global Harnix integrations for Kiro, Antigravity Desktop/CLI and Codex, with namespaced skills, rules/instructions, current hook schemas and independently owned manifests per platform root.
- Explicit global lifecycle: `setup`, `update --global`, Doctor JSON v2/global repair, scoped global uninstall, and manifest-backed cleanup for only safe standalone legacy project surfaces.
- Isolated-home tarball/release fixtures, Windows `.cmd` launcher coverage, collision/rollback/lock regressions, and a cold non-Harnix hook performance gate.
- Phase 5 regression coverage for legacy-data migration, managed setup/uninstall ownership, workflow completion, CLI exit/redaction behavior, doctor findings, path containment, and concurrent journal writes.
- Repository review and remediation roadmap in `docs/REVIEW_REFACTOR_PLAN.md`.
- README usage guide covering installation, quick start, CLI flags, platform setup, workflow, CI and troubleshooting-oriented lifecycle commands.
- `harnix init` now seeds a root `AGENTS.md` bootstrap that explains CLI versus skill responsibilities, Bypass/Lite/Full routing, skill order, persisted states, recovery, safety rules, and verification expectations.

### Changed

- Package metadata, build-time CLI metadata và generated manifests nay cùng lấy version `0.5.0` từ một nguồn `package.json`.
- `setup` now runs from any directory and installs only explicit user-global platform integrations; `init` remains project-local and creates only `.harnix` data.
- Package metadata and CLI help now distinguish project-local workflow data from user-global platform integrations.
- Global reconciliation preserves unrelated, untracked and user-modified content; it preflights all selected roots, uses stable locks and reports safe drift instead of overwriting collisions.
- The packaged CLI uses a lean canonical `internal context` fast path, keeping a non-Harnix Antigravity hook no-op output-free while meeting the cold-start release threshold.
- Test coverage is organized by behavior and boundary (`workflow`, `support`, focused core/lifecycle files) instead of historical Phase-labelled files.
- Phase 5 now refuses staged legacy-content mismatches before activation or cleanup, preserves modified obsolete-template ownership deterministically, preflights destructive uninstall paths, protects `.harnix` and task-state paths from symlink/junction escapes, and keeps customized Harnix instruction blocks intact on first platform setup.
- `harnix init` now always creates the `.harnix/` namespace regardless of existing Trellis folders or skills; it no longer exposes legacy migration through the init flow.
- CLI entry-point detection now resolves symlinked pnpm global installs before comparing module paths, so `harnix` executes normally after `pnpm add -g .` on Windows.
- README now documents pnpm 11 global CLI registration from source, `PNPM_HOME`/`PATH` recovery on PowerShell, project-local execution, and the unpublished npm-package limitation.
- README now documents the fail-safe legacy Trellis migration flow, what `--migrate` transfers, and why old Trellis skills remain until explicit cleanup.
- Setup, update, and uninstall now preserve user-modified platform files and injected blocks, reconcile obsolete ownership safely, retain unrelated Codex hook keys, and prevent removed platforms from being recreated.
- Migration now inventories and hash-verifies legacy specs, tasks, and journals in staging before activation; explicit cleanup removes only discovered verified legacy roots.
- Workflow/task validation now persists completion before archive, honors the latest required evidence, clears resumed blockers, and rejects incomplete completed records.
- CLI automation now preserves language detection, avoids non-TTY prompts, supports stable doctor JSON/exit semantics, consumes validated hook-event `cwd`, and redacts project paths from errors.
- Context and journal processing now normalize/deduplicate inputs, disclose unsafe or omitted sources, bound retained search results, and serialize concurrent in-process appends.
- Doctor and release scanning now cover deterministic lifecycle drift, hooks, injections, sensitive values, attribution, packaged output, and isolated generated fixtures.
- Detection ignores additional generated/cache trees, excludes React Native-only projects, and uses bounded directory traversal; init performance measurement now uses a representative Vue/Nest monorepo fixture.
- Platform rendering is separated into Kiro, Antigravity, and Codex configurators, and package version metadata has one build/runtime source.

### Security

- Project writes and destructive lifecycle operations now preflight repository containment and reject traversal plus symlink/junction escapes.
- User-global writes are anchored to verified user roots, never use a real profile in automated tests, and preserve concurrent editor changes during managed transactions.
- Runtime dependency audit remains clean. The single Low development-only esbuild advisory is explicitly risk-accepted until tsup publishes a compatible patched range; Harnix never invokes esbuild's affected development server, and adding a pnpm workspace solely for an override would violate the one-package/no-workspace product contract.

## [0.4.0] - 2026-08-07

### Added

- Phase 4 lifecycle commands: managed `update` with explicit restore, offline-by-default upgrade planning, safe uninstall/purge confirmation, journal `mem`, and deterministic `doctor --fix` reporting.
- Staged legacy migration with preview, conflict detection, atomic activation, verification, and opt-in legacy cleanup.
- Managed ownership now preserves user-modified/deleted files without re-baselining them; setup records Harnix-owned platform templates for safe later lifecycle operations.
- Packaging/release gates now inspect tarball contents, smoke install the tarball for every supported platform combination, measure init/footprint, and scan release output for secrets, machine paths, one-package, and one-bin invariants.

## [0.3.0] - 2026-08-07

### Added

- Phase 3 workflow and platform parity: managed workflow/skills, research/debug/verification guards, bounded internal context hooks, Codex adapter parity, and Kiro/Antigravity project-local setup.

## [0.2.0] - 2026-08-07

### Added

- Phase 2 completed: managed manifest rollback, full TaskRecord v1 validation, context ranking/persistence, learning promotion proposals, rule attribution, and 53-test acceptance verification.
- Phase 2 foundation: managed-file hashing/ownership, versioned task validation and transitions, bounded ranked context, journal search, and learning-candidate scoring.
- Phase 2 task artifacts: active-task persistence, validated context manifests, Lite/Full task artifact rules, and managed ownership reconciliation.
- Detection cục bộ, deterministic cho C#/.NET/ABP, NestJS, Python, Java/Spring, Go, React, Vue và monorepo.
- Discovery package manager và verification script chỉ đọc; bỏ qua dependency/generator tree và không thực thi script dự án.
- Config YAML Harnix v1: validation schema, canonical sorting, safe package path, reject future schema và preserve compatible unknown keys.
- Init core idempotent tạo `.harnix` project data; legacy `.trellis`/`.trellis-pro` được preview no-write khi chưa yêu cầu migrate.
- Public CLI `init`/`setup`; Kiro và Codex project-local setup idempotent, Antigravity được nhận diện nhưng chưa sinh hook/settings v1.
- Init test coverage cho config preservation, dry-run và performance; Kiro steering chỉ nạp ngôn ngữ đã detect.
- `pack:check` tạo và kiểm tra đúng một tarball Harnix trong `.artifacts`.
- `init` hỗ trợ prompt interactive có test injection, đồng thời giữ automation flags cho CI.
- Codex setup merge giữ lại `UserPromptSubmit` do người dùng sở hữu và thay thế duy nhất Harnix hook.
- Phase 1 hoàn tất: fresh `pnpm install --frozen-lockfile --ignore-scripts`, build, lint, typecheck, 44 test, `test:acceptance`, `pack:check`, branding scan và `git diff --check` đều pass.

## [0.1.0] - 2026-08-05

### Added

- Documentation baseline: PRD, workflow chuẩn, implementation plan, upstream baseline, research và mapping.
- Hướng dẫn cho coding agent và README tiếng Việt.
- Package TypeScript ESM `@tamtiger/harnix`, binary `harnix`, toolchain pnpm/tsup/Vitest/ESLint và lockfile.
- CLI help/usage tối thiểu, license AGPL-3.0, NOTICE và các script gate đã được khóa.
- Primitive an toàn cho normalized project path, Git-root discovery, containment qua symlink/junction và atomic write.
- Unit tests cho packaging invariant, path safety và rollback khi atomic replacement lỗi.
- Changelog theo Keep a Changelog, link từ README và quy tắc bắt buộc cập nhật `Unreleased` trước mỗi commit implement.

### Security

- Không tạo `pnpm-workspace.yaml`; chỉ một publishable package được kiểm thử.
- `.gitignore` loại trừ dependency, build output, artefact và pnpm store cục bộ.

## [Documentation baseline] - 2026-08-05

### Added

- Quyết định sản phẩm Harnix, contract v1, workflow và provenance upstream được chốt tại commit `d01239f`.

[0.6.7]: https://github.com/tamtiger/harnix/compare/v0.6.6...v0.6.7
[0.6.6]: https://github.com/tamtiger/harnix/compare/v0.6.5...v0.6.6
[0.6.5]: https://github.com/tamtiger/harnix/compare/v0.6.4...v0.6.5
[0.6.4]: https://github.com/tamtiger/harnix/compare/v0.6.3...v0.6.4
[0.6.3]: https://github.com/tamtiger/harnix/compare/v0.6.2...v0.6.3
[0.6.2]: https://github.com/tamtiger/harnix/compare/v0.6.1...v0.6.2
[0.6.1]: https://github.com/tamtiger/harnix/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/tamtiger/harnix/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/tamtiger/harnix/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/tamtiger/harnix/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/tamtiger/harnix/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/tamtiger/harnix/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/tamtiger/harnix/commits/main
[Documentation baseline]: https://github.com/tamtiger/harnix/commit/d01239f
