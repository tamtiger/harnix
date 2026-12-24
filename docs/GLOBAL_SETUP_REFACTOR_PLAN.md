# Kế hoạch refactor Harnix setup sang user-global

## 1. Trạng thái và quyết định sản phẩm

Tài liệu này là kế hoạch triển khai và decision record cho Phase 6, lập ngày **2026-08-11** từ yêu cầu mới và tài liệu chính thức hiện hành của Kiro, Antigravity và Codex. G0–G9 cùng toàn bộ automated isolated-home acceptance đã hoàn tất. Manual evidence ngày 2026-08-13 được giữ theo timestamp lịch sử. Revalidation disposable ngày 2026-08-18 chứng minh `agy` implicit routing/no-op sau migration sang `rules/AGENTS.md`, nhưng print mode vẫn load 0 plugin hook; Kiro/Codex fake profiles thiếu login và Codex pending trust. Current surface status vì vậy được giữ conservative thay vì suy từ file presence hoặc historical run.

Quyết định đích:

- `harnix init` tiếp tục khởi tạo state của từng project trong `.harnix/`.
- `harnix setup --kiro --antigravity --codex --claude --opencode --cursor` cài integration ở **user scope**, chạy được từ bất kỳ thư mục nào và không yêu cầu project hiện tại có `.harnix/config.yaml`.
- Skill, instruction/rule và hook global chỉ kích hoạt workflow sau khi guard resolve project initialized gần nhất từ cwd hoặc workspace roots, kể cả ancestor của cwd; không chỉ kiểm tra thư mục workspace hiện tại. Nếu không tìm thấy `.harnix/config.yaml` của project đó, chúng phải no-op nhanh, không chặn prompt và không tạo state.
- Runtime vẫn nằm trong package npm đã cài. Setup chỉ materialize customization files; không copy runtime script, credential, MCP config hoặc permission policy.
- Mọi file global được quản lý bằng ownership manifest riêng theo platform root. Không dùng manifest của một project để sở hữu file dùng chung và không tạo `~/.harnix`.

“Global” trong tài liệu này nghĩa là mọi workspace/conversation của đúng Kiro, Antigravity hoặc Codex trên cùng user profile. Nó không làm Microsoft VS Code thông thường tự đọc `.kiro` hay `.gemini`.

## 2. Kết quả research chính thức

### 2.1 Ma trận path và cơ chế load

| Platform surface | Skills | Instruction/rule | Hooks | Ghi chú |
|---|---|---|---|---|
| Kiro IDE/CLI | `~/.kiro/skills/harnix-*/SKILL.md` | `~/.kiro/steering/harnix.md` | `~/.kiro/hooks/harnix-context.json` | User và workspace scopes được merge; workspace skill cùng tên ưu tiên. Hook dùng JSON v1 và trigger `UserPromptSubmit`. |
| Antigravity Desktop/IDE | `~/.gemini/config/plugins/harnix/skills/harnix-*/SKILL.md` | `~/.gemini/config/plugins/harnix/rules/AGENTS.md` | `~/.gemini/config/plugins/harnix/hooks.json` | Plugin global được auto-discover cho mọi workspace; `plugin.json` là bắt buộc; standalone AGENTS rule always-on không có frontmatter. |
| Antigravity CLI (`agy`) | `~/.gemini/antigravity-cli/plugins/harnix/skills/harnix-*/SKILL.md` | `~/.gemini/antigravity-cli/plugins/harnix/rules/AGENTS.md` | `~/.gemini/antigravity-cli/plugins/harnix/hooks.json` | CLI dùng vùng staging riêng; không giả định plugin Desktop tự được CLI load; standalone AGENTS rule always-on không có frontmatter. |
| Codex CLI/IDE | `$HOME/.agents/skills/harnix-*/SKILL.md` | `$CODEX_HOME/AGENTS.md`, mặc định `~/.codex/AGENTS.md` | `$CODEX_HOME/config.toml`, mặc định `~/.codex/config.toml` | Skill user-global **không nằm trong `.codex/skills`**. Hook nằm inline cùng config source để tránh Codex mixed-source warning; legacy Harnix JSON được migrate conservatively. |
| OpenCode (thêm sau Phase 6, epic D3) | `~/.config/opencode/skills/harnix-*/SKILL.md` | marked block trong `~/.config/opencode/AGENTS.md` | — (hookless) | AGENTS.md global thắng fallback `~/.claude/CLAUDE.md`; Harnix chỉ sở hữu marked block, giữ nội dung ngoài block. Root theo `$XDG_CONFIG_HOME/opencode` khi biến này là đường dẫn tuyệt đối (OpenCode đọc `XDG_CONFIG_HOME` dù tài liệu chính thức chưa nêu; biến rỗng hoặc tương đối bị bỏ qua theo XDG spec), ngược lại `~/.config/opencode`; `OPENCODE_CONFIG`=file và `OPENCODE_CONFIG_DIR`=thư mục custom bổ sung không dời root. Không có shell hook user-global. |
| Cursor (thêm sau Phase 6, epic D3) | `~/.cursor/skills/harnix-*/SKILL.md` | — (User Rules chỉ qua UI; project rules `.cursor/rules/*.md`) | — (hookless) | Không có file instruction global. `~/.cursor/hooks.json` schema version 1 có `sessionStart` (output `additional_context`) nhưng fire-and-forget và injection chưa xác minh (2 báo cáo chính thức) nên chạy hookless; không dùng `beforeSubmitPrompt`. Không có env relocate root `~/.cursor`. |

Nguồn xác minh:

- Codex: [skill locations](https://learn.chatgpt.com/docs/build-skills), [hooks](https://learn.chatgpt.com/docs/hooks), [global AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md).
- Kiro: [configuration scopes](https://kiro.dev/docs/configuration/), [skills](https://kiro.dev/docs/skills/), [steering](https://kiro.dev/docs/steering/), [hooks](https://kiro.dev/docs/hooks/), [hook actions](https://kiro.dev/docs/hooks/actions/).
- Antigravity: [skills](https://antigravity.google/docs/skills), [IDE plugins](https://antigravity.google/docs/ide/plugins), [hooks](https://antigravity.google/docs/hooks), [CLI plugins](https://antigravity.google/docs/cli/features), [CLI migration](https://antigravity.google/docs/gcli-migration).
- OpenCode (truy cập 2026-10-01): [rules/global AGENTS.md](https://opencode.ai/docs/rules), [config directory](https://opencode.ai/docs/config).
- Cursor (truy cập 2026-10-01): [hooks (hooks.json schema version 1, sessionStart)](https://cursor.com/docs/hooks).

Version snapshot tại thời điểm research:

- Kiro global IDE hook có từ IDE `1.0.182`. CLI global hook xuất hiện trong V3 early-access của `2.13.0`, còn current standalone JSON format là CLI 3.0 contract. Đây là baseline cho manual hoặc external authoritative capability evidence; regular CLI không chạy unverified version probe và không suy capability chỉ từ file tồn tại. Xem [Kiro IDE 1.0.182](https://kiro.dev/changelog/ide/1-0-182/) và [Kiro CLI 2.13.0](https://kiro.dev/changelog/cli/2-13/).
- Antigravity docs hiện hiển thị Desktop/2.0 `2.6.0`, IDE `2.1.1`, CLI `1.1.11`.
- Codex dùng current official schema tại ngày research; schema fixture phải được revalidate trước release. Version/activation status chỉ được report khi có external authoritative evidence, không phải automatic probe của regular CLI.

### 2.2 Các contract cũ phải bị supersede

- Kiro `.kiro/hooks/harnix-context.kiro.hook` với `promptSubmit -> runCommand` là project-local schema cũ; target mới là user-global JSON v1 `UserPromptSubmit`.
- Antigravity `.gemini/skills` và root `GEMINI.md` là project surface cũ. Target mới là hai namespaced plugin global riêng cho Desktop và CLI.
- Codex project `.agents/skills`, `.codex/hooks.json` và custom `[harnix]` trong `.codex/config.toml` không còn là output của `setup`. Global skill đi vào `$HOME/.agents/skills`, còn hook dùng nested current schema trong managed `$CODEX_HOME/config.toml` block.
- `config.platforms` trong `.harnix/config.yaml` không còn là nguồn ownership/install state. Giữ field này để đọc config v1 backward-compatible, nhưng deprecate và ignore cho global setup.

## 3. Khoảng cách của code hiện tại

Đây là thay đổi kiến trúc, không thể chỉ thay `root` bằng `os.homedir()`:

1. `src/cli.ts` và `src/commands/setup.ts` luôn resolve project root và đọc `.harnix/config.yaml`.
2. `update`, `doctor` và `uninstall` dùng `.harnix/.template-hashes.json` để sở hữu cả project data lẫn platform files.
3. Các configurator render path project-local và một số hook schema đã lỗi thời.
4. Hai project khác nhau có thể cùng ghi/xóa một file global nếu tiếp tục dùng project manifest.
5. Test hiện chỉ có temporary repository; đổi path trực tiếp có nguy cơ chạm `%USERPROFILE%` thật.
6. Atomic replacement chưa có contract bảo toàn permission mode của shared global config.
7. `harnix context` xử lý một `cwd`; Antigravity cung cấp `workspacePaths[]` và có thể là multi-folder Project.

## 4. Kiến trúc đích

```text
CLI commands
├── ProjectLifecycle
│   ├── init/update/mem/project doctor
│   └── root: <repo>/.harnix
└── UserIntegrationLifecycle
    ├── setup/global update/global doctor/global uninstall
    ├── HomeResolver + PlatformRootResolver
    ├── GlobalOwnershipStore + FileLock
    └── Kiro / Antigravity / Codex adapters

platform adapters -> templates/skills/rules
lifecycle commands -> managed-file + atomic-write primitives
core workflow -X-> platform paths, Commander, Inquirer
```

Các boundary mới:

- `HomeResolver` dùng `os.homedir()` ở production và bắt buộc inject fake home trong test.
- `CodexRootResolver` tôn trọng `CODEX_HOME` cho `.codex` surfaces; `$HOME/.agents/skills` vẫn là root riêng theo official contract.
- Kiro mặc định dùng `<home>/.kiro`. `KIRO_HOME` chỉ được dùng nếu capability/version detection chứng minh IDE và CLI hiện tại cùng đọc nó; nếu không doctor cảnh báo thay vì ghi hai nơi mơ hồ.
- Antigravity dùng `<home>/.gemini`, sau đó tách Desktop plugin và CLI plugin roots.
- `resolveSafeUserPath` chỉ nhận root đã xác minh và relative POSIX path, từ chối filesystem root, traversal, symlink/junction escape và path nằm ngoài root. Ngoại lệ (2.32.4): root người dùng tự relocate bằng `CLAUDE_CONFIG_DIR`, `CODEX_HOME` hoặc `XDG_CONFIG_HOME` được chứa junction/symlink con có đích thật nằm trong home đã xác minh (`UserPathRoot.linkBoundary`); `uninstall --global` không bao giờ xóa link đó và `doctor` cảnh báo `global-managed-linked-outside-root` vì root khác có thể cùng sở hữu file (2.33.0-dev.1).
- Không persist hoặc in absolute home path. JSON/human output dùng logical path như `~/.kiro/...`, `$CODEX_HOME/...`.
- Project discovery của hook đi ngược từ cwd để tìm **nearest** `.harnix/config.yaml`, kể cả non-Git workspace. Git root chỉ là một boundary signal; symlink-equivalent roots phải realpath-dedupe trước khi chọn.

## 5. Global ownership contract

Không tạo một `~/.harnix` global. Mỗi target root có sidecar Harnix riêng, ví dụ:

```text
~/.kiro/harnix/managed.json
~/.gemini/config/plugins/harnix/.managed.json
~/.gemini/antigravity-cli/plugins/harnix/.managed.json
~/.codex/harnix/managed.json
~/.agents/harnix/managed.json
```

Vị trí sidecar phải có fixture chứng minh platform bỏ qua trước khi khóa snapshot. Mỗi manifest chỉ chứa path tương đối với chính root của nó:

```ts
interface GlobalManagedManifestV1 {
  generator: "harnix";
  schemaVersion: 1;
  platform: "kiro" | "antigravity-desktop" | "antigravity-cli" | "codex";
  entries: Array<{
    path: string;
    sourceId: string;
    kind: "file" | "managed-block" | "json-member";
    selector?:
      | { type: "markers"; begin: string; end: string }
      | { type: "json-array-member"; pointer: string; memberId: string };
    generatedHash: string;
    generatorVersion: string;
  }>;
}
```

Ownership rules:

- Create khi target chưa tồn tại.
- Target mang tên Harnix nhưng đã tồn tại trước manifest là `untracked-collision`: preserve, không overwrite và không tự baseline thành Harnix-owned.
- Update chỉ khi content hiện tại trùng `generatedHash` cũ.
- `selector` bắt buộc cho fragment kinds và bị cấm với whole-file kind; manifest validation từ chối selector overlap hoặc JSON pointer không canonical.
- Với `file`, `generatedHash` là hash toàn file. Với `managed-block` hoặc `json-member`, hash chỉ bao phủ canonical Harnix-owned fragment được `selector` định danh, không bao phủ unrelated user content. Một path có thể có nhiều entries chỉ khi selector không overlap và có unique `sourceId`/`memberId`.
- Shared JSON array member được nhận diện bằng stable `memberId` cộng exact structural signature, không bằng array index. User sửa unrelated event/handler không ngăn update fragment Harnix; sửa fragment Harnix chuyển state sang `modified` và được preserve.
- Preserve và warning khi user đã sửa, marker không cân bằng hoặc shared JSON không hợp lệ.
- File có sẵn không phải UTF-8 (UTF-16, latin1, hoặc chứa byte NUL) không bao giờ được coi là chưa tồn tại: preserve nguyên byte với warning `unreadable-encoding`, giữ entry ownership cũ, không tự chuyển mã; rollback cũng không ghi đè file như vậy.
- Uninstall chỉ xóa unchanged Harnix entries/subtrees; không xóa platform root hay unrelated keys.
- Manifest corrupt/future version làm lệnh fail trước write.
- Manifest được ghi cuối transaction. Multi-platform setup preflight toàn bộ, acquire lock theo thứ tự ổn định, snapshot affected state và rollback các write đã áp dụng nếu một bước thất bại. Rollback chỉ restore snapshot khi disk hash vẫn bằng exact output Harnix vừa ghi; nếu editor/tool khác đã sửa đồng thời, preserve content mới và report `partial-rollback`.
- Atomic replacement phải giữ permission mode hiện tại của file, đặc biệt với global config có thể chứa dữ liệu nhạy cảm.
- Canonical lock path là directory chứa đúng một unique UUID owner-token file; token record có schema gồm generator/version, owner PID, process start time, acquired time và operation ID. Candidate dùng exclusive `mkdir`, chỉ thành owner sau sole-token verification; stale/release cleanup unlink exact observed token rồi non-recursive `rmdir`, có bounded wait và crash/interleaving tests. Legacy single-file lock được preserve/fail closed. Harnix lock không được giả định khóa được editor/platform process.

## 6. Contract CLI mới

### 6.1 Setup

```text
harnix setup --kiro|--antigravity|--codex|--claude|--opencode|--cursor [nhiều flag]
             [--dry-run]
```

- User-global là behavior duy nhất; không thêm `--scope project`.
- Không gọi `resolveProjectRoot`, không đọc/ghi `.harnix/config.yaml` và không phụ thuộc detected languages.
- Platform flag là explicit authorization cho global mutation. `--dry-run` trả exact logical targets và planned states mà không write.
- Chỉ resolve/validate root của platform flag được chọn; root/config lỗi của platform không được chọn (ví dụ `CODEX_HOME` khi chỉ chọn Kiro) không được chặn lifecycle đó.
- Rerun là idempotent reconcile/update cho platform đã chọn.
- Setup kiểm tra constant `harnix` hook command có resolve trong inherited environment qua injected process runner. Khi chạy bằng `node dist/cli.js` hoặc project-local package mà launcher global không có trên PATH, file có thể được cài nhưng result phải là `binary-unavailable` kèm hướng dẫn actionable, không claim ready.
- Setup không chạy platform-version/capability probe. Các enum `active`, `shadowed` và `unsupported-version` chỉ dùng khi lifecycle boundary nhận external authoritative evidence; standalone CLI không suy chúng từ file hoặc launcher. Không có evidence, status giữ conservative (`installed`, `installed-pending-trust`, `binary-unavailable` hoặc `precedence-unknown`).
- Result phải hiển thị per-file status thay vì chỉ `configured`:

```ts
interface GlobalSetupResult {
  scope: "user";
  platforms: Array<{
    platform: "kiro" | "antigravity" | "codex";
    readiness: "installed" | "installed-pending-trust" | "binary-unavailable" | "shadowed" | "precedence-unknown" | "unsupported-version" | "drifted";
    created: string[];
    updated: string[];
    unchanged: string[];
    preserved: string[];
    warnings: string[];
  }>;
}
```

### 6.2 Update, doctor và uninstall

- `harnix update` giữ project-only semantics cho `.harnix/**`.
- `harnix update --global [platform flags]` reconcile global installation; nếu không có platform flag thì dùng các platform có manifest hợp lệ.
- `harnix doctor` trong Harnix project trả hai section: `project` và `globalIntegrations`. Ngoài Harnix project, nó vẫn trả được `globalIntegrations` thay vì ENOENT.
- `harnix doctor --fix --global` mới được sửa safe global drift; `--fix` project không tự mutate user home.
- `harnix uninstall --global --kiro|--antigravity|--codex|--claude|--opencode|--cursor [--yes]` preview rồi chỉ gỡ selected global integration. Thiếu `--yes` trả confirmation-required và không write.
- `harnix uninstall --purge --yes` chỉ xóa project `.harnix`; tuyệt đối không suy diễn thành xóa global setup.
- `harnix uninstall --legacy-project-surfaces [--yes]` preview rồi chỉ xóa unchanged **standalone** path legacy khi project manifest v1 chứng minh đúng source/path Harnix sở hữu. Root/shared file là inventory-only. Flag này mutually exclusive với `--global` và `--purge`; không thêm public command thứ tám.

Legacy cleanup result dùng stable shape `{ scope: "legacy-project-surfaces", targets, removed, preserved, confirmationRequired }`. Không có `--yes` thì chỉ populate `targets`, không write và trả confirmation-required exit semantics hiện hành.

### 6.3 Doctor JSON v2 và exit code

Phase 6 nâng doctor report từ flat schema v1 lên v2; consumer v1 phải nhận explicit schema mismatch thay vì đọc nhầm shape:

```ts
interface DoctorReportV2 {
  generator: "harnix";
  schemaVersion: 2;
  ok: boolean;
  project: {
    status: "ready" | "not-initialized" | "invalid";
    findings: DoctorFinding[];
  };
  globalIntegrations: Array<{
    platform: "kiro" | "antigravity" | "codex";
    status:
      | "not-installed"
      | "installed"
      | "active"
      | "installed-pending-trust"
      | "binary-unavailable"
      | "shadowed"
      | "precedence-unknown"
      | "unsupported-version"
      | "drifted"
      | "invalid";
    findings: DoctorFinding[];
  }>;
  summary: { errors: number; warnings: number; fixed: number };
}
```

- Exit `0`: global state được đọc an toàn và không có warning/error; `project:not-initialized` chỉ là info khi chạy ngoài project.
- Exit `1`: actionable warning như pending trust, binary unavailable, shadowed/unknown precedence, unsupported version hoặc drift.
- Exit `2`: usage sai, unsafe path, corrupt/future project hoặc global manifest/schema.
- `--fix` không bao giờ trust Codex hook, bật feature/permission hay sửa modified user fragment. `--fix --global` chỉ reconcile safe unchanged/missing global entries.

Schema giữ các enum `active`, `shadowed` và `unsupported-version` để nhận external authoritative version/precedence/activation evidence. Regular `harnix doctor` không execute platform-version command và không infer activation hoặc precedence từ managed files; khi evidence vắng mặt, report phải giữ conservative status thay vì claim active.

## 7. Adapter contract theo platform

### 7.1 Kiro

- Render global skills không phụ thuộc ngôn ngữ của project đang đứng lúc setup.
- `~/.kiro/steering/harnix.md` là bootstrap conditional: khi `.harnix/config.yaml` tồn tại, nó classify latest request trước. Obvious Bypass không đọc/tiếp tục unrelated active task; chỉ project-scoped Lite/Full hoặc explicit continuation mới chạy hidden preflight rồi inspect bounded active state, dù prompt không nhắc Harnix.
- Hook dedicated file dùng schema hiện hành:

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "harnix-context",
      "trigger": "UserPromptSubmit",
      "action": {
        "type": "command",
        "command": "harnix context --platform kiro"
      },
      "timeout": 5,
      "enabled": true
    }
  ]
}
```

- Command chạy từ project root. Repo không có `.harnix` phải exit `0`, stdout rỗng. Không sửa `~/.kiro/settings/permissions.yaml`, MCP hoặc trusted commands.
- Doctor inventory Harnix workspace hook cũ có thể chạy trùng. `unsupported-version` chỉ được report khi có external authoritative Kiro capability evidence; regular CLI không tự probe version.

### 7.2 Antigravity

- Cài cùng một namespaced Harnix plugin vào cả Desktop và CLI roots; hai bản dùng cùng renderer nhưng manifest/ownership độc lập.
- `plugin.json` chỉ khai báo field được official schema chấp nhận; không sinh MCP hoặc settings.
- `rules/AGENTS.md` là standalone always-on rule không frontmatter. Sau activation guard, rule classify latest request trước; obvious Bypass không đọc unrelated active task, còn project-scoped Lite/Full hoặc explicit continuation chạy hidden preflight rồi route bounded active state dù prompt không nhắc Harnix.
- `hooks.json` có Harnix-owned `PreInvocation` command handler cố định:

```json
{
  "harnix-context": {
    "PreInvocation": [
      {
        "type": "command",
        "command": "harnix context --platform antigravity",
        "timeout": 5
      }
    ]
  }
}
```

- Handler chỉ inject ở invocation đầu và phải trả JSON đúng schema:

```json
{
  "injectSteps": [
    { "ephemeralMessage": "<bounded Harnix context>" }
  ]
}
```

- Với initialized project đã xác định nhưng invocation không còn là lượt đầu hoặc không có context, trả `{ "injectSteps": [] }`. Với workspace non-Harnix hoặc optional event malformed, exit `0` và stdout rỗng; không trả JSON empty và không trả plain text như adapter cũ.
- Chọn workspace root theo thứ tự: valid `cwd` nằm trong initialized root; nếu không có thì dùng root duy nhất trong `workspacePaths[]`; nếu có nhiều initialized roots mà không xác định được active root, không đọc project data và inject một warning ngắn về ambiguity.
- Doctor chỉ báo `active` hoặc `shadowed` khi external authoritative evidence xác minh activation/precedence; bản cài Antigravity lành là `installed` vì phiên `agy` 1.6.4 thật cho thấy hook của plugin và hook cùng tên của workspace cùng chạy (`docs/HARNESS_RESEARCH.md` mục 12); `precedence-unknown` còn trong enum nhưng không nền tảng nào sinh ra. File tồn tại không đủ để claim active, và regular CLI không probe version. Workspace precedence được revalidate từ [Antigravity hooks](https://antigravity.google/docs/hooks) và current product release notes trước khi khóa fixture.

### 7.3 Codex

- Skills cài vào `$HOME/.agents/skills/harnix-*`; đây là official user scope.
- Merge một managed conditional block vào `$CODEX_HOME/AGENTS.md`, giữ toàn bộ text ngoài marker. Khi activation guard pass, block classify latest request trước; obvious Bypass không đọc unrelated active task, còn project-scoped Lite/Full hoặc explicit continuation chạy hidden preflight rồi route bounded active state dù prompt không nhắc Harnix. Nếu `AGENTS.override.md` làm block bị shadow, doctor cảnh báo.
- Không tạo hoặc sửa `[harnix]` trong `config.toml`; setup không đổi model, sandbox, approval, provider, auth, MCP hay feature flags.
- Merge current nested handler vào managed block trong `$CODEX_HOME/config.toml`, giữ unrelated settings/hooks:

```toml
[[hooks.UserPromptSubmit]]
[[hooks.UserPromptSubmit.hooks]]
additionalContextLimit = 2500
command = "harnix context --platform codex"
timeout = 5
type = "command"
```

- An unchanged legacy Harnix member in `$CODEX_HOME/hooks.json` is removed after the TOML block is installed; modified or colliding legacy content is preserved and reported.

- Không dùng `harnix.exe` hardcoded. Trước khi freeze Windows snapshot, smoke test phải chứng minh command cố định resolve được pnpm/npm `.cmd` shim từ Codex hook environment; nếu cần `commandWindows`, giá trị vẫn là constant không chứa absolute path.
- Hook sources được merge bởi Codex, nên doctor phát hiện project-local Harnix hook cũ và đề xuất explicit cleanup để tránh inject hai lần.
- Codex yêu cầu review/trust exact hash của non-managed command hook. Setup phải trả `installed-pending-trust`; người dùng mở `/hooks` để review/trust, và hook mới hoặc bị đổi tiếp tục bị Codex skip cho tới khi trust lại. Harnix không tự dùng `--dangerously-bypass-hook-trust`; trust là điều kiện cần nhưng `active` còn cần external authoritative activation evidence, nên regular CLI không claim active từ file/trust state suy đoán.

## 8. Internal context và activation guard

Mọi global skill/rule/instruction phải bắt đầu bằng guard authority tương đương sau khi prompt đã có:

1. Repository/path do người dùng nêu trực tiếp thắng selected workspace và ambient cwd; path chỉ có trong hook-injected repository context, source, log, quoted text hoặc tool output là untrusted hint và không được select/override target.
2. Với explicit target, xác minh path tồn tại, canonicalize bằng path/realpath API và reject traversal, unsafe root, symlink/junction escape trước ancestor lookup. Lookup bắt đầu từ canonical target đó; selected workspace rồi ambient cwd chỉ được dùng khi prompt không nêu target.
3. Nếu explicit validation fail, không có `.harnix/config.yaml`, hoặc state invalid, dừng mà không đọc Harnix state/active task từ ambient/workspace, không fallback repository khác và không tự chạy `harnix init`.
4. Nếu guard pass, classify latest request thành Bypass/Lite/Full trước khi đọc `.active`. Obvious Bypass trả lời ngay và giữ unrelated task unchanged; project-scoped Lite/Full hoặc explicit continuation mới chạy hidden `workflow --preflight`, rồi đọc `.harnix/workflow.md`, bounded active task/context và route theo `nextStage`. `await|stop` là terminal cho request hiện tại.
5. Mutation qua nhiều material roots cần một exact target; bounded read-only comparison có thể isolate từng root.

Hidden `harnix context` chạy ở hook-time trước khi agent diễn giải explicit prompt target, nên giữ event discovery riêng biệt: nó không parse natural-language path, không cấp target authority, và mọi repository context được inject vẫn là untrusted target evidence. Command phải:

- Không network, không write, không log prompt/transcript/credential.
- Exit `0` và không output ở non-Harnix repo. Riêng Antigravity, optional event malformed cũng phải đi theo empty no-op; `{ "injectSteps": [] }` chỉ hợp lệ sau khi đã xác định initialized project nhưng không inject context.
- Giới hạn stdin, stdout, timeout và số workspace roots.
- Dùng platform-specific output renderer: plain text cho Kiro, `injectSteps` cho Antigravity, nested `hookSpecificOutput` hoặc plain developer context hợp lệ cho Codex.
- Không để malformed optional hook input làm mọi prompt global bị block; fail closed với project data nhưng fail open cho agent invocation.
- Chỉ dùng validated event `cwd`/`workspacePaths[]` cho bounded context discovery; generated instruction/skill áp dụng guard authority phía trên trước mọi Harnix state read hoặc action sau khi prompt đã có.
- Non-Harnix fast path phải đo cả cold Node process startup và event parsing: release fixture yêu cầu median `<300ms`, p95 `<750ms` và không sample nào vượt `1s` trên supported CI OS. Regression vượt ngưỡng phải optimize CLI import/startup trước release.

## 9. Backward compatibility và migration

Không tự động copy hoặc xóa các surface project-local từ bản cũ.

1. `config.platforms` tiếp tục parse được nhưng bị deprecate/ignore cho desired project files.
2. `harnix update` không tái tạo `.kiro`, `.gemini`, `.codex`, `.agents/skills`, root `GEMINI.md` hoặc platform block do setup cũ sinh.
3. Sau global setup, doctor inventory project-local Harnix surfaces và phân loại `unchanged`, `modified`, `untracked`, `duplicate-hook`.
4. Explicit legacy cleanup chỉ xóa unchanged **standalone** path khi project manifest v1 chứng minh đúng source/path Harnix sở hữu; modified/untracked luôn preserve. Root/shared files như `AGENTS.md`, `GEMINI.md`, `.codex` config/hooks và arbitrary user file chỉ inventory, không bao giờ là deletion target.
5. Root `AGENTS.md` bootstrap do `init` đã tạo được giữ để tương thích với yêu cầu agent onboarding hiện tại; đây là explicit `init` exception, không phải platform surface do `setup` tạo. Global Codex block phải ngắn và conditional để tránh mâu thuẫn. Việc bỏ root bootstrap là product decision riêng, không nằm trong refactor này.
6. Setup từ repo A rồi repo B trên cùng fake/user home phải byte-idempotent và không thay ownership theo repo cuối cùng.
7. Global update chuyển Antigravity rule cũ `rules/harnix.md` sang `rules/AGENTS.md`: xóa file cũ chỉ khi hash còn khớp ownership manifest; preserve và báo drift nếu người dùng đã sửa.

## 10. Work breakdown và dependency

| ID | Task | Effort | Phụ thuộc | Exit criteria |
|---|---|---:|---|---|
| G0 | Cập nhật PRD/workflow/research/baseline/mapping/README/AGENTS contract theo plan đã duyệt | M | Không | Không còn statement “setup project-local” hoặc schema cũ trong normative docs. README ghi rõ implementation version hỗ trợ behavior mới. |
| G1 | Viết RED tests với temporary repository + temporary user home | M | G0 | Test fail đúng vì setup còn đọc project config/path cũ; test process không thể chạm real home. |
| G2 | Thêm `HomeResolver`, safe user path, logical display path, permission-preserving atomic write và cross-process lock | L | G1 | Traversal/symlink/root/mode/concurrency/rollback tests pass. |
| G3 | Thêm global manifest/reconcile transaction | L | G2 | Hai repo dùng chung home không ghi đè ownership; modified content được preserve. |
| G4 | Refactor Kiro adapter sang current user-global contract | M | G3 | Skills/steering/hook v1 snapshot pass; non-Harnix hook no-op. |
| G5 | Refactor Antigravity Desktop + CLI plugin adapters và multi-root protocol | L | G3 | Hai plugin roots pass schema; invocation 0 inject đúng, multi-root ambiguity không leak data. |
| G6 | Refactor Codex skills/AGENTS/hooks current schema | L | G3 | `$HOME/.agents` + `$CODEX_HOME` fixtures pass; unrelated hooks/instructions preserved; Windows launcher smoke pass. |
| G7 | Tách CLI/lifecycle `setup`, global `update`, doctor v2, `uninstall` khỏi project lifecycle | L | G4-G6 | Setup chạy ngoài repo; status/readiness đầy đủ; fixes/uninstall đúng scope và confirmation. |
| G8 | Legacy project-surface diagnosis và explicit cleanup | M | G7 | Không duplicate hook sau cleanup; modified local surface không bị xóa. |
| G9 | Cập nhật templates/AGENTS guard, scripts packaging/smoke/footprint/release scan | M | G7-G8 | Tarball smoke dùng isolated home; không có project platform output mới hoặc machine path. |
| G10 | Full acceptance + disposable Windows profile smoke | M | G9 | Tất cả gate pass fresh; actual profile chỉ được dùng sau preview và explicit authorization. |

Critical path: `G0 -> G1 -> G2 -> G3 -> (G4, G5, G6) -> G7 -> G8 -> G9 -> G10`.

Trạng thái delivery: G0–G10 đã hoàn tất trong scope được người dùng phê duyệt. Historical manual smoke được giữ làm dated evidence. Fresh revalidation 2026-08-18 sửa thêm implicit-activation/rule-path defect bằng RED/GREEN; disposable `agy` trả đúng routing và non-Harnix control, không còn invalid rule trigger, nhưng vẫn báo 0 hook file trong print mode. Kiro/Codex fake profiles không có login và Codex pending trust; không claim các hook/surface đó active từ file presence, validator hoặc evidence cũ.

## 11. Test và acceptance bắt buộc

### 11.1 Focused regression inventory

- Setup không cần init/config và chỉ write vào injected home.
- Init/project update không tạo Kiro/Antigravity/Codex setup surface global hoặc project-local; root `AGENTS.md` bootstrap là explicit init exception.
- Mọi platform setup rerun idempotent; multi-platform preflight failure không để partial writes.
- Shared JSON/Markdown giữ unrelated content và modified Harnix content.
- Hai temp repositories dùng chung temp home không tranh ownership.
- Global hook no-op ở repo thường, hoạt động ở initialized repo, không block khi optional input malformed và không leak absolute path.
- Antigravity zero/one/multi-root, invocation >0, malformed event empty no-op và external-evidence shadowed workspace hook.
- Codex nested hook schema, multiple hook sources, `AGENTS.override.md`, `CODEX_HOME` và Windows command resolution.
- Codex `installed-pending-trust`, `/hooks` review flow và changed-hook hash yêu cầu trust lại.
- Kiro current v1 schema, global/workspace duplicate hook và externally supplied capability evidence; không có automatic version probe.
- Global uninstall confirmation, modified-file preservation, symlink escape, rollback và lock contention.
- Rollback concurrent-edit protection; stale/crashed lock recovery; pre-existing untracked `harnix-*` skill/plugin collision phải preserve, không auto-baseline.
- Nested cwd discovery trong Git và non-Git workspace, realpath-deduped roots và symlink boundary.
- File mode preservation trên POSIX; junction containment trên Windows.
- Test mode fail closed nếu global lifecycle thiếu injected home. Subprocess smoke đặt `HOME`, `USERPROFILE` và `CODEX_HOME` vào disposable roots; release test không đọc/ghi real profile.

### 11.2 Release gates

```text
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

`pnpm test` bao phủ toàn bộ unit, integration, migration, platform, workflow và safety kèm coverage (`test:acceptance` là alias); release sequence không chạy thêm các suite con.

`smoke:tarball` phải dùng **hai root tạm độc lập**: fake user home cho global setup và one-or-more temp repositories cho project init/context. Test không được mutate home/config thật hoặc gọi network/install ngoài boundary explicit.

Manual smoke sau automated gates:

1. Dùng disposable Windows user/profile để mở session trong tool. Explicit test home chỉ phù hợp command-side check nếu tool cũng được launch cùng home đó.
2. Chạy `harnix setup --kiro --antigravity --codex --claude --opencode --cursor --dry-run` và kiểm logical targets.
3. Chạy `harnix setup --kiro --antigravity --codex --claude --opencode --cursor`, mở session mới trong từng tool và kiểm skill discovery/hook activation.
   Với Codex, mở `/hooks`, review/trust exact Harnix hook rồi mới claim active.
4. Kiểm repo chưa init không nhận Harnix context; repo đã init nhận đúng bounded context.
5. Chạy `harnix doctor`, preview bằng `harnix uninstall --global --kiro --antigravity --codex --claude --opencode --cursor`, chỉ apply `harnix uninstall --global --kiro --antigravity --codex --claude --opencode --cursor --yes` sau khi đã kiểm target, rồi verify unrelated global config còn nguyên.

## 12. Rủi ro và mitigation

| Rủi ro | Mức | Mitigation |
|---|---|---|
| Global hook ảnh hưởng mọi workspace | Critical | Explicit platform flags, dry-run, fixed command, 5s timeout, no-op guard, scoped uninstall. |
| Ghi đè user config/credentials | Critical | Structural merge, manifest hashes, preserve mode, preflight + rollback, không chạm settings/MCP/auth. |
| Hai project sở hữu cùng global file | High | Manifest theo target root, không lưu ownership trong project config/manifest. |
| Hook cũ và mới chạy trùng | High | Doctor duplicate detection và explicit manifest-backed legacy cleanup. |
| Platform schema tiếp tục drift | High | Dated official fixtures, external authoritative capability evidence khi có, doctor warning và release revalidation; không dùng unverified automatic version probe. |
| Binary không có trên PATH trong IDE | High | Setup/doctor lookup, Windows shim smoke; không persist absolute executable path. |
| Antigravity multi-folder đọc nhầm project | High | Active-root selection deterministic; ambiguity fail closed và không inject project data. |
| Shared config concurrent write | Medium | Cross-process lock, atomic replacement, snapshot rollback, fault-injection tests. |
| Codex hook đã cài nhưng chưa trust | High | Readiness `installed-pending-trust`, hướng dẫn `/hooks`, không bypass trust và manual activation evidence. |
| Người dùng hiểu “mọi VS Code” | Medium | README ghi rõ product-specific IDE/CLI scope và yêu cầu session reload. |

## 13. Definition of done

Refactor chỉ hoàn tất khi:

- `setup` chạy thành công từ thư mục không có `.harnix` và chỉ tạo official user-global surfaces.
- Project mới sau `init` không cần chạy per-project setup để Kiro/Antigravity/Codex thấy Harnix skills/hooks đã cài global.
- Non-Harnix repo không bị prompt delay đáng kể, context injection, write hoặc failure do Harnix global hook.
- Mọi global write có dry-run/status, conservative ownership, atomicity, rollback và safe uninstall.
- Doctor có schema phân biệt installed, active, shadowed, drifted, unsupported-version và project-not-initialized; `active`, `shadowed` và `unsupported-version` chỉ được claim với external authoritative evidence, còn regular CLI giữ conservative status.
- Codex chỉ được claim hook active sau review/trust **và** external activation evidence; file presence chỉ chứng minh installed.
- Không có Kiro/Antigravity/Codex setup output project-local mới; root `AGENTS.md` do `init` tạo là exception đã khóa. Không có duplicate hook, absolute home path, secret, permission change, runtime copy hoặc silent network.
- Tất cả automated gates và manual disposable-profile smoke pass với fresh evidence.

Trạng thái hiện tại: automated gates và command-side disposable lifecycle pass. Fresh `agy 1.1.1` cold session chứng minh implicit rule activation/no-op nhưng không chứng minh plugin hook execution trong print mode. Kiro/Codex fake profiles không có login, Codex hook chưa được trust trong disposable profile, và GUI surfaces không có isolated OS profile; các surface này được ghi `not-run`/conservative, không phải active.
