# Đối chiếu đề xuất tiết kiệm token với số liệu thật

Ngày 2026-12-10. Mục tiêu của đề xuất: agent đọc ít hơn, gọi model ít hơn, không giảm chất lượng. Tài liệu này đặt từng giải pháp cạnh số đo của chính Harnix để chọn phạm vi epic. Số liệu từ `node scripts/audit-agent-usage.mjs` (chỉ số đếm, một máy, 9 đến 16 session Harnix mỗi agent) và `pnpm measure:tokens`; theo `docs/AGENT_USAGE_AUDIT.md` chỉ chốt cải tiến từ chỉ số có `confidence` cao hoặc trung bình. Công cụ đo của epic nằm ngoài repo, số đo ghi vào evidence.

## Kết luận ngắn

Trong 5 giải pháp, chỉ **Code Map** có việc kỹ thuật xác định còn thiếu, và đó là phạm vi của epic này. Delegation, nạp ngữ cảnh theo nhu cầu và nén đầu ra phía Harnix đã có và đo được ở mức tốt; chỗ còn thiếu là hành vi tuân thủ của agent, không sửa được bằng thêm code. Deduplication có thật nhưng không nên làm trong epic này (mục 5).

## 1. Code Map (P0): làm trong epic

Độ chính xác trích symbol, regex hiện tại so với tree-sitter làm chuẩn, trên mã thật (recall; n là số symbol chuẩn):

| Ngôn ngữ | Số file | Type | Method/hàm | Có grammar | Kết luận |
|---|---|---|---|---|---|
| C# | 110 (và `payment-hub` 2.045) | 86,4% (89,5%) | **18,5%** (48,2%) | có, 5.0 MB | kém; member 1 sửa regex: 100% và 92,7% (đo thử trên 110 file) |
| TypeScript | 1.686 | 99,4% | 94,2% | có, 1,4 MB | gần đủ |
| TSX | 234 | 98,1% | 90,3% | có nhưng grammar riêng, 1,4 MB | gần đủ, giữ regex |
| Python | 543 | 98,1% | 95,1% | có, 0,45 MB | gần đủ |
| JavaScript (.js, .mjs, .jsx) | 988 | 38,0% (n=50, precision 82,6%) | 84,5% | có, 0,4 MB | type ít mẫu; method chấp nhận được |
| Rust | 17 (54K dòng) | 43,0% | **0%** | có, 1,1 MB | kém: regex không biết `fn` |
| Shell | 50 | không có | **0%** | có, 1,3 MB | kém: regex không biết hàm shell |
| Kotlin | 16 | không đo | không đo | không có trong gói | ngoài phạm vi |

Ba ngôn ngữ regex thật sự kém là C#, Rust và shell. Member 2 ship grammar cho C# (đóng nốt khoảng 7% method còn lại sau member 1) và Rust (regex 0% hàm); shell để sau vì giá trị thấp (138 hàm trong 50 file nhỏ) và grammar 1,3 MB.

Bản sửa regex của member 1 giữ riêng cho `cs` (`dec-cs-only`) và số đo xác nhận lựa chọn này: áp bản sửa thử cho mọi ngôn ngữ ngoặc nhọn làm recall method của TypeScript giảm từ 94,2% xuống 89,3%.

Outline rẻ: chỉ bằng 4,0% số token của file (`payment-hub`) và 1,4% (`wms`) trước sửa; sau sửa thử 5,5% và 1,6%. Sửa độ chính xác làm outline dài hơn khoảng 37% nhưng đầy đủ hơn, vẫn rẻ hơn đọc cả file hơn 18 lần.

Điều benchmark này **chưa** chứng minh: sửa độ chính xác làm agent đọc ít file hơn. Số audit cho thấy đòn bẩy lớn hơn là mức dùng: `repoMapShare` của Claude 20/420 (4,8%), Antigravity 57/376 (15,2%), Kiro 18/358 (5,0%), OpenCode 0/106. Sửa regex là việc rẻ và an toàn nhưng không nên kỳ vọng nó một mình giảm token; ghi trung thực vào evidence.

Quyết định đã chốt với người dùng:
- Member 1 sửa regex C# (không dependency, chỉ `cs`).
- Member 2 thêm lớp `web-tree-sitter` với 2 grammar C# và Rust, khoảng +6,1 MB cho gói (`dec-grammars-by-data`). Quyết định đổi hai lần theo số đo: ban đầu 3 grammar C#, TypeScript, Python; người dùng xác nhận lại rồi chất vấn sau khi có số đo đa ngôn ngữ, và chọn C# + Rust (2026-12-10) vì TypeScript và Python regex đã đạt 94 đến 99% còn Rust 0% hàm.
- `.tsx` không có grammar vì cần `tree-sitter-tsx.wasm` riêng (1,4 MB) và regex đã đạt 98,1% type, 90,3% method; kế hoạch ban đầu ghi nhầm "gồm tsx" đã được sửa.
- Grammar Rust đã kiểm trên Node 18.20.8; chỉ có 17 file Rust (repo `ECC`) nên số đo Rust có cỡ mẫu nhỏ (`risk-rust-sample`).

## 2. Cheap-first delegation (P0): đã có, vấn đề là tuân thủ

Đã có: `delegationHint` luôn nằm trong preflight, hook `PreToolUse` của Claude in ba dòng mở đầu cho subagent, reference `harnix-plan --reference delegation`, quyết định của người dùng ngày 2026-12-01 trong `AGENTS.md`.

Số đo: session chính đọc nhiều hơn session con (Claude `mainBulkReads` 103 so với 96 lần tìm kiếm của session con; Antigravity 1.828 lần đọc ở session chính và 1 prompt subagent; OpenCode 342 và 7). `subagentPromptHasRepoMap`: Claude 7/14, Kiro 0/14. `delegationRefLoaded`: 1, 0, 0, 0. Phần lớn chỉ số này có `confidence` thấp. Không có việc mã mới nào được chốt từ đây; đo lại bằng `--since` và `--compare` sau vài tuần.

## 3. Progressive Context (P0): đã có, hết chỗ để cắt

`pnpm measure:tokens`: khối luôn nạp 1.536 token, `workflow.md` 2.457 (98% trần), `harnix-plan` 1.698 trên trần 1.700, `harnix-implement` 95%, một phiên Lite khoảng 9.760 token. Skill và reference đã nạp theo `nextStage` và `--reference`.

Một tín hiệu đáng điều tra, độ tin cậy trung bình: `truncatedLoads` của Claude 11/27 (40,7%), tức agent cắt đầu ra `harnix skill` bằng `head` hoặc `tail`. Chưa rõ nguyên nhân, chưa chốt cải tiến; điều tra trước khi đổi bất cứ thứ gì trong khối luôn nạp (trần token).

## 4. Output Compression (P0): phía Harnix đã xong

`briefWrites` 128/134 (95,5%) Claude, 158/163 Antigravity, 75/78 Kiro; `inspectShare` 1 đến 4%; kết quả lớn hơn 20.000 ký tự: 0 đến 1; trung bình khoảng 1,8 nghìn ký tự mỗi lệnh `harnix` ở Claude; một vòng đời Lite tốn 352 token đầu ra. `--run-check` đã cắt đuôi và giữ log thô ở `.harnix/tmp/check-logs/`, bằng chứng đầy đủ vẫn nằm trong evidence.

Phần còn lại là đầu ra của lệnh ngoài Harnix (grep, build, test): nén chúng cần hook sau công cụ, khác nhau theo nền tảng và có thể che lỗi, mâu thuẫn với nguyên tắc không đánh đổi chất lượng. Không làm.

## 5. Context Deduplication (P1): có trùng lặp thật, không làm trong epic này

Nhận định ban đầu "epic này không sửa `SKILL.md` nào" đúng về chữ nhưng được viết trước khi kiểm tra. Kiểm tra bằng grep ngày 2026-12-10:

- 12 tệp skill và reference cùng 2 template (`activation.ts`, `workflow.md`) nhắc `repo-map`. Không tệp nào nêu ngôn ngữ được hỗ trợ, regex hay độ chính xác của bộ trích xuất, nên epic này không làm sai lời nào trong đó: dự kiến không sửa `SKILL.md` nào (grep lại sau implement).
- Có một chỉ dẫn lặp lại thật: "dùng `repo-map --refs` hoặc `--outline` trước `grep -r` hoặc lần đọc thứ hai một file" xuất hiện ở khối luôn nạp (`activation.ts:17`) rồi lại ở `harnix-plan` (dòng 32), `harnix-debug` (33), `harnix-research` (23), `harnix-implement` (29), `harnix-review` (14) và reference `delegation` (6). Ước lượng khoảng 1.700 đến 2.000 ký tự (khoảng 430 đến 500 token) cộng dồn; một phiên chỉ nạp vài skill nên chi phí thực tế mỗi phiên nhỏ hơn.

Không nên gộp vì hai lý do có số liệu:
1. Mức dùng `repo-map` đang thấp (5 đến 15%). Bớt nhắc nhở khi tuân thủ đã thấp có nguy cơ làm nó thấp hơn, và chưa có benchmark chứng minh ngược lại.
2. Cursor chỉ nhận skill, không có khối luôn nạp (xem `AGENTS.md`), nên với Cursor các skill là đường duy nhất tới chỉ dẫn này.

Nếu muốn làm, mở task riêng: giữ nguyên bản đầy đủ ở khối luôn nạp và `harnix-plan`, rút các bản còn lại thành một mệnh đề ngắn, đo `repoMapShare` trước và sau bằng `audit --compare`, và chỉ giữ nếu tuân thủ không giảm. `harnix-plan` đang ở 1.698 trên trần 1.700 nên việc rút gọn ở nơi khác cũng giải phóng chỗ cho nó.

## 6. Vì sao agent không dùng repo-map (nghiên cứu 2026-12-10)

Số đo Claude, 12 session Harnix (`node scripts/audit-agent-usage.mjs`, counts only): `repoMapShare` 23 trên 452 lần tìm kiếm, 5,1%, độ tin cậy cao. Session con: `childRepoMapShare` 2 trên 98 (2%, cao), trong khi `subagentPromptHasRepoMap` 7 trên 14 (50%, thấp). Nghĩa là nhắc `repo-map` trong prompt cho subagent gần như không đổi hành vi của subagent.

Nguyên nhân tìm được, theo thứ tự bằng chứng:

1. **Hook nhắc đúng lúc chưa được cài trên máy này.** `harnix setup --claude --dry-run` báo sẽ tạo mới `claude-global-context-hook` và `claude-global-pretool-hook`; `~/.claude/settings.json` không có nhóm hook `harnix` nào trong `UserPromptSubmit` và `PreToolUse`. Khối `CLAUDE.md` thì đã có (`unchanged`) và skill ở mức `updated` (cũ). Hook `PreToolUse` (`src/commands/pretool-hint.ts`) là cơ chế duy nhất nhắc ngay lúc agent chuẩn bị Grep; không cài thì chỉ còn một dòng trong khối luôn nạp.
2. **Chỉ dẫn nằm trong khối dài.** Dòng về `repo-map` là mục 10 trong 11 mục của khối luôn nạp; sau khi ngữ cảnh bị nén nó càng ít nổi. Thêm chữ vào đó không giải quyết (trần token, nguyên tắc không thêm) và số liệu mục 2 cho thấy chỉ dẫn chữ là kênh yếu.
3. **Tìm kiếm ở session con không đi qua hook của cha.** Phần lớn tìm kiếm nằm trong subagent (96 trên 98 lần ở session con là tìm kiếm thủ công); hook hiện chỉ in tiền đề uỷ thác ở lúc gọi công cụ `Task`/`Agent` và dựa vào việc agent cha dán nó vào prompt.
4. **Phạm vi hook hẹp.** `pretoolHintFor` chỉ nhắc khi mẫu tìm là một định danh (Grep, `grep`/`rg` đệ quy, `Select-String` trên liệt kê đệ quy). Không có gợi ý cho đọc cả file nguồn lớn, mẫu nhiều định danh (`A|B`) hay `Glob`. Chưa có số đo tỷ lệ tìm kiếm rơi ngoài hình dạng này (chưa ai đếm).

Đề xuất task thứ ba (chưa tạo; cần quyết định của người dùng về thứ tự epic và việc ghi vào `~/.claude`), mỗi bước chỉ làm nếu bước trước chứng minh cần:

- **Bước 0, không code, cần cho phép:** cài hook bằng `harnix update --global` (ghi vào `~/.claude`), ghi `repoMapShare` và `childRepoMapShare` trước và sau (`--since`, `--compare`, ít nhất 10 session mới). Đây là hành động rẻ nhất và có thể giải quyết phần lớn.
- **Bước 1, đo (script thủ công, counts only):** phân loại lời gọi tìm kiếm theo hình dạng (định danh đơn, nhiều định danh, đường dẫn, đọc cả file nguồn) và theo việc hook có hoạt động không; cập nhật `scripts/audit/catalog.mjs`. Không chốt thay đổi code khi chưa có số này.
- **Bước 2, code, chỉ khi bước 1 chỉ ra hình dạng chưa phủ chiếm đa số:** mở rộng `pretoolHintFor` (tĩnh, không trạng thái, không config) cho hình dạng đó; test trong `test/unit/commands/pretool-hint.test.ts`.
- **Bước 3, chưa xác minh:** Claude Code có sự kiện `SubagentStart` trong `settings.json` của máy này; nếu tài liệu chính thức cho phép chèn `additionalContext` thẳng vào ngữ cảnh subagent thì chỉ dẫn tới được tìm kiếm của subagent mà không phụ thuộc agent cha. Cần đọc tài liệu Claude Code trước khi lập kế hoạch; chưa khẳng định.

Không làm: thêm chữ vào khối luôn nạp hoặc skill, skill mới, cờ hay config mới, chặn lệnh Grep (hook không được chặn).

## Ba thứ không xây (theo đề xuất)

Token Budget Manager, Smart Model Router, lớp cache ngữ cảnh mới: repo-map đã có cache và kiểm tra độ tươi, delegation đã có; prompt caching để provider xử lý.

## Nguyên tắc áp dụng cho mọi member

Không thêm database, daemon, bộ định tuyến AI riêng, config, skill, cờ CLI hay trần token mới khi chưa chứng minh cần; ưu tiên logic TypeScript xác định; mỗi thay đổi ghi benchmark đơn giản vào evidence và báo trung thực khi lợi ích nhỏ.

## Việc có thể mở sau, ngoài epic, mỗi việc cần số đo mới trước

- Hướng dẫn dùng `repo-map` cho agent không có hook `PreToolUse` (đòn bẩy đã ghi ở `docs/AGENT_USAGE_AUDIT.md`, cần duyệt vì khối luôn nạp có trần token).
- Gộp chỉ dẫn `repo-map` lặp ở 7 nơi (mục 5), kèm đo `repoMapShare` trước và sau.
- Nguyên nhân của `truncatedLoads` ở Claude.
- Grammar shell (1,3 MB) nếu có repo dùng nhiều script shell; TypeScript, Python hoặc JavaScript nếu sau này regex tụt dưới ngưỡng. Thêm một ngôn ngữ chỉ là một bản ghi trong bảng dữ liệu và một tệp wasm.
- Đo lại `repeatedReads` của Antigravity và OpenCode (hiện `confidence` thấp: 32,5% và 60%).
