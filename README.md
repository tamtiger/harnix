# Harnix

**Version:** `2.44.5`

Harnix là một coding-agent harness chạy **cục bộ** trong repository của bạn. Nói đơn giản: bạn gõ yêu cầu bằng ngôn ngữ tự nhiên cho agent (Kiro, Antigravity, Codex, Claude Code, OpenCode hoặc Cursor), Harnix sẽ tự động biến yêu cầu đó thành một **task có phạm vi rõ ràng**, chọn đúng phần context cần thiết, dẫn dắt agent triển khai + kiểm chứng theo quy trình chuẩn, rồi lưu lại bằng chứng để lần sau có thể xem lại hoặc tiếp tục.

Repository: [github.com/tamtiger/harnix](https://github.com/tamtiger/harnix.git)

## Mục lục

- [Harnix giải quyết vấn đề gì?](#harnix-giải-quyết-vấn-đề-gì)
- [Yêu cầu hệ thống](#yêu-cầu-hệ-thống)
- [Cài đặt](#cài-đặt)
- [Bắt đầu nhanh](#bắt-đầu-nhanh)
- [Harnix hoạt động như thế nào](#harnix-hoạt-động-như-thế-nào)
- [Từ yêu cầu người dùng đến workflow agent](#từ-yêu-cầu-người-dùng-đến-workflow-agent)
- [Các lệnh CLI thường dùng](#các-lệnh-cli-thường-dùng)
- [Xem lại một task](#xem-lại-một-task)
- [Tích hợp platform](#tích-hợp-platform)
- [Dữ liệu dự án (.harnix/)](#dữ-liệu-dự-án-harnix)
- [Dùng trong CI](#dùng-trong-ci)
- [Đóng góp / phát triển Harnix](#đóng-góp--phát-triển-harnix)
- [Tài liệu đầy đủ](#tài-liệu-đầy-đủ)
- [Nguồn gốc và giấy phép](#nguồn-gốc-và-giấy-phép)

## Harnix giải quyết vấn đề gì?

Khi làm việc với một coding agent, hai vấn đề hay gặp là: agent quên mất mình đang làm gì giữa chừng, và không ai biết agent đã thực sự kiểm chứng thay đổi hay chưa. Harnix gắn một quy trình làm việc (workflow) cố định vào agent để giải quyết việc đó:

- **Một npm package** (`@tamtiger/harnix`) và **một executable** (`harnix`).
- Hỗ trợ đúng 6 nền tảng agent: **Kiro, Antigravity, Codex, Claude Code, OpenCode và Cursor**.
- Dữ liệu task nằm gọn trong `.harnix/` của từng project; tích hợp platform là cấu hình user-global, cài một lần, dùng cho mọi project.
- Chạy hoàn toàn local, mặc định không cần network, không telemetry, không daemon, không hosted service.
- **Không bao giờ tự động commit, branch, merge, push, publish hay tạo pull request** — trước mọi commit, Harnix luôn trình bày thay đổi và commit message đề xuất, rồi chờ bạn duyệt.
- Package hiện **chưa publish lên npm**; dùng trực tiếp từ source theo hướng dẫn cài đặt bên dưới.

## Yêu cầu hệ thống

- Node.js `>=18`
- pnpm `11.4.0` hoặc tương thích
- Một repository dự án có quyền đọc/ghi

## Cài đặt

```powershell
git clone https://github.com/tamtiger/harnix.git
Set-Location harnix
pnpm install --frozen-lockfile
pnpm build
pnpm add -g .          # đăng ký lệnh `harnix` dùng được ở mọi nơi trong PowerShell

Get-Command harnix
harnix --help
```

Lưu ý:

- pnpm 11 không còn `pnpm link --global`; dùng `pnpm add -g .` để đăng ký binary khai báo trong `bin` của `package.json`.
- Nếu `pnpm add -g .` báo không tìm thấy global bin directory, chạy `pnpm setup`, mở lại cửa sổ PowerShell mới (để nhận `PATH` vừa được `pnpm setup` thêm vào), rồi chạy lại `pnpm add -g .`.
- Muốn gỡ bản global: `pnpm remove -g @tamtiger/harnix`.
- Không muốn cài global? Gọi trực tiếp `node C:\path\to\harnix\dist\cli.js` thay cho `harnix` trong mọi ví dụ ở tài liệu này.
- Khi package được publish lên npm, có thể cài bằng `pnpm add -D @tamtiger/harnix` (project-local) hoặc `pnpm add -g @tamtiger/harnix` (global) — hiện tại hai lệnh này sẽ trả `404`.

## Bắt đầu nhanh

Sau khi đã có lệnh `harnix` (bước Cài đặt ở trên), làm theo 4 bước sau trong **repository bạn muốn Harnix quản lý** (khác với repo `harnix` bạn vừa clone):

```powershell
# 1. Vào project cần dùng Harnix và khởi tạo
Set-Location C:\path\to\your-project
harnix init

# 2. Cài tích hợp cho platform agent bạn đang dùng (chỉ cần làm 1 lần, dùng chung cho mọi project)
harnix setup --claude        # hoặc --kiro / --antigravity / --codex / --opencode / --cursor, có thể chọn nhiều cờ cùng lúc

# 3. Mở Kiro / Antigravity / Codex / Claude Code / OpenCode / Cursor ngay tại project này và gửi yêu cầu bình thường,
#    ví dụ: "thêm retry có backoff cho payment webhook và cập nhật test"
#    -> Harnix tự phân loại yêu cầu và dẫn dắt agent qua đúng quy trình, không cần bạn gõ lệnh nào thêm.

# 4. Xem task hiện tại và bước tiếp theo bất cứ lúc nào
harnix status
```

Vài lệnh hữu ích khác khi mới dùng:

```powershell
harnix doctor              # kiểm tra drift, hook, path safety và secret exposure
harnix tasks --limit 20    # xem lịch sử task local
harnix pause               # tạm dừng task đang active để chuyển sang task khác
harnix resume <task-id>    # tiếp tục một task chưa hoàn thành, theo đúng ID
```

Muốn chỉ định sẵn ngôn ngữ/công nghệ thay vì để Harnix tự phát hiện:

```powershell
harnix init --languages typescript --technologies vue
```

## Harnix hoạt động như thế nào

Luồng chính:

```text
harnix init -> harnix setup + trust hook -> yêu cầu tự nhiên với agent
                                      -> triage -> planning -> ready
                                      -> implementing -> verifying -> finishing -> completed
```

Bạn không cần gọi lệnh để tự tạo, chuyển stage hay hoàn tất task — agent làm việc đó thông qua các skill Harnix. Mỗi yêu cầu mới được agent phân loại trước:

| Loại       | Khi nào                                                                                       | Điều gì xảy ra                                          |
| ---------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **Bypass** | Câu hỏi chỉ đọc, review/research độc lập, sửa docs/prose, hoặc sửa một giá trị literal đơn lẻ | Trả lời/thực hiện ngay, không tạo hay đụng vào task nào |
| **Lite**   | Thay đổi nhỏ, phạm vi rõ ràng                                                                 | Tạo một task record gọn, kiểm chứng tối thiểu           |
| **Full**   | Thay đổi cross-layer, nhạy cảm về bảo mật, hoặc còn nhiều điểm chưa rõ                        | Có thêm PRD/plan, research khi cần, kiểm chứng đầy đủ   |

Toàn bộ state machine của workflow:

```text
triage -> planning -> ready -> implementing -> verifying -> finishing -> completed
                         |             |           |
                         +---------- debugging ----+
                                      |
                                   replan -> planning
```

Chi tiết đầy đủ (transition, gate, artifact contract) nằm ở [Workflow chuẩn](docs/HARNIX_WORKFLOW.md) — README này chỉ cần đủ để bạn hiểu luồng tổng quát.

## Từ yêu cầu người dùng đến workflow agent

**Gửi yêu cầu tự nhiên** cho agent (Kiro, Antigravity, Codex, Claude Code, OpenCode, Cursor) ngay trong project đã `harnix init` — không cần gõ lệnh `harnix` nào trước. Agent tự phân loại yêu cầu đó trước khi chạm vào task đang active:

- Một câu hỏi chỉ đọc, một review độc lập, hoặc một **standalone read-only research** không tạo hay đụng vào task nào — agent trả lời/thực hiện ngay rồi dừng lại (Bypass).
- Ngược lại, bất kỳ yêu cầu nào **thay đổi file repository hoặc task artifact phải đi vào lifecycle Lite/Full** — tạo hoặc tiếp tục một task record, đi qua đúng các stage `planning -> ready -> implementing -> verifying -> finishing -> completed`.

**Public CLI quản lý harness và diagnostics; coding agent dùng các skill Harnix để chuyển stage.** Bạn hầu như không bao giờ tự gõ `harnix workflow --save/--transition/--evidence/...` — các skill đó chỉ dành cho agent dùng nội bộ. Bạn dùng CLI để xem trạng thái (`harnix status`, `harnix status --explain`) hoặc bảo trì cấu hình (`harnix doctor`, `harnix update`).

**Seed specs và `.harnix/workflow.md` được Harnix quản lý cho đến khi người dùng sửa** — sau lần chỉnh sửa đầu tiên, `harnix update` sẽ luôn giữ nguyên phần bạn đã đổi. Ngược lại: **Task, research và journal luôn là dữ liệu người dùng** — Harnix không bao giờ tự sửa hay xoá nội dung bên trong `.harnix/tasks/`, research hay journal của bạn.

### Sáu skill Harnix và Thư viện Technique-Skills

Agent chỉ nạp đúng một skill quy trình mỗi lần, theo `nextStage` mà `harnix workflow --preflight` trả về:

| Skill              | Khi nào agent dùng                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `harnix-plan`      | Chưa có task, đang `planning`, replan, ready gate, migrate task cũ lên v3, tạo epic                                                  |
| `harnix-implement` | Task `ready` đã được yêu cầu triển khai, hoặc đang `in_progress/implementing` (dùng `repo-map --tests` chạy test bị ảnh hưởng trước) |
| `harnix-verify`    | `verifying`: kiểm chứng compliance rồi quality/security, sau đó finish hoặc cancel                                                   |
| `harnix-debug`     | Checkpoint `debugging` cho một lỗi tái hiện được trong phạm vi task                                                                  |
| `harnix-review`    | Review code chỉ đọc (Bypass, không đụng task)                                                                                        |
| `harnix-research`  | Research chỉ đọc, hoặc research cho một ẩn số trong planning/replan/debugging                                                        |

Ngoài 6 skill quy trình trên, Harnix đóng gói sẵn **8 technique-skills độc lập** (không qua stage routing, agent tự kích hoạt theo mô tả ngữ cảnh hoặc tìm qua `harnix skill --suggest <query>`):

- `harnix-verification-gap`: Đánh giá khoảng trống kiểm chứng, phát hiện điểm mù false-success (`--reference verification-blindspots`).
- `harnix-bugfix-preserve`: Định hình bất biến ("must remain working") khi sửa bug để chống regression (`--reference invariant-debugging`).
- `harnix-flaky-test`: Chẩn đoán và cô lập test chập chờn, bất định hoặc phụ thuộc thời gian (`--reference concurrency-isolation`).
- `harnix-migration-safety`: Rà soát an toàn di chuyển dữ liệu, schema và breaking changes (`--reference zero-downtime-evolution`).
- `harnix-security-lens`: Ống kính bảo mật rà soát ranh giới dữ liệu không tin cậy, injection, traversal (`--reference injection-traversal-guardrails`).
- `harnix-sequential-thinking`: Phân tích tuần tự kiến trúc phức tạp, so sánh tradeoffs và kiểm chứng đa bước (`--reference multi-step-tree-search`).
- `harnix-arch-review`: Đánh giá kiến trúc hệ thống doanh nghiệp, phân rã WBS và bóc tách Backend Core vs BFF (`--reference domain-briefs`, `domain-briefs-operations`, `wbs-consolidation`).
- `harnix-exercise`: Tự sinh kịch bản từ tiêu chí chấp nhận rồi chạy thật (gọi API, chạy CLI hoặc thư viện, mở browser) và ghi bằng chứng; đọc `.harnix/spec/exercise.md` nếu có, ghi `mode: full|partial|code-only` vào evidence và `ready --dry-run` cảnh báo khi tiêu chí hành vi quan sát được thiếu check `exercise`; công cụ ngoài chỉ là tùy chọn, thiếu thì hạ bậc `full`/`partial`/`code-only` (`--reference detection`, `evidence`, `api`, `cli`, `web`, `safety`).
- Kèm cẩm nang kiến trúc .NET Microservices trong `harnix-implement` (`--reference dotnet-microservices`).
- Reference `harnix-plan --reference delegation`: nền tảng có subagent thì việc đọc/tìm/chạy check dài và bước thu thập của review BẮT BUỘC giao subagent model rẻ nhất; agent chính tổng hợp, kết luận, kiểm chứng và là bên duy nhất ghi state hay commit; nền tảng không có subagent thì tự làm. Trung lập model.

**Extension Point cho dự án:** Bạn có thể tự thêm skill riêng tại `.harnix/spec/skills/<skill-name>/SKILL.md`. Harnix tự động phát hiện qua `harnix skill --all` và đồng bộ vào platform agent.

Phần chi tiết ít dùng (replan, migration, epic, evidence, finish/cancel…) nằm trong các _reference_ nạp theo yêu cầu: `harnix skill <tên> --reference <chủ đề>`; chạy `harnix skill` để xem danh sách. Tên skill cũ (`harnix-brainstorm`, `harnix-check`, `harnix-finish-work`, `harnix-continue`) vẫn resolve về skill mới.

## Các lệnh CLI thường dùng

Mọi output của public command đều là JSON. Dưới đây là các lệnh bạn sẽ dùng thường xuyên nhất; danh sách đầy đủ options và output shape nằm ở [Yêu cầu sản phẩm](docs/HARNIX_PRD.md#12-lifecycle-commands).

| Lệnh                                                                                           | Dùng để làm gì                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `harnix init [--languages <csv>] [--technologies <csv>] [--dry-run]`                           | Khởi tạo `.harnix/` trong project, tự phát hiện ngôn ngữ/công nghệ                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `harnix setup --kiro\|--antigravity\|--codex\|--claude\|--opencode\|--cursor [--dry-run]`      | Cài tích hợp user-global cho platform agent (chạy 1 lần, dùng cho mọi project)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `harnix status [--summary]`                                                                    | Xem task đang active, tiến độ và bước tiếp theo (dùng `--summary` để lấy micro-summary siêu gọn)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `harnix status --criteria`                                                                     | Xem nhanh danh sách tiêu chí nghiệm thu (id, trạng thái pending/met/waived, nội dung và check phủ) tiết kiệm token                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `harnix status --task <id>`                                                                    | Xem task khác (mọi trạng thái, chỉ đọc) với `--summary`, `--criteria`, `--checks` hoặc `--explain` mà không đổi con trỏ active                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `harnix status --checks`                                                                       | Xem nhanh các check của task (id, scope, required, criterionIds, command, độ tươi và `durationMs` của lần pass gần nhất) mà không phải đọc `task.json`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `harnix tasks [--limit <n>] [--status <status>] [--archived] [--stale [--days <n>]] [--brief]` | Liệt kê lịch sử task local (mặc định chỉ task sống; `--archived` xem kho `_archive`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `harnix pause [--dry-run]`                                                                     | Tạm dừng task đang active, gỡ `.active` an toàn để chuyển hoặc tạo task mới                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `harnix resume [<task-id>] [--epic <id>] [--force] [--next] [--dry-run] [--brief]`             | Tiếp tục task theo ID, hoặc kích hoạt task kế tiếp (`--next`), tự chuyển đổi an toàn (`--force`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `harnix context-report --platform <id>`                                                        | Xem context nào thực sự được đưa vào agent                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `harnix status --explain [--limit <n>]`                                                        | Xem check nào đã stale (input đổi/thiếu) và readiness/completion blocker của task hiện tại                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `harnix status --workspace [path]`                                                             | Bảng Git chỉ đọc của các sub-repo (nhánh, số thay đổi, upstream, ahead/behind theo lần fetch gần nhất); không fetch, pull hay đổi file                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `harnix verify-plan [--recursive] [--impact [path]] [--path <dir>] [--changed] [--brief]`      | Khám phá kiểm thử/build của project, quét đệ quy sub-packages (`--recursive` - tự động gộp và loại bỏ test project con bị trùng lặp trong solution .NET), hỗ trợ `.harnixignore` loại trừ thư mục rác/công cụ tạm, tìm test bị ảnh hưởng (`--impact`), hoặc thu hẹp danh sách package (`--path`, `--changed`, `--brief`); báo `runbook` khi repo có `.harnix/spec/exercise.md` (cách chạy thật của repo)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `harnix epic [<epic-id>] [--limit <n>] [--archived]`                                           | Xem danh sách epic (`--archived` cho kho lưu trữ) (theo ID giảm dần nên mới nhất trước, `total` là số epic đọc được) hoặc chi tiết tiến độ member tasks và next task của một epic                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `harnix archive [--days <n>] [--apply] [--restore <id>]`                                       | Chuyển task và epic đã `completed`/`cancelled` quá `--days` ngày (mặc định 30) vào kho `_archive` chỉ đọc; mặc định chỉ liệt kê, `--apply` mới chuyển, `--restore <id>` đưa một task hoặc epic cùng thành viên về. Không tự chạy; task chưa kết thúc, task active và thành viên epic chưa xong không bao giờ bị chuyển                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `harnix repo-map --query\|--impact\|--tests\|--outline\|--refs\|--events\|--refresh`           | Bản đồ repo, chỉ là gợi ý điều hướng: `--query` (file liên quan, khớp tên chính xác trước), `--impact` (cả qua `<ProjectReference>` của `.csproj`), `--tests` (test bị ảnh hưởng, hoặc test của file đứng đầu), `--outline [--symbol <tên> --body]` (khung và thân symbol), `--refs` (tham chiếu), `--events [--workspace <path...>]` (ma trận event microservices), `--refresh` (dựng lại bản đồ). `--workspace` dùng được với `--query`, `--refresh`, `--events`; `--format compact` rút gọn output. Các lệnh đọc cache (không kèm `--workspace`) kiểm tra độ mới trước khi trả lời: cache lệch với mã nguồn hoặc do extractor cũ được dựng lại đúng một lần và kết quả có `freshness: "refreshed"` (nếu dựng lại lỗi: `freshness: "stale"` kèm `hint`, mã thoát 0); cache còn mới thì output không đổi; `--cached` bỏ qua bước này; cache thiếu vẫn trả `missing` kèm `hint`; symbol của `--outline`, `--refs` và `--query` được đọc bằng cây cú pháp `web-tree-sitter` cho C# và Rust (grammar đi kèm gói, nạp khi lệnh chạy, không bao giờ trong hook) và bằng regex cho mọi ngôn ngữ khác hoặc khi thiếu grammar. |
| `harnix doctor [--fix] [--global] [--allow-warnings]`                                          | Kiểm tra drift, hook, path safety, secret exposure; tự sửa issue an toàn; `--allow-warnings` thoát 0 khi chỉ còn cảnh báo (lỗi và state invalid vẫn thoát khác 0)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `harnix update [--global] [--restore]`                                                         | Phát hiện lại stack và thêm vào `config.yaml` các package còn thiếu cùng language, technology của chúng (chỉ thêm, không xóa; `--dry-run` xem trước, kết quả `configRefreshed`), rồi đồng bộ lại managed files theo config hiện tại                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `harnix uninstall --purge` / `--global --kiro --yes`                                           | Gỡ dữ liệu project hoặc một tích hợp global                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `harnix mem "<query>" [--learning]`                                                            | Tìm journal memory theo thuật toán xếp hạng BM25 (`--learning` chỉ lọc learning)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `harnix learning [--status <s>] [--limit <n>]`                                                 | Liệt kê learning (trạng thái hiệu lực) kèm kích thước `.harnix/spec/learned.md`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `harnix learning --prune [--apply]`                                                            | Liệt kê (và với `--apply` loại) draft quá ngắn, chỉ là nhãn/đường dẫn dưới 4 từ, chuỗi test hoặc quyết định cục bộ chỉ nêu file                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `harnix learning --reject <ids>` / `--retire <ids>`                                            | Loại một hoặc nhiều learning (id cách nhau bằng dấu phẩy), hoặc gỡ quy tắc đã promote khỏi `learned.md` (ghi journal mới, không sửa dòng cũ)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `harnix learning --promote <id> [--apply]`                                                     | Xem bản đề xuất; chỉ khi có `--apply` mới ghi quy tắc vào `.harnix/spec/learned.md` (tối đa 40 khối)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `harnix upgrade [--apply]`                                                                     | Hiển thị lệnh npm nâng cấp Harnix; `--apply` mới chạy lệnh đó                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `harnix skill [name] [--raw] [--reference <topic>] [--suggest <query>]`                        | Xem catalog skill, in Markdown trực tiếp (`--raw`, kết thúc bằng dòng `-- end of skill --`), tra cứu reference chuyên sâu theo yêu cầu hoặc tìm kiếm gợi ý skill theo mô tả ngữ nghĩa/triệu chứng (`--suggest <query>`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

Một vài quy ước chung đáng nhớ:

- Nếu public command lỗi trước khi có kết quả riêng, bạn sẽ nhận `PublicCliErrorV1` trên stdout với `exitCode` là `1` (warning) hoặc `2` (lỗi sử dụng/schema).
- `harnix doctor` có finding mức `info` `config-packages-drift` khi `.harnix/config.yaml` thiếu thư mục package mà phát hiện hiện tại thấy (chỉ nhắc, không đổi mã thoát và không ghi config).
- Từ 2.40.0-dev.4 hook `context` không chèn lại khối chỉ vì task đổi trạng thái (dòng `Status` không nằm trong phần so sánh), ghi chú học giống nhau từ 60% số từ chỉ giữ một, và `context.learningMax` tùy chọn trong `.harnix/config.yaml` (số nguyên 0 đến 5, mặc định 5; `0` tắt ghi chú học chưa duyệt trong hook) giới hạn số ghi chú.
- `harnix doctor` có finding mức `warning` `skill-suspicious-content` (từ 2.39.0) khi skill, reference hoặc guide của dự án (`.harnix/spec/skills`, `.harnix/spec/guides`; không quét skill đóng gói của Harnix) chứa chỉ dẫn ghi đè hoặc giấu hành động khỏi người dùng, tải về rồi chuyển thẳng vào shell, lệnh đọc kho credential, đẩy toàn bộ biến môi trường ra mạng, hoặc ký tự vô hình; chỉ đọc, không mạng, không fix, thông điệp nêu tên rule chứ không in lại nội dung, và vì là `warning` nên `doctor` thoát 1. Câu cảnh báo về chính các mối đe dọa đó (có `never`, `do not`, `không`, ... đứng trước) không bị cờ, nên đây là gợi ý để xem lại chứ không phải bằng chứng một file an toàn; khi lần quét bị cắt ở giới hạn file hoặc finding, một finding `info` cùng mã nói rõ.
- `harnix doctor --fix` chỉ sửa issue được xác định là an toàn (kể cả tạo `prd.md`/`plan.md` còn thiếu của task Full chưa kết thúc từ mẫu chuẩn, không ghi đè file có sẵn); nó không tự trust hook hay bật permission thay bạn.
- `harnix update` (và `doctor --fix`) chuyển task và epic còn ở bố cục phẳng (`.harnix/tasks/<id>/`, `.harnix/epics/<id>/`) sang bucket tháng `<YYYY-MM>/<id>/` bằng một rename mỗi thư mục, dưới khóa workflow, không ghi đè đích và không sửa nội dung; kết quả có trường `layout` (`tasks`, `epics`, `skipped`), `update --dry-run` chỉ liệt kê, chạy lần hai không đổi gì và `doctor` báo `task-layout-legacy` khi còn mục phẳng. `doctor` cũng cảnh báo sớm task chưa kết thúc sẽ vướng về sau: `task-check-cwd-missing`, `task-plan-criterion-missing` và `task-near-duplicate`. Không chạy khi một worktree hay subagent khác đang ghi task.
- `harnix workflow` (với các cờ `--preflight|--inspect|--save|...`) là transport nội bộ dành cho skill của agent, **không phải** lệnh bạn cần gõ tay.

## Xem lại một task

Mở trực tiếp `review.md` trong thư mục của task (`.harnix/tasks/<YYYY-MM>/<id>/review.md`; task cũ ở `.harnix/tasks/<id>/review.md`) — không cần chạy command nào. File này tự động cập nhật mỗi khi task được lưu, luôn phản ánh trạng thái mới nhất: title, status, goal, acceptance criteria, quyết định, rủi ro còn lại, blocker (nếu có) và evidence. Khi task ở `in_progress` hoặc `verifying` và repo dùng Git, trang có thêm mục `## Code impact` (file thay đổi so với `HEAD`, trạng thái và `+/-`, tối đa 50 file); mục này đọc Git ở chế độ chỉ đọc, được giữ nguyên khi task `completed`. Đây là trang chỉ để đọc — đừng chỉnh sửa tay.

## Tích hợp platform

| Platform    | Identity / flag                                     | Nơi Harnix tạo file (user-global)                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kiro        | `kiro` / `--kiro`                                   | `~/.kiro/skills/harnix-*`, `~/.kiro/steering/harnix.md`, `~/.kiro/hooks/harnix-context.json`                                                                                                                                                                                                                                                                                                                                    |
| Antigravity | `antigravity` / `--antigravity` (executable: `agy`) | `~/.gemini/config/plugins/harnix` (Desktop) và `~/.gemini/antigravity-cli/plugins/harnix` (CLI)                                                                                                                                                                                                                                                                                                                                 |
| Codex       | `codex` / `--codex`                                 | `$HOME/.agents/skills/harnix-*`, `$CODEX_HOME/AGENTS.md`, `$CODEX_HOME/config.toml`                                                                                                                                                                                                                                                                                                                                             |
| Claude Code | `claude` / `--claude`                               | `~/.claude/skills/harnix-*`, marker block trong `~/.claude/CLAUDE.md`, group `harnix-context` trong `hooks.UserPromptSubmit` và group `harnix-repo-map-hint` (matcher `Grep\|Bash\|PowerShell\|Task\|Agent`: nhắc dùng `repo-map` khi tìm một định danh, dán preamble uỷ thác khi gọi subagent, không chặn) trong `hooks.PreToolUse` của `~/.claude/settings.json` (từ 2.43.0 trên Windows hook ghi thêm `shell: "powershell"`) |
| OpenCode    | `opencode` / `--opencode`                           | `~/.config/opencode/skills/harnix-*`, marker block trong `~/.config/opencode/AGENTS.md` (chế độ không hook)                                                                                                                                                                                                                                                                                                                     |
| Cursor      | `cursor` / `--cursor`                               | `~/.cursor/skills/harnix-*` (chế độ không hook)                                                                                                                                                                                                                                                                                                                                                                                 |

`harnix setup` chạy được ở bất kỳ thư mục nào, chỉ cần chọn platform flag, không cần đứng trong project. Với Codex, sau khi setup bạn cần mở `/hooks` và tự trust hook. Harnix không bao giờ ghi vào `~/.claude.json`, credentials, MCP server, hay các file không thuộc phạm vi quản lý của nó. Chi tiết đầy đủ về hook protocol nằm ở [Workflow chuẩn](docs/HARNIX_WORKFLOW.md) và [Yêu cầu sản phẩm](docs/HARNIX_PRD.md#9-user-global-setup-and-platform-requirements).

**Nâng cấp từ bản dùng 7 skill cũ:** chạy `harnix update --global` (và `harnix update` trong từng project) để cài 6 skill mới, gỡ 4 skill cũ do Harnix quản lý và làm mới khối chỉ dẫn always-loaded. Nội dung bạn đã sửa tay vẫn được giữ nguyên; `AGENTS.md` project đã tồn tại không bị ghi đè nên cần đối chiếu tay nếu bạn đã chỉnh.

## Dữ liệu dự án (.harnix/)

```text
.harnix/
  config.yaml
  workflow.md
  .template-hashes.json
  .gitignore            # do Harnix quản lý: cache/, tmp/, tasks/.active (không đụng .gitignore gốc)
  .gitattributes        # do Harnix quản lý: * text eol=lf
  epics/                # lưu trữ epic (*.json và derived *.md)
  spec/                 # guide/rule đã được quản lý
  tasks/                # tạo lazy khi persist task đầu tiên
  workspace/<developer>/journal/ # tạo lazy khi ghi journal đầu tiên
```

Seed specs và `workflow.md` được Harnix quản lý cho đến khi bạn tự sửa chúng — sau đó `update` sẽ luôn preserve nội dung bạn đã đổi. Task, research và journal luôn là dữ liệu của bạn, Harnix không tự sửa hay xoá. Chi tiết về format/schema nằm ở [Yêu cầu sản phẩm](docs/HARNIX_PRD.md#10-config-context-journal-and-learning).

**Git (từ 2.40.0-dev.5):** `harnix init` và `harnix update` ghi `.harnix/.gitignore` (bỏ qua `/cache/`, `/tmp/` neo ở gốc `.harnix` để thư mục `cache` hay `tmp` của skill dự án không bị ẩn nhầm, và con trỏ `tasks/.active`) và `.harnix/.gitattributes` (`* text eol=lf`) để cache và con trỏ cá nhân không lẫn vào commit và không có cảnh báo LF/CRLF. Hai file này nằm trong `.harnix/`, không đụng `.gitignore` hay `.gitattributes` gốc của repo, và bị `update` bỏ qua một khi bạn đã sửa chúng. Journal (`workspace/`) vẫn được theo dõi mặc định để giữ lịch sử khi đổi máy; muốn bỏ nó khỏi git thì thêm dòng `workspace/` vào `.harnix/.gitignore`. Nếu git đã theo dõi cache hoặc con trỏ từ trước, `harnix doctor` in đúng lệnh cần chạy (`git rm -r --cached .harnix/cache`, `git rm --cached .harnix/tasks/.active`) và nhắc giữ dòng tương ứng trong `.harnix/.gitignore` (file đó chỉ được Harnix ghi khi bạn chưa sửa nó); Harnix không tự chạy git.

`workflow.md` là một cheat sheet gọn (trần token nằm trong `src/templates/harnix/token-budgets.json`); phần chi tiết nạp theo yêu cầu bằng `harnix skill harnix-verify --reference <workflow-routing|task-state|gates|agent-transport|cookbook-notes|cookbook-commands>`.

## Dùng trong CI

CI nên chạy non-interactive và kiểm tra state trước khi merge:

```powershell
harnix init --user ci
harnix doctor
```

Không truyền credential vào command line hay output. Harnix không tự gọi network trong runtime bình thường; chỉ `upgrade --apply` và các bước dependency/package manager explicit mới cần network.

## Khắc phục sự cố

- **Mã thoát khác với `error.exitCode` trong JSON (PowerShell 7).** Lỗi công khai luôn in JSON ra stdout và thoát đúng mã trong `error.exitCode`, kèm message thô ở stderr. Quan sát từ người dùng: khi gọi qua wrapper `harnix.ps1` của pnpm trong PowerShell 7 (một lệnh `pwsh -Command`, CI hay subprocess của agent), stderr có thể bị coi là `NativeCommandError` và host báo mã thoát 1 thay vì 2. Hãy đọc `error.exitCode` trong JSON stdout, hoặc chuyển hướng stderr (`harnix repo-map 2>$null`). Harnix giữ nguyên kênh stderr vì agent dựa vào nó.
- **`doctor` thoát 1 khi chỉ có cảnh báo.** Đây là hợp đồng mặc định; dùng `harnix doctor --allow-warnings` để pipeline chỉ thất bại khi có lỗi hoặc state không hợp lệ.

## Đóng góp / phát triển Harnix

Toolchain: Node.js `>=18`, pnpm, TypeScript, tsup, ESLint, Commander.js, Inquirer, Vitest.

Không sửa tay version trong `package.json` hay `metadata.version` của skill. Dùng script đồng bộ:

```powershell
# Bump version mới kèm tóm tắt và phân loại (kind: added | changed | fixed, mặc định changed):
pnpm version:sync 2.0.0 --summary "Mô tả thay đổi release" --kind fixed

# Hoặc đồng bộ lại metadata khi có drift cùng version:
pnpm version:sync 2.0.0

pnpm build
node dist\cli.js update
```

Quality gate đầy đủ trước khi coi một thay đổi là hoàn tất:

```text
pnpm install --frozen-lockfile
pnpm build
pnpm lint
pnpm typecheck
pnpm test
pnpm pack:check
pnpm smoke:tarball
pnpm measure:init
pnpm measure:footprint
pnpm scan:release
git diff --check
```

`pnpm lint` chạy `pnpm format:check` (Prettier) trước rồi ESLint; chạy `pnpm format` để tự định dạng lại `src`, `test` và `scripts` trước khi hoàn tất.

`pnpm release:check` chạy đúng chuỗi gate phát hành ở trên theo thứ tự, in từng lệnh kèm exit code và thời gian và dừng ở lệnh đầu tiên lỗi.

`pnpm measure:footprint` chỉ đo và in số file, số byte `harnix setup` ghi ra cùng mức giảm so với baseline Trellis (số tham khảo lịch sử); không còn ngân sách byte (quyết định của người dùng ngày 2026-10-30: kích thước setup không phải chi phí cần tối ưu, token của skill và reference mới là; `instruction-budget` giữ ngân sách token).

`pnpm test` chạy toàn bộ test kèm coverage (`vitest run --coverage`) với sàn ghi trong `vitest.config.ts`; bố cục test và builder dùng chung được mô tả trong `test/README.md`. Import trong `src` và `test` dùng alias `src/...` và `test/...` thay cho đường dẫn cha `../`.

`pnpm test` đã chạy đủ sáu suite (`test:unit`, `test:integration`, `test:migration`, `test:platform`, `test:workflow`, `test:safety`) kèm coverage, và `test:acceptance` là alias của nó; gate không cần chạy thêm từng suite con. Mọi filesystem test dùng repository tạm và fake user home injected, không đụng vào profile/config thật.

## Tài liệu đầy đủ

- [Yêu cầu sản phẩm](docs/HARNIX_PRD.md) — scope, CLI contract, requirement chi tiết
- [Workflow chuẩn](docs/HARNIX_WORKFLOW.md) — state machine, gate, artifact contract
- [Kế hoạch triển khai](docs/IMPLEMENTATION_PLAN.md)
- [Kế hoạch review/refactor](docs/REVIEW_REFACTOR_PLAN.md)
- [Kế hoạch setup global](docs/GLOBAL_SETUP_REFACTOR_PLAN.md) — Phase 6, đường dẫn và ownership user-global
- [Quyết định overhaul](docs/OVERHAUL_DECISIONS.md)
- [Bảng quy tắc và nơi sở hữu](docs/RULE_OWNERSHIP.md) — mỗi quy tắc nằm ở đâu, nơi nào được lặp một dòng
- [Audit cách agent dùng Harnix](docs/AGENT_USAGE_AUDIT.md) — script chạy tay, chỉ đọc transcript cục bộ (gồm OpenCode qua SQLite chỉ-đọc), đo agent dùng tính năng nào và cải tiến từ số liệu
- [Quyết định nghiên cứu harness](docs/HARNESS_RESEARCH.md)
- [Ánh xạ upstream](docs/UPSTREAM_MAPPING.md)
- [Baseline upstream cố định](docs/UPSTREAM_BASELINE.md)
- [Hướng dẫn coding agent](AGENTS.md)
- [Changelog](CHANGELOG.md)

## Nguồn gốc và giấy phép

Harnix là implementation phái sinh có chọn lọc, xây dựng dựa trên nghiên cứu từ mindfold-ai/Trellis, ECC và Superpowers. Chi tiết provenance từng capability (source, license, evidence, code/test/docs mapping) nằm ở [UPSTREAM_BASELINE.md](docs/UPSTREAM_BASELINE.md), [UPSTREAM_MAPPING.md](docs/UPSTREAM_MAPPING.md) và [HARNESS_FEATURE_PROVENANCE.json](docs/HARNESS_FEATURE_PROVENANCE.json).

Package dùng giấy phép **AGPL-3.0-or-later** và giữ attribution MIT cho nội dung chuyển thể từ ECC và Superpowers. Xem [LICENSE](LICENSE) và [NOTICE](NOTICE).
