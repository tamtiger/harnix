# Harnix Implementation Plan

## 1. Mục tiêu

Xây dựng Harnix end-to-end dưới dạng **một public npm package** `@tamtiger/harnix`, một executable `harnix`, project data `.harnix/`, hỗ trợ đúng Kiro, Antigravity, Codex, Claude Code, OpenCode và Cursor. Harnix phải biến yêu cầu thành spec/task có cấu trúc, nạp context có ngân sách, kiểm chứng bằng fresh evidence và duy trì project knowledge mà không làm phình consumer repository.

Plan này là checkpoint bắt buộc trước code. Checkpoint đã pass tại Phase 0 sau khi:

1. `docs/HARNIX_PRD.md` và `docs/HARNIX_WORKFLOW.md` được chuẩn hóa hoàn toàn sang Harnix.
2. Toàn bộ PRD/workflow/plan/research/mapping/baseline được review và schema contracts được khóa.
3. Active Git repository được xác minh là Harnix sạch, provenance upstream được giữ bằng frozen records và mọi tài liệu người dùng được bảo toàn.

## 2. Global constraints

- Product: **Harnix**.
- Repository: `https://github.com/tamtiger/harnix.git`; active repo chỉ có `origin`. Trellis/ECC/Superpowers tồn tại dưới dạng frozen external research checkouts/records, không phải active remotes.
- Package/executable: `@tamtiger/harnix` / `harnix`.
- Project data/generator/skills: `.harnix/` / `harnix` / `harnix-*`.
- TypeScript ESM, Node.js `>=18`, pnpm, Commander.js, Inquirer, tsup, Vitest.
- Một publishable `package.json`; không workspace/core package phụ.
- Chỉ Kiro, Antigravity, Codex, Claude Code, OpenCode và Cursor.
- Runtime nằm trong package; không sinh runtime scripts vào consumer.
- User-modified project files and user-global Harnix fragments thắng packaged defaults.
- Không telemetry, daemon, hosted service, silent network, default MCP, global runtime/memory, credential, permission or trust mutation. Phase 6 permits only explicit Harnix-owned user-global platform customization described in `GLOBAL_SETUP_REFACTOR_PLAN.md`.
- Không tự commit, branch, worktree, merge, push hoặc PR; subagent không phải dependency.
- Default uninstall giữ data; purge cần preview, confirmation và safe-root verification.
- AGPL-3.0/notices cho derived Trellis code; MIT attribution cho ECC/Superpowers adaptations.

## 3. Kiến trúc đích

```text
harnix/
├── src/
│   ├── core/
│   │   ├── config/          # schema, explicit migrations
│   │   ├── tasks/           # task PRD/state/context references; task.ts is a barrel over task-schema/-validate/-migration/-state/-store/-review
│   │   ├── workflow/        # hidden workflow logic split by action (save, transition, evidence, schema, snapshot, preflight, finish, cancel, learn) + routing/completion; commands/internal-workflow.ts is a re-export adapter
│   │   ├── stack/           # language/technology detection (moved from utils by restructure-code)
│   │   ├── context/         # rank, dedupe, budget, disclosure
│   │   ├── journal/         # entries, search, learning candidates
│   │   ├── repo-map/        # structural inventory, lexical search, impact, tests, outline, refs
│   │   └── project.ts       # project-level service boundary
│   ├── commands/            # init, setup, update, upgrade, uninstall, mem, status, tasks, resume, context-report, checks, audit, doctor, repo-map
│   ├── configurators/       # kiro.ts, antigravity.ts, codex.ts only
│   ├── templates/           # harnix + platform content
│   ├── catalog/             # pure language/technology/guide metadata + validation
│   ├── guides/              # common/language/technology Markdown sources
│   ├── skills/              # five core + research/debug optional
│   ├── agents/              # optional roles only
│   ├── migration/           # discover, preview, plan, apply, verify, cleanup
│   ├── utils/               # paths, detection, hashing, atomic/managed files, process
│   ├── cli.ts
│   └── index.ts
├── test/
│   ├── unit/
│   ├── integration/
│   ├── workflow/
│   ├── migration/
│   ├── platform/
│   ├── safety/
│   └── support/
├── docs/
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vitest.config.ts
└── pnpm-lock.yaml
```

Dependency direction:

```text
commands/configurators -> core -> utils/pure types
core -> catalog, guides (typed data and Markdown, no logic)
commands -> terminal UI
configurators -> templates/rules/skills
core -X-> Commander/Inquirer/platform templates
```

`test/workflow/architecture.test.ts` enforces this direction (core imports no commands/templates/skills/Commander/Inquirer; `src/utils` imports none of core/commands/catalog/guides/templates/configurators), the `node:fs`-free command list (exempt until `add-platform-registry`: doctor, global-doctor, setup, global-uninstall, global-update), the 300-code-line cap for `src/core/workflow/` and `src/core/tasks/`, and the adapter shape of `src/commands/internal-workflow.ts`. `test/workflow/behavior-snapshot.golden.json` is the pure-refactor oracle and is never regenerated to make a refactor pass.

Filesystem, clock, process runner, version lookup, prompt dependencies and user-home/root resolvers must be injectable so integration tests never call network/install, interactive terminals or a real user profile.

## 4. Frozen state and schema contracts

Các contract project-data trong mục này là normative cho implementation hiện tại. Phase 6 supersedes former platform setup paths and the Doctor v1 shape with the global contracts in `GLOBAL_SETUP_REFACTOR_PLAN.md`; TaskRecord v3 ở mục 4.5 supersedes schema v1/v2 cho task mới (breaking change D1/D11 trong `OVERHAUL_DECISIONS.md`) nhưng giữ exact legacy reader; `release-v2` gộp changelog. Any field, enum, path or transition change still requires matching PRD/workflow, migration and test updates in the same change.

### 4.1 `.harnix/config.yaml` v1 compatibility and v2 write schema

```ts
type LegacyStackId =
  | "csharp-dotnet-abp"
  | "typescript-nestjs"
  | "php"
  | "python"
  | "java-spring"
  | "go"
  | "react-web"
  | "vue";

type LanguageId = "csharp" | "typescript" | "javascript" | "php" | "python" | "java" | "go";
type TechnologyId = "dotnet" | "abp" | "nestjs" | "spring" | "react-web" | "vue" | "codeigniter" | "postgresql" | "mysql" | "sqlserver" | "mongodb" | "redis";

type PlatformId = "kiro" | "antigravity" | "codex" | "claude" | "opencode" | "cursor";

interface PackageConfigV2 {
  path: string;              // normalized repo-relative POSIX path; "." for root
  languages: LanguageId[];   // unique, lexicographically sorted
  technologies: TechnologyId[]; // unique, lexicographically sorted
  [compatibleUnknown: string]: unknown;
}

interface HarnixConfigV1 {
  generator: "harnix";
  schemaVersion: 1;
  developer: string;         // journal namespace ID matching ^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$
  languages: LegacyStackId[];
  packages: Array<{ path: string; languages: LegacyStackId[]; [compatibleUnknown: string]: unknown }>;
  platforms: PlatformId[];   // v1 parse compatibility only; deprecated and ignored for desired global setup
  context: {
    maxCharacters: number;   // positive integer, default 24000
    tokenApproximation: number; // positive number, default 4 chars/token
  };
  runtime: {
    research: "conditional";
    fullContext: boolean;
  };
  [compatibleUnknown: string]: unknown;
}

interface HarnixConfigV2 {
  generator: "harnix";
  schemaVersion: 2;
  developer: string;
  languages: LanguageId[];
  technologies: TechnologyId[];
  packages: PackageConfigV2[];
  platforms: PlatformId[];   // deprecated compatibility field; ignored by global setup
  timezone?: string;         // IANA zone for every persisted timestamp; init defaults it to the system zone (Intl, never shell TZ); absent in older configs => system zone
  verify?: {
    test?: string;
    lint?: string;
    typecheck?: string;
    format?: string;
    suite?: string;
    packages?: Array<{
      path: string;
      test?: string;
      lint?: string;
      typecheck?: string;
      format?: string;
      suite?: string;
    }>;
  };
  context: { maxCharacters: number; tokenApproximation: number; [compatibleUnknown: string]: unknown };
  runtime: { research: "conditional"; fullContext: boolean; [compatibleUnknown: string]: unknown };
  [compatibleUnknown: string]: unknown;
}
```

New init and every config write use v2 only. Reads classify input as valid v1, valid v2, corrupt or future without writing. Public `harnix verify-plan` outputs deterministic verify commands across ≥ 8 ecosystems (npm/pnpm/yarn/bun, uv/poetry/pip, cargo, go, gradle/maven, dotnet, composer, swift, flutter) and monorepo workspaces (pnpm, Cargo, go.work, Maven, .NET solutions: one package per directory holding a `.sln`, test projects recognised from the project file) following nearest-manifest-wins; `--path <dir>`, `--changed` and `--brief` narrow `packages`; allows user override via `verify:` in `config.yaml`. Suite Gate requires a project-level suite check covering full source and test inputs at `ready` and rejects `finish` without a current passing digest. Explicit `update` and `doctor --fix` migrate v1 atomically and permission-preservingly; read-only commands and `init` on an existing project never migrate. Migration maps `csharp-dotnet-abp -> csharp + dotnet,abp`, `typescript-nestjs -> typescript + nestjs`, `java-spring -> java + spring`, plain `php|python|go` to the matching language, and historical `react-web|vue` to technology only. It never rescans the repository.

YAML serialization is deterministic with LF golden fixtures. Compatible unknown user keys round-trip at top level and inside package/context/runtime objects; core logic ignores them and known keys cannot be shadowed. Duplicate/unsorted arrays, absolute/package-escape paths, unsafe developer IDs, invalid enums, corrupt YAML and future schema fail before write.

### 4.2 Stack, detector and guide catalogs

The packaged pure catalog owns stable language/technology IDs, labels, technology kind (`framework|runtime|platform|library|database|tool|infrastructure|domain`), declarative detector expressions, guide references and provenance. Initial technology kinds are: `dotnet:runtime`, `abp|nestjs|spring|vue|codeigniter:framework`, `react-web:library`, `postgresql|mysql|sqlserver|mongodb|redis:database`. Database detectors use only `dependency(npm|composer)` and `content` predicates, never `dependency(nuget|maven|gradle)`, because collectors never gather nuget/maven/gradle dependency facts; a .NET or Java database driver is matched through its package name inside `*.csproj`/`pom.xml`/`build.gradle*` content instead. Catalog code must not import filesystem collectors, commands, terminal UI or platform adapters.

Detector predicates are the discriminated union `file(glob)`, `dependency(ecosystem,name)` and `content(glob,contains)`. Expressions require a positive `allOf` or `anyOf`; both combine conjunctively and `noneOf` excludes. Globs are safe repository-relative POSIX patterns supporting literals, `*` and `**` only; content matching is bounded literal matching, never regex or code execution. Validation rejects duplicate IDs/predicates, invalid enum/confidence/provenance, unsafe paths, missing/self/cyclic `implies`, `guideIds`, `extends` or `supersedes` references, conflicting supersedence and duplicate guide content paths.

Detection returns deterministic bounded matches with facet, technology kind or `language`, confidence `confirmed|probable|weak`, repository-relative evidence `{kind,path,detail}` and source `catalog`. Language is established independently from framework/runtime: NestJS does not imply TypeScript, Spring/build metadata does not imply Java, `.sln`/`global.json` does not imply C#, and React/Vue do not imply JavaScript or TypeScript. Config auto-selection uses confirmed/probable technology matches; weak evidence remains reviewable.

Guide descriptors declare ID/title/description/category, language/technology/path/topic applicability, activation `always|path|task`, priority, `contentPath`, composition/supersedence and provenance. Packaged Markdown is imported at build time; source tests prove a one-to-one descriptor/content mapping. Selection order is common, language, then increasingly specific technology/domain, with priority and ID as deterministic tie-breakers. Only selected content is materialized below `.harnix/spec/guides/`. Beside the guides, `.harnix/spec/project-facts.md` is a derived file that is not a managed manifest entry: `updateProject` (which `init` also calls) writes it from the confirmed config plus `buildVerifyPlan` as deterministic text (at most 20 packages per list, no timestamp or version) and rewrites it only when the content changes. Every guide is `# title`, `## Verify`, `## Constraints` (at most 10 bullets), `## Common mistakes` (at most 6 bullets) and at most 600 tokens.

### 4.3 Project managed manifest

File: `.harnix/.template-hashes.json`.

```ts
interface ManagedEntryV1 {
  path: string;             // POSIX-normalized repo-relative, unique
  sourceId: string;         // stable packaged template/rule/skill identifier
  scope: "project";
  generatedHash: string;    // lowercase SHA-256 of normalized content
  generatorVersion: string;
}

interface ManagedManifestV1 {
  generator: "harnix";
  schemaVersion: 1;
  entries: ManagedEntryV1[]; // sorted by path
  sourceCommit?: string;     // optional (2.43.0): 7-40 hex of the build that wrote it
  artifactSha256?: string;   // optional (2.43.0): 64 hex SHA-256 of that build's bundle
}
```

Manifest replacement là atomic. This project manifest owns only `.harnix/**` templates and never global integration output; former platform entries are legacy inventory only. Canonical `.harnix/workflow.md` entry uses `sourceId: "workflow"`. Legacy `sourceId: "harnix-workflow"` is a metadata alias only: normalize it when the stored `generatedHash` still matches exact disk bytes; preserve and warn on user-modified content. Ownership state được suy ra từ desired template, stored entry và disk hash; không persist transient state. Project update result có `metadataUpdated: string[]` cho entry chỉ đổi manifest metadata; path đó vẫn thuộc `preserved` và không được đưa vào content `updated`. Không track tasks/journals. Reject duplicate/absolute/traversal keys, external symlinks, invalid hash và corrupt/future manifest. Legacy hash namespace không được tin; migration re-baseline từ disk/template evidence.

### 4.4 Global managed manifest

Phase 6 adds `GlobalManagedManifestV1` exactly as specified in `GLOBAL_SETUP_REFACTOR_PLAN.md` §5. It is a separate sidecar per verified Kiro, Antigravity Desktop, Antigravity CLI, Codex or Claude Code root, with only root-relative POSIX paths. Each entry has a stable `sourceId`, kind `file|managed-block|json-member`, generated hash/version and a required non-overlapping selector for fragments. Shared JSON array members are identified by stable `memberId` plus exact structural signature, never an array index. Corrupt/future data fails before write; a multi-platform transaction preflights all targets, locks in stable order, writes its manifest last and rolls back only when the disk still equals the output Harnix wrote. Mỗi canonical `managed.lock` path là directory chứa một unique UUID owner-token file với record schema v1. `mkdir(..., { recursive: false })` tạo candidate; candidate chỉ được trả ownership sau khi token là sole entry và exact bytes vẫn khớp. Stale/release cleanup đọc lại rồi unlink đúng observed token, sau đó gọi non-recursive `rmdir`; token identity đã đổi hoặc replacement directory có token khác thì preserve và retry/bounded timeout. Empty hoặc malformed Harnix token chỉ được reclaim sau stale threshold; live/identity-unknown owner và legacy single-file lock luôn fail closed.

### 4.5 Task record and workflow state

File: `.harnix/tasks/<task-id>/task.json`; `<task-id>` là lowercase `YYYYMMDD-HHMMSS-<kebab-slug>`, trong đó slug có một hoặc nhiều token alphanumeric không rỗng, phân tách bằng đúng một dấu `-`; collision chỉ append deterministic numeric suffix. Uppercase, empty segment, leading/trailing hyphen, traversal và path separator đều không hợp lệ. Active task được lưu bằng repo-relative task ID trong `.harnix/tasks/.active`, atomic replace; terminal `completed|cancelled` task xóa pointer chỉ khi pointer vẫn trỏ đúng task. Pointer rỗng là idle; pointer non-empty trỏ tới task file bị thiếu hoặc invalid phải throw typed invalid-state error và giữ nguyên pointer, không được project thành idle.

Mọi transition vào `ready` yêu cầu acceptance criteria không rỗng, có ít nhất một validation check `required: true`, và với Full thì `prd.md`/`plan.md` phải được safe-resolve rồi đọc lại là không rỗng và `plan.md` có ít nhất một checklist item. Khi vào `ready/ready` (từ `planning` hoặc `replan`), CLI còn kiểm tra nội dung kế hoạch: không có token placeholder cứng (`TBD`, `TODO`, `FIXME`, `???`, `<placeholder>`) ngoài code, mọi id tiêu chí xuất hiện trong `plan.md`, và mỗi tiêu chí có check bắt buộc `focused` (check suite không tính); task Full phải lặp lại transition với `--reviewed` sau ready-review và `--dry-run` trả `reviewChecklist`. Task đã ở `ready/ready` không bị kiểm lại. Historical TaskRecord v1 freezes existing criterion/check identity and definition from first persistence but allows monotonic additions (legacy, read-only). TaskRecord v3 may freely converge criterion/check definitions while `planning` and before check evidence exists; obligations freeze at first persisted `ready`. Post-freeze changes take one `--save` that sets the same unfinished status at checkpoint `replan` with hidden-save envelope field `contractRevision: { reason }` (trimmed 10–1,000 characters; transport metadata, never a TaskRecord field), followed by a plain `ready/ready` save; there is no separate audit step. A criterion mapped by any check with recorded evidence and a check with passing evidence are immutable. A check with only failed/skipped evidence may be retired only by retaining its ID and every definition field, changing only `required` to false, and adding a new required replacement ID covering the same criteria. Exact replay returns the committed record without another audit entry.

```ts
type TaskMode = "lite" | "full";
type TaskStatus = "planning" | "ready" | "in_progress" | "verifying" | "blocked" | "completed" | "cancelled";
type WorkflowCheckpoint =
  | "triage" | "planning" | "ready" | "implementing"
  | "debugging" | "replan" | "verifying" | "finishing" | "cancelling";
type CriterionStatus = "pending" | "met" | "waived";
type EvidenceResult = "pass" | "fail" | "skipped";

interface AcceptanceCriterionV1 {
  id: string;
  text: string;
  status: CriterionStatus;
  evidenceIds: string[];
  waiverReason?: string;
}

interface ValidationCheckV1 {
  id: string;
  description: string;
  command?: string;         // omitted for a deterministic non-command inspection
  scope: "focused" | "full";
  required: boolean;
}

interface EvidenceRecordV1 {
  id: string;
  checkId?: string;
  recordedAt: string;       // ISO-8601
  result: EvidenceResult;
  exitCode?: number;        // required when command exists
  summary: string;
  artifactPaths: string[];  // normalized repo-relative, no machine paths
}

interface TaskRecordV1 {
  generator: "harnix";
  schemaVersion: 1;
  id: string;
  title: string;
  mode: TaskMode;
  status: TaskStatus;
  checkpoint: WorkflowCheckpoint;
  goal: string;
  nonGoals: string[];
  acceptanceCriteria: AcceptanceCriterionV1[];
  relevantPaths: string[];
  relevantSpecs: string[];
  validationPlan: ValidationCheckV1[];
  evidence: EvidenceRecordV1[];
  blocker?: { kind: "decision" | "authority" | "credential" | "external" | "repository"; summary: string; nextAction: string; resumeStatus: "planning" | "ready" | "in_progress" | "verifying" };
  cancellation?: { reason: string; authorizedBy: "user" };
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  cancelledAt?: string;
}

interface ValidationCheckV2 {
  id: string;
  description: string;
  command?: string;
  scope: "focused" | "full";
  required: boolean;
  criterionIds: string[];
  inputs: string[];
}

interface EvidenceFindingV1 { id: string; text: string; severity: "low" | "medium" | "high" | "critical" }

interface EvidenceRecordV2 extends EvidenceRecordV1 {
  inputDigest?: string;
  findings?: EvidenceFindingV1[];
  durationMs?: number; // optional: milliseconds a check ran, written by --run-check; a finite number >= 0
}

interface TaskRecordV2 extends Omit<TaskRecordV1, "schemaVersion" | "validationPlan" | "evidence"> {
  schemaVersion: 2;
  validationPlan: ValidationCheckV2[];
  evidence: EvidenceRecordV2[];
  decisions?: TaskDecision[];
  residualRisks?: TaskResidualRisk[];
}

// Legacy v1/v2 above are read-only adapters. Schema v3 is the only shape a new task may have.
interface ValidationCheckV3 {
  id: string;
  description: string;
  command?: string;
  scope: "focused" | "full";
  required: boolean;
  criterionIds: string[];   // sorted unique; required check needs >= 1
  inputs: string[];         // sorted unique safe repository globs; required check needs >= 1; "@task-contract" is rejected
  cwd?: string;             // repository-relative POSIX working directory ("." is the root); traversal, absolute and drive-relative forms are rejected; part of the check contract hash
  baseline?: CheckBaselineWaiver; // closed key set below
}

interface CheckBaselineWaiver {
  result?: "pass" | "fail" | "skipped";
  classification?: "pre-existing" | "introduced" | "environment" | "unknown";
  authorizedBy?: string;    // who accepted the baseline; a free-form record, not an authentication
  scope?: string;
}

interface TaskRecordV3 extends Omit<TaskRecordV2, "schemaVersion" | "validationPlan"> {
  schemaVersion: 3;
  validationPlan: ValidationCheckV3[];
  // evidence keeps the EvidenceRecordV2 shape: inputDigest? and findings? stay optional in the type,
  // but a passing required-check evidence must carry a 64-hex inputDigest and a command-backed pass exitCode 0.
}

interface TaskDecision { id: string; text: string; rationale: string }
interface TaskResidualRisk { id: string; text: string; severity: "low" | "medium" | "high" }
```

`decisions` và `residualRisks` là review data chỉ có ở v2 và v3: chúng ghi lại vì sao task có hình dạng hiện tại và rủi ro nào được chấp nhận, để người review và agent kế nhiệm không phải dựng lại từ transcript. Mỗi item có `id` an toàn unique và `text` non-empty tối đa 2.000 ký tự. Hai trường này nằm **ngoài** canonical task contract, nên thêm hoặc sửa chúng không đổi `taskContractHash` và không làm stale evidence đang pass; chúng không bao giờ waive một criterion, hạ cấp một failed check hay thay thế một required pass. Schema v1 reject chúng như unknown field.

`durationMs` là optional trên `EvidenceRecordV2`: số mili giây hữu hạn không âm do `--run-check` ghi; evidence không có field vẫn hợp lệ và field không vào input digest. `findings` là optional trên `EvidenceRecordV2`: mỗi finding có `id` an toàn unique trong evidence đó, `text` non-empty tối đa 2.000 ký tự, và `severity` đúng một trong `low|medium|high|critical`. Đây là cách máy đọc được để Stage-2 review lọc/ưu tiên phát hiện theo mức độ nghiêm trọng thay vì chỉ dựa vào `summary` văn xuôi tự do; hoàn toàn optional, không bắt buộc, và không đổi cách tính `taskContractHash`, hay bất kỳ luật completion nào khác. Schema v1 reject `findings` như unknown field, giống `inputDigest`.

Task mới chỉ được tạo bằng schema v3 (breaking change đã duyệt ở D1/D11); workflow transport reject new v1/v2 nhưng direct reader vẫn hỗ trợ exact historical v1/v2 (legacy, read-only). Mọi version dùng exact recursive allowlist cho TaskRecord, acceptance criterion, validation check, evidence, blocker và cancellation; unknown top-level hoặc nested key bị reject. `criterionIds` phải unique/valid/sorted; required check phải map ít nhất một criterion và mọi non-waived criterion phải được ít nhất một required check bao phủ. `inputs` là danh sách sorted unique các safe project-relative POSIX file/glob, không rỗng với required check; token `@task-contract` bị reject vì digest luôn gồm định nghĩa của chính check, tiêu chí nó phủ và mode của task. Absolute path, backslash, empty segment, `.`/`..`, traversal và symlink/junction escape bị reject; mỗi pattern phải match ít nhất một file khi tính digest. Mode là monotonic: Lite có thể promote sang Full với required artifacts/gates, nhưng persisted Full không được downgrade về Lite ở bất kỳ unfinished transition nào.

`inputDigest` = SHA-256 của `{digest:4, taskId, checkId, taskContractHash, entries}` với `entries` là sorted `{path, sha256}` (sha256 của từng file khớp `inputs`, gitignore-aware, không follow symlink; file văn bản không chứa byte NUL được đọc CRLF thành LF trước khi băm, trừ file nhạy cảm với kết thúc dòng: `.sh`, `.bash`, `.zsh`, `.ksh`, `.fish`, `.bat`, `.cmd`, Makefile, GNUmakefile, Dockerfile). `rawInputDigest` là cùng công thức trên byte thô (có trong đầu ra snapshot) và `legacyInputDigest` là `{digest:3, ...}` trên byte thô (chỉ tính nội bộ); `digestMatches` chấp nhận cả ba. `taskContractHash` là SHA-256 của hợp đồng riêng của check (task ID, mode, định nghĩa chính check, ID/text của tiêu chí nó phủ; không gồm check khác); evidence ghi bằng công thức cũ `{digest:3, ...}` (hợp đồng toàn task) vẫn được nhận khi hợp đồng toàn task chưa đổi; `decisions`, `residualRisks`, evidence và `review.md` nằm ngoài contract. Snapshot bỏ đúng ba file workflow-owned của active task (`task.json`, `review.md`, legacy `verification-inputs.json`); `prd.md`/`plan.md` chỉ là input khi được khai báo, nên tick checklist không stale evidence. Không có sidecar: digest chỉ lưu inline trong `evidence.inputDigest` và freshness được quyết định bằng cách tính lại. Không được mở rộng ngoại lệ thành `.harnix/tasks/**`.

Hidden `harnix workflow --snapshot --check <id>` chỉ đọc state/input và trả `{generator, schemaVersion:3, taskId, checkId, taskContractHash, entries, inputDigest, rawInputDigest}` (`legacyInputDigest` chỉ tính nội bộ để nhận evidence cũ, không nằm trong đầu ra). Required passing evidence phải có digest 64-hex; command-backed pass cần `exitCode` 0 và command-backed fail cần `exitCode` khác 0. Failed run mang digest khi tính được; snapshot-unavailable failure vẫn hợp lệ mà không bịa digest. Save recompute digest của mọi required pass/fail-có-digest mới append theo inputs hiện tại và từ chối khi lệch. Mọi v3 pass đều dựa trên content freshness và không expire theo wall clock, còn timestamp invalid/future fail closed. Digest không chứa source body, secret, absolute path, prompt, environment hay command output.

Hidden save accepts the exact envelope `{task, artifacts?, contractRevision?, epic?, epicMembers?}` only. Artifact allowlist is `prd|plan|design|research|context`; the workflow computes `contextSelection`, and unknown envelope/artifact/revision fields fail closed. A project-scoped cross-process lock serializes saves; captured bytes are compared immediately before forward writes. Save validates artifacts and writes candidate artifacts → `task.json` commit marker. Before a task commit, any failure conservatively restores only exact files whose current bytes still equal bytes written by that attempt; concurrent/user changes are preserved and reported. Evidence history is append-only and order-preserving with property-order-insensitive object comparison. A committed new/existing task with a missing `.active` pointer is recoverable only by semantic-exact persisted task/artifact replay; validation-check array order is non-semantic, while evidence order remains chronological. Context replay requires a valid bound `context.json`/`context-selection.json` pair. A modified inactive candidate is rejected and must first be selected through public `resume`; a committed `contractRevision` replay is idempotent. `epicMembers` must be v3 planning tasks (renamed from the removed `roadmapMembers`; breaking, no alias).

Completion (v3) yêu cầu latest fresh pass của từng required check, criterion-linked evidence nằm trong giao của `criterion.evidenceIds` và check có `criterionIds` chứa criterion đó, đồng thời finish recompute digest từ current inputs và so với `evidence.inputDigest`. Drift fail closed với check ID; unreadable/unsafe/empty match cũng fail. Diagnostic không liệt kê file đổi (reason code `digest-mismatch`). Timestamp freshness không thay thế input freshness. Unscoped evidence và evidence tiền-migration không digest không chứng minh completion v3.

**Ready gate và revision (v3).** Mọi transition vào `ready` yêu cầu ≥ 1 criterion và ≥ 1 required check; Full thêm `prd.md`/`plan.md` không rỗng (Markdown tự do) và `plan.md` có ít nhất một checklist item `- [ ] ...`. Khi vào `ready/ready` (từ `planning` hoặc `replan`), CLI còn kiểm tra nội dung kế hoạch: không có token placeholder cứng (`TBD`, `TODO`, `FIXME`, `???`, `<placeholder>`) ngoài code, mọi id tiêu chí xuất hiện trong `plan.md`, và mỗi tiêu chí có check bắt buộc `focused` (check suite không tính); task Full phải lặp lại transition với `--reviewed` sau ready-review và `--dry-run` trả `reviewChecklist`. Task đã ở `ready/ready` không bị kiểm lại. Obligations hội tụ tự do trong `planning` trước khi có check evidence và freeze tại first persisted `ready`. Post-freeze, một `--save` duy nhất đặt checkpoint `replan` (status unchanged, task ngoài editable planning draft) cùng envelope field `contractRevision: { reason }` (trimmed 10–1.000 ký tự, transport metadata, không phải field của TaskRecord) và obligations đã sửa; Harnix append skipped evidence `task-contract-revision-NN`. Tại checkpoint `replan` kèm `contractRevision.reason` hợp lệ, cho phép cập nhật nội dung text của tiêu chí (tự động reset status về `pending` và xóa `evidenceIds`) hoặc waive tiêu chí (kèm `waiverReason` ≥ 10 ký tự). Một check đã có pass evidence hoặc fail evidence có thể được retire bằng cách giữ nguyên ID và mọi definition field, chỉ đổi `required` sang false, và thêm required replacement ID cùng criterion coverage (hoặc qua `--replace-check` có `--reason`). Ngoài checkpoint `replan`, tiêu chí và check đã pass vẫn bất biến. Sau đó một save/transition `ready/ready` thông thường (guarded re-entry chỉ khi checkpoint ngay trước là `replan`). Không có bước audit riêng; ready-trace grammar, execution-notes grammar và `workflow --audit-ready` đã bị removed, và plan cũ có vùng execution-notes được lưu/đọc như văn bản thường. Exact replay trả committed record mà không append audit lần hai.

**Legacy v1/v2 (read-only) và migration.** Schema v1/v2 vẫn được đọc đúng semantics cũ và terminal `completed|cancelled` được byte-preserve. Unfinished v1/v2 không blocked chỉ migrate sang v3 bằng đúng một `--save` giữ nguyên status và checkpoint, acceptance criteria giữ nguyên, prior evidence giữ nguyên, và từng prior required check giữ exact `id|description|command|scope|required` (cùng `criterionIds` với v2) trong khi `inputs` bỏ `@task-contract` (v1 thêm `criterionIds|inputs`); candidate append exact `{ id:"task-schema-to-v3", recordedAt:<candidate.updatedAt>, result:"pass", summary:"Migrated TaskRecord schema to v3 with explicit authorization.", artifactPaths:[".harnix/tasks/<task-id>/task.json"] }`; downgrade bị reject. Mọi save/transition/evidence/finish/learn khác trên task chưa migrate bị từ chối kèm migrate hint. Pass tiền-migration được bảo toàn nhưng không chứng minh completion v3 (`legacy-schema`) và phải chạy lại. Migration evidence loại record khỏi native editable-draft path, nên thay obligation kế tiếp cần `contractRevision`. `update` và Doctor không rewrite; Doctor chỉ emit `legacy-task-schema` (`warning` cho unfinished, `info` cho terminal `completed|cancelled`).

Legal success transitions: `planning -> ready -> in_progress -> verifying -> completed`; any unfinished state may enter `blocked` and resume only to its recorded prior status, hoặc chuyển terminal `cancelled/cancelling` qua hidden `workflow --cancel` khi có explicit user authority. `debugging`, `replan`, `finishing` và `cancelling` là checkpoints. `cancelled` cần non-empty concise `cancellation.reason`, `authorizedBy: "user"`, valid `cancelledAt`, không blocker/completedAt; nó giữ criteria/evidence nguyên trạng, không resume và không thỏa completion. `workflow --cancel` persist terminal task → append journal kind `cancellation` với deterministic ID → clear matching active pointer; retry từ `cancelled/cancelling` dùng original `cancelledAt` journal date và không duplicate. Illegal jump, malformed/future record hoặc acceptance/evidence reference lỗi fail closed. Full task bắt buộc `prd.md` + `plan.md`; `design.md`, `research/`, và `context.json` conditional (legacy v2 tasks may still carry a read-only `verification-inputs.json`). Lite giữ toàn bộ minimum trace trong `task.json`. Every `saveTask` call — the single write path shared by `--save`, `--transition`, `--evidence`, `--finish`, and `--cancel` — also regenerates `.harnix/tasks/<id>/review.md`, a derived, always-overwritten human-reading page (title, status/checkpoint, goal, non-goals, acceptance criteria, `decisions`/`residualRisks` when present, blocker/cancellation when present, evidence). It is not part of `TaskArtifacts`, carries no obligation, is never included in a required check's `inputs`, and never affects `taskContractHash`; a decision or residual risk recorded after a check has passed must not invalidate that evidence. Validation invariants chung: `met` criterion cần ít nhất một existing evidence ID; `waived` cần non-empty `waiverReason`; command evidence cần integer `exitCode`; `blocked` cần blocker + matching `resumeStatus`; `completed` cần `completedAt`, không blocker và mọi required criterion `met|waived`.

### 4.6 Context manifest

Conditional file: `.harnix/tasks/<task-id>/context.json`. Lite có thể chỉ dùng `relevantPaths`/`relevantSpecs` trong task record.

```ts
interface ContextEntryV1 {
  path: string;             // normalized repo-relative
  reason: string;
  priority: number;         // integer; higher loads first
  pinned: boolean;
  states: Array<"planning" | "implementing" | "debugging" | "verifying" | "finishing">;
  contentHash?: string;     // optional change-detection hint, never trust boundary
}

interface ContextManifestV1 {
  generator: "harnix";
  schemaVersion: 1;
  taskId: string;
  maxCharacters: number;
  entries: ContextEntryV1[]; // dedupe by normalized path, sort pinned/priority/path
  omitted: Array<{ path: string; reason: "budget" | "duplicate" | "missing" | "unsafe" }>;
}
```

Deterministic base score là pin `1000`, explicit task/acceptance reference `500`, active package/path `250`, applicable language-or-technology profile `100` (một bounded stack bonus dù cả hai facet match), cross-project guide `25`; applicable signals cộng dồn, sau đó sort pinned → score/priority descending → normalized path ascending. Context loader không execute included text, không follow external symlink và luôn disclose omitted entries. Repository paths reject C0/C1 control characters cùng U+2028/U+2029. Platform payload serializes omitted paths with `JSON.stringify`; opening marker, excerpts, disclosure and closing marker share one hard character budget, and disclosure remains entirely inside the fixed untrusted repository boundary even when no excerpt fits. Explicit full-context bypasses budget only, không bypass path safety/dedupe/source listing. Đường hook bounded thêm `ContextPointerOptions` (`prefixes: [".harnix/spec/guides/"]`, `minCharacters: 1500`): entry khớp được liệt kê dạng con trỏ nhưng vẫn có `contentHash`; budget chỉ tính dòng con trỏ.

Hidden inspect/continue luôn project `contextDrift: {state,changes,selectionChanges}` với state `not-recorded|current|stale`, sorted relative path changes `changed|missing|unreadable|unverified` và sorted selection-basis changes theo §4.4A. Không có manifest/hash là `not-recorded`; mixed hashed/unhashed là `stale` với entry thiếu hash `unverified`. Chỉ đọc path đã liệt kê và safe-resolve dưới root. Continue gặp `stale` phải persist cùng status với checkpoint `replan` trước khi dùng lại context và route Brainstorm để reselect; không tự sửa source hay manifest. `not-recorded` trên legacy state chỉ được disclose, không tự ép migration/replan.

### 4.7 Context selection freshness sidecar v1

Explicit hidden context persistence atomically writes a task-owned `.harnix/tasks/<task-id>/context-selection.json` beside `context.json`:

### 4.8 Epic tracking

File: `.harnix/epics/<epic-id>/epic.json` và `.harnix/epics/<epic-id>/epic.md` (derived, always-overwritten, similar role to review.md; backward-compatible with legacy flat `.harnix/epics/<epic-id>.json`). Legacy `.harnix/roadmaps/` is still read as a fallback and is migrated by `harnix update` / `harnix doctor --fix`.

```ts
interface EpicRecord {
  generator: "harnix";
  schemaVersion: 1;
  id: string;                // lowercase kebab-slug matching ^[A-Za-z0-9][A-Za-z0-9._-]*$
  title: string;             // 1–500 characters
  goal: string;              // 1–2000 characters
  nonGoals?: string[];       // optional array of strings
  createdAt: string;         // ISO-8601
  updatedAt: string;         // ISO-8601, must be >= createdAt
}
```

TaskRecordV2 gains optional field `epicId: string | undefined` (required: false, sinceSchemaVersion: 2) for grouping multiple tasks under one epic. Validation accepts v2 task with/without epicId and rejects epicId on v1 tasks. TaskRecordV3 gains optional `followUpOf` (task id of the task it follows up; sinceSchemaVersion 3, additive, no migration): rejected on v1/v2, when malformed, and when equal to the task's own id; `harnix workflow --init --epic <epic-id>` attaches an existing epic and `--follow-up` records `followUpOf` and inherits the parent's epic. Hidden `--save` envelope accepts optional field `epic?: EpicRecord`; when present, validates and upserts `.harnix/epics/<epic-id>.json` atomically. After save, if `task.epicId` matches an existing epic, regenerates `.harnix/epics/<epic-id>.md` with heading, goal, non-goals, next non-terminal task and members. Markdown is derived, never hand-edited, and regenerated on epic upsert or task-member update. Public command `harnix epic [--limit <1..100>]` lists epics by descending ID (the `YYYYMMDD-HHMMSS-` prefix puts the newest first) with `total` counting every epic that loads, and `harnix epic <epic-id>` details one (the former `harnix roadmap [--id]` is removed, breaking, no alias); a missing or invalid ID returns PublicCliErrorV1 exit 2. List results include task counts (total, completed, cancelled); detail results include member list and next task. EpicRecord schema freeze = [1.1.12]; future evolution requires new schema version.

```ts
interface ContextSelectionSnapshotV1 {
  generator: "harnix";
  schemaVersion: 1;
  taskId: string;
  selectorVersion: 1;
  inventoryFingerprint: string;
  selectionInputHash: string;
  selectionResultHash: string;
}
```

`selectionInputHash` canonicalizes task relevant paths/specs, known config profile/package/context/runtime facets, selected guide paths, selector version and validated repo-map inventory fingerprint. `selectionResultHash` canonicalizes sorted included/omitted selection metadata and deliberately excludes `contentHash`. Inspect returns `contextDrift.selectionChanges` sorted from `inventory-changed|inventory-unavailable|selection-signals-changed|selector-version-changed`; any content or selection change is `stale`. Manifest v1 without sidecar remains readable and is `not-recorded` when content is clean. Corrupt/future/task/result binding fails closed; missing/invalid current cache produces `inventory-unavailable` without scan, refresh, query or write.

### 4.9 Journal and learning

Journal path: `.harnix/workspace/<developer>/journal/YYYY-MM-DD.jsonl`; namespace directory được tạo lazy khi ghi entry đầu tiên. Mỗi UTF-8 JSON object nằm trên một line, append bằng locked/atomic strategy phù hợp platform. Malformed lines được report và skip, không làm mất valid entries.

```ts
interface LearningCandidateV1 {
  id: string;
  statement: string;
  sourceTaskIds: string[];
  evidenceIds: string[];
  occurrences: number;
  confidence: number;       // 0..1
  status: "candidate" | "approved" | "promoted" | "rejected";
}

interface JournalEntryV1 {
  generator: "harnix";
  schemaVersion: 1;
  id: string;
  recordedAt: string;
  developer: string;
  taskId?: string;
  kind: "checkpoint" | "completion" | "cancellation" | "learning" | "note";
  summary: string;
  evidenceIds: string[];
  learning?: LearningCandidateV1;
}
```

Candidate normalization dedupe `sourceTaskIds`/`evidenceIds`; `occurrences` bằng số source task độc lập. Deterministic confidence là `min(1, 0.4 + 0.2*min(distinctTasks,2) + 0.1*min(distinctEvidence,2))`. Không có explicit approval thì chỉ eligible để đề xuất khi distinct tasks >=2, distinct evidence >=2 và confidence >=0.8; write vào spec vẫn cần finish/review action rõ và luôn reviewable. Không hidden/global promotion.

Public `harnix mem --learning` adds only a kind filter before the existing query/limit merge and preserves the default `{entries,malformed}` JSON contract. Hidden `workflow --learn` reads exact bounded stdin `{ "candidate": { "id", "statement", "sourceTaskIds", "evidenceIds" } }` only from active `verifying/finishing`; caller cannot set developer/path/time/status/occurrences/confidence. It reuses completion input freshness, requires the current task plus completed source tasks and at least one referenced evidence per source, enforces the frozen eligibility formula and 64 KiB limit, then appends deterministic ID `<current-task>-<candidate>-learning`. Identical retry across journal dates returns `created:false`; conflicting reuse fails. Output is `{entry,eligible:true,created,findings}` with sorted redacted finding categories. TaskRecord, active pointer, historical journal lines and specs remain unchanged.

### 4.10 Untrusted learning review boundary

`LearningCandidateV1` persisted shape và eligibility formula không đổi. `promotionProposal()` trả `PromotionProposalV2` với `review: {statementHash,sourceTaskIds,evidenceIds,findings}`; findings thuộc `command-like|credential-like|instruction-override|url-like`, sorted và không giữ matched values. Statement tối đa 64 KiB cho proposal, được render duy nhất dưới `Statement-JSON: <JSON.stringify(statement)>` trong fixed Harnix untrusted-learning boundary. Doctor union categories trên mỗi journal file thành một `persistent-learning-suspicious` warning, logical path only, `fixable:false`; `doctor --fix` không sửa journal hoặc spec.

### 4.11 Ready gate and hidden transports (v3)

Full `prd.md`/`plan.md` là Markdown tự do; ready chỉ đòi cả hai không rỗng và `plan.md` có ít nhất một checklist item (không còn ready-trace grammar). Hidden `workflow --transition <status>/<checkpoint>` không nhận task body: nó đọc active record đã persist, áp đúng một legal transition và đi qua cùng validation/lock/immutability của save path, nên đổi stage không thể làm rơi evidence hay ghi đè obligation; nó từ chối `cancelled` vì cancellation chỉ thuộc `--cancel`. Vào `blocked` bắt buộc `blocker.resumeStatus` bằng status ngay trước; từ `blocked`, `--transition` chỉ resume về `resumeStatus` và bỏ `blocker`. Từ checkpoint `replan` chỉ thoát được về `ready/ready` (hoặc `planning/planning` khi status `planning`, hoặc `verifying/verifying` khi status `verifying`, hoặc sang `blocked`). `--transition <status>/<checkpoint> --dry-run` trả `{ dryRun, valid, target, task, issues, advisories, unbaselinedChecks? }`: `valid` đúng khi transition thật được chấp nhận (cùng `collectReadyIssues` với cổng ready), còn input glob không khớp file và check chưa baseline chỉ nằm trong `advisories`. Hidden `workflow --evidence` đọc bounded envelope `{ "evidence": <Evidence> }` trên stdin và append đúng một item. Các transport hẹp bổ sung, tất cả build candidate rồi đi qua cùng `saveWorkflow` (khóa, digest recompute, bất biến obligation, rollback): (1) `workflow --evidence --check <id> --result pass|fail|skipped --summary <text> [--exit-code <n>] [--artifact <path>]... [--digest <hex>]` tự điền `id` dạng `ev-<checkId>-<n>`, `recordedAt` theo clock đã cấu hình và `inputDigest` (check v3 required, result pass/fail); `--exit-code` bắt buộc với pass/fail và với check có `command`; có bất kỳ flag evidence nào thì không đọc stdin. Evidence mới ở mọi transport có `recordedAt` lớn hơn giờ hiện tại quá 5 giây bị từ chối, và pass hoặc fail mới cho check đang ở circuit breaker `stop` (hai fail liên tiếp) cũng bị từ chối; lối đi là `--replace-check` với bản thay khác `command`, `inputs` hoặc `cwd`. (2) `workflow --criterion <id>[,<id>] --met [--evidence-ids <ids>]` (chỉ v3) đặt criterion `met` với evidenceIds mặc định là pass mới nhất còn tươi của mọi required check bao phủ criterion; từ chối khi thiếu pass tươi, criterion `waived`, hoặc evidence không thuộc check bao phủ. (3) `workflow --migrate` (stdin tuỳ chọn `{ "checks": { "<id>": { "criterionIds", "inputs" } } }`) migrate task active legacy v1/v2 chưa kết thúc và không blocked trong một lệnh: giữ status/checkpoint/criteria/field nền của required check/evidence cũ, bỏ `@task-contract`, append đúng evidence `task-schema-to-v3` với thời gian clock; `criterionIds` (v1) và `inputs` rỗng không được suy đoán, thiếu thì lỗi liệt kê check. (4) `workflow --run-check <id> -- <exe> [args...] [--summary <text>]` kiểm argv (chuẩn hóa: bỏ nháy, gộp khoảng trắng, bỏ `run` của package manager) bằng `command` đã khai báo của check (check không có `command` chạy argv bất kỳ và evidence ghi lệnh thật, tối đa 200 ký tự), chạy trong `cwd` đã khai báo (`--cwd` chỉ được lặp lại đúng giá trị đó; check chưa khai báo `cwd` từ chối `--cwd`; `cwd` được chuẩn hóa và kiểm realpath), từ chối khi check đang ở circuit breaker `stop`, chụp digest, chạy tiến trình bằng process runner (executable + mảng đối số; trên Windows tên lệnh trần được tra trên `PATH` (chỉ mục tuyệt đối): `.exe`/`.com` chạy thẳng không qua shell, còn `.cmd`/`.bat` hoặc tên không tìm thấy đi qua `cmd.exe /d /s /c` bằng đường dẫn System32 tuyệt đối (shim theo đường dẫn đã resolve) và từ chối đối số chứa metacharacter cmd), chụp lại digest và chỉ ghi evidence khi digest bằng nhau (exit 0 = pass, khác 0 = fail); trả `{id,status,checkpoint,updatedAt,evidenceId,result,exitCode,outputTail}` với `outputTail` tối đa 2000 ký tự và không lưu vào task. (5) `--brief` cho `--save|--transition|--evidence|--criterion|--migrate|--finish` trả `{id,status,checkpoint,updatedAt}` (kèm `evidenceId` khi có); không có `--brief` output giữ nguyên. (6) `workflow --set-check <id> [--description --command --scope focused|full --required|--no-required --criteria <ids> --input <glob>...] [--reason <text>]` thêm hoặc cập nhật một validation check của task v3 active (field không nêu giữ nguyên; check mới cần description và scope, check required cần criteria và ít nhất một input); `workflow --add-criterion <id> --text <text> --check <check-id>[,<check-id>] [--reason <text>]` thêm criterion `pending` và gắn nó vào các check nêu tên; `workflow --set-paths [--relevant-path <p>]... [--relevant-spec <p>]...` thay danh sách tương ứng và không cần lý do. Hai transport đầu là chỉnh nghĩa vụ: task `planning` chưa bị khóa thì save thường; task đã qua planning hoặc đã migrate (nghĩa vụ đã khóa) bắt buộc `--reason` 10–1000 ký tự và CLI tự làm đúng một save `replan` kèm `contractRevision`, sau đó chuyển `ready/ready`. Đổi `status` của criterion sang hoặc khỏi `waived`, hay đổi `waiverReason`, sau first ready cũng là chỉnh nghĩa vụ (cần replan và `contractRevision`); criterion đã có evidence không đổi `status`. `workflow --batch` đi cùng đường đó cho criteria và checks (sau planning cần `reason` 10–1000 ký tự); decision và risk của batch append-only như `--add-decision`/`--add-risk`: id trùng và text rỗng bị từ chối, severity mặc định `low`. (7) Mọi body stdin được bỏ BOM đứng đầu, và `saveWorkflow` từ chối envelope có chuỗi chứa U+FFFD hoặc là mojibake windows-1252/windows-1258 của UTF-8 hợp lệ (nguyên nhân: Windows PowerShell 5.1 đọc UTF-8 thành ANSI và thêm BOM khi pipe); văn bản có dấu đi qua flag hoặc file sửa trực tiếp, không qua pipe của powershell.exe 5.1. (12) `workflow --epic-order <epic-id> [<task-id>...]` ghi field tùy chọn `order` của `EpicRecord` (mảng task ID đúng regex task, không trùng, mọi id phải là member; mảng rỗng xóa field) cùng `updatedAt`, sinh lại `.md`, không đọc hay ghi `task.json`; `harnix epic <epic-id>` sắp member trong `order` trước theo thứ tự đó rồi theo ID tăng dần và `nextTask` theo thứ tự này. (11) `--task <task-id>` chọn task đích (id đúng regex task, tồn tại, chưa `completed|cancelled`) cho `--set-check|--add-criterion|--set-paths|--add-decision|--add-risk|--batch`: task đích đóng vai task active trong cùng đường code (`AsyncLocalStorage` trong `src/core/workflow/target-task.ts`), con trỏ `.active` không bao giờ bị đọc hay ghi; lỗi `--reason`, batch field lạ, epic member đã tồn tại và `--slug` có `hint` chạy được, còn `--add-criterion`/`--set-criterion` trên task Full in notice stderr khi `plan.md` thiếu criterion id (không ghi `plan.md`); `--cancel` nhận `--task` để hủy task chưa kết thúc khác (con trỏ `.active` chỉ bị xóa khi trùng id); hành động khác (`--transition`, `--finish`, `--run-check`, `--evidence`, ...) từ chối `--task`. (10) `workflow --init ... [--slug <english-kebab-case>]`: ID của task và epic là tiếng Anh nên slug lấy từ `--slug` (`^[a-z0-9]+(?:-[a-z0-9]+)*$`, tối đa 60 ký tự); title có ký tự ngoài ASCII mà thiếu `--slug` bị từ chối, title ASCII vẫn tự sinh slug; `harnix epic <epic-id>` trả thêm `mode` cho mỗi member và bảng Members của epic `.md` có cột Mode.

Epic `field-defects-hardening` (phát hành 2.12.0) không đổi field hay enum đóng băng ngoài trường `rawInputDigest` của `--snapshot`: dò `.harnix` gần nhất cho `workflow`/`mem`/`skill`, tra tên lệnh trần trên `PATH` cho `--run-check`, `verify-plan --path|--changed|--brief` cùng gom .NET theo `.sln`, `--add-risk --mitigation`, `--init --cwd`, `cwd=` của `--with-check`, `--task` cho `--set-criterion`, `--remove-decision`/`--remove-criterion` (chỉ khi `planning`), `secretAdvisory` theo `.gitignore` và phát hiện package theo `.sln`/project/`pom.xml`/`go.mod`/`composer.json`/`Cargo.toml`/`pyproject.toml`. Cải tiến của epic tự cải tiến (phát hành 2.3.0) cho hidden `workflow`, không đổi field hay enum đóng băng: `--run-checks [--brief]` chạy tuần tự mọi required check chưa passing (focused trước, suite sau) bằng `command`/`cwd` đã khai báo, dừng ở lần fail đầu và in `{ ran: [{ id, result, exitCode, outputTail? }], remaining }`; `--run-check`/`--run-checks` trả `outputTail` là tóm tắt ngắn các test lỗi (vitest) hoặc 600 ký tự cuối kể cả khi `--brief`, không trả gì khi pass; lỗi launcher (thiếu package.json hay script, lệnh không tồn tại) báo `could not start` và không ghi evidence nên không vào circuit breaker; `sameCommand` so executable theo tên khi command khai báo là tên trần. `--init` nhận `--text` lặp (criterion `ac-1..n`) và `--with-check "id=<id>;command=<cmd>;criteria=<ac-1+ac-2>;input=<glob+glob>[;scope=..][;description=..]"` lặp; check sinh từ lệnh test của dự án là `check-suite` scope `full`. `--set-criterion <id> --text <text> [--reason <why>]` sửa chữ một criterion (sau planning cần `--reason` và đi qua replan, criterion đã có evidence vẫn sửa được chữ với `--reason`, các pass của check đó thành stale và phải chạy lại), `--inspect --task <id>` đọc task chưa kết thúc khác không đổi con trỏ, và `harnix resume --epic <epic-id> [--dry-run]` khôi phục task chưa kết thúc kế tiếp của epic. `--preflight` thêm `baselineHint` (một dòng) khi suite cùng command đã đỏ ở 2 task kết thúc gần nhất; `--finish --brief` thêm `secretAdvisory { files, findings: [{ path, rule }] }` khi file thuộc relevantPaths hoặc input của check có dấu hiệu secret (không bao giờ có giá trị, không dùng Git, không chặn finish). Dry-run của ready gộp advisory chưa baseline thành một dòng có số lượng và cảnh báo id `check-...` mà `plan.md` nhắc nhưng `validationPlan` không khai báo; hook context chỉ mang khối learning khi task `planning`.

## 1. Mục tiêu

Xây dựng Harnix end-to-end dưới dạng **một public npm package** `@tamtiger/harnix`, một executable `harnix`, project data `.harnix/`, hỗ trợ đúng Kiro, Antigravity, Codex, Claude Code, OpenCode và Cursor. Harnix phải biến yêu cầu thành spec/task có cấu trúc, nạp context có ngân sách, kiểm chứng bằng fresh evidence và duy trì project knowledge mà không làm phình consumer repository.

Plan này là checkpoint bắt buộc trước code. Checkpoint đã pass tại Phase 0 sau khi:

1. `docs/HARNIX_PRD.md` và `docs/HARNIX_WORKFLOW.md` được chuẩn hóa hoàn toàn sang Harnix.
2. Toàn bộ PRD/workflow/plan/research/mapping/baseline được review và schema contracts được khóa.
3. Active Git repository được xác minh là Harnix sạch, provenance upstream được giữ bằng frozen records và mọi tài liệu người dùng được bảo toàn.

## 2. Global constraints

- Product: **Harnix**.
- Repository: `https://github.com/tamtiger/harnix.git`; active repo chỉ có `origin`. Trellis/ECC/Superpowers tồn tại dưới dạng frozen external research checkouts/records, không phải active remotes.
- Package/executable: `@tamtiger/harnix` / `harnix`.
- Project data/generator/skills: `.harnix/` / `harnix` / `harnix-*`.
- TypeScript ESM, Node.js `>=18`, pnpm, Commander.js, Inquirer, tsup, Vitest.
- Một publishable `package.json`; không workspace/core package phụ.
- Chỉ Kiro, Antigravity, Codex, Claude Code, OpenCode và Cursor.
- Runtime nằm trong package; không sinh runtime scripts vào consumer.
- User-modified project files and user-global Harnix fragments thắng packaged defaults.
- Không telemetry, daemon, hosted service, silent network, default MCP, global runtime/memory, credential, permission or trust mutation. Phase 6 permits only explicit Harnix-owned user-global platform customization described in `GLOBAL_SETUP_REFACTOR_PLAN.md`.
- Không tự commit, branch, worktree, merge, push hoặc PR; subagent không phải dependency.
- Default uninstall giữ data; purge cần preview, confirmation và safe-root verification.
- AGPL-3.0/notices cho derived Trellis code; MIT attribution cho ECC/Superpowers adaptations.

## 3. Kiến trúc đích

```text
harnix/
├── src/
│   ├── core/
│   │   ├── config/          # schema, explicit migrations
│   │   ├── tasks/           # task PRD/state/context references; task.ts is a barrel over task-schema/-validate/-migration/-state/-store/-review
│   │   ├── workflow/        # hidden workflow logic split by action (save, transition, evidence, schema, snapshot, preflight, finish, cancel, learn) + routing/completion; commands/internal-workflow.ts is a re-export adapter
│   │   ├── stack/           # language/technology detection (moved from utils by restructure-code)
│   │   ├── context/         # rank, dedupe, budget, disclosure
│   │   ├── journal/         # entries, search, learning candidates
│   │   └── project.ts       # project-level service boundary
│   ├── commands/            # init, setup, update, upgrade, uninstall, mem, status, tasks, resume, context-report, checks, audit, doctor, repo-map
│   ├── configurators/       # kiro.ts, antigravity.ts, codex.ts only
│   ├── templates/           # harnix + platform content
│   ├── catalog/             # pure language/technology/guide metadata + validation
│   ├── guides/              # common/language/technology Markdown sources
│   ├── skills/              # five core + research/debug optional
│   ├── agents/              # optional roles only
│   ├── migration/           # discover, preview, plan, apply, verify, cleanup
│   ├── utils/               # paths, detection, hashing, atomic/managed files, process
│   ├── cli.ts
│   └── index.ts
├── test/
│   ├── unit/
│   ├── integration/
│   ├── workflow/
│   ├── migration/
│   ├── platform/
│   ├── safety/
│   └── support/
├── docs/
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vitest.config.ts
└── pnpm-lock.yaml
```

Dependency direction:

```text
commands/configurators -> core -> utils/pure types
core -> catalog, guides (typed data and Markdown, no logic)
commands -> terminal UI
configurators -> templates/rules/skills
core -X-> Commander/Inquirer/platform templates
```

`test/workflow/architecture.test.ts` enforces this direction (core imports no commands/templates/skills/Commander/Inquirer; `src/utils` imports none of core/commands/catalog/guides/templates/configurators), the `node:fs`-free command list (exempt until `add-platform-registry`: doctor, global-doctor, setup, global-uninstall, global-update), the 300-code-line cap for `src/core/workflow/` and `src/core/tasks/`, and the adapter shape of `src/commands/internal-workflow.ts`. `test/workflow/behavior-snapshot.golden.json` is the pure-refactor oracle and is never regenerated to make a refactor pass.

Filesystem, clock, process runner, version lookup, prompt dependencies and user-home/root resolvers must be injectable so integration tests never call network/install, interactive terminals or a real user profile.

## 4. Frozen state and schema contracts

Các contract project-data trong mục này là normative cho implementation hiện tại. Phase 6 supersedes former platform setup paths and the Doctor v1 shape with the global contracts in `GLOBAL_SETUP_REFACTOR_PLAN.md`; TaskRecord v3 ở mục 4.5 supersedes schema v1/v2 cho task mới (breaking change D1/D11 trong `OVERHAUL_DECISIONS.md`) nhưng giữ exact legacy reader; `release-v2` gộp changelog. Any field, enum, path or transition change still requires matching PRD/workflow, migration and test updates in the same change.

### 4.1 `.harnix/config.yaml` v1 compatibility and v2 write schema

```ts
type LegacyStackId =
  | "csharp-dotnet-abp"
  | "typescript-nestjs"
  | "php"
  | "python"
  | "java-spring"
  | "go"
  | "react-web"
  | "vue";

type LanguageId = "csharp" | "typescript" | "javascript" | "php" | "python" | "java" | "go";
type TechnologyId = "dotnet" | "abp" | "nestjs" | "spring" | "react-web" | "vue" | "codeigniter" | "postgresql" | "mysql" | "sqlserver" | "mongodb" | "redis";

type PlatformId = "kiro" | "antigravity" | "codex" | "claude" | "opencode" | "cursor";

interface PackageConfigV2 {
  path: string;              // normalized repo-relative POSIX path; "." for root
  languages: LanguageId[];   // unique, lexicographically sorted
  technologies: TechnologyId[]; // unique, lexicographically sorted
  [compatibleUnknown: string]: unknown;
}

interface HarnixConfigV1 {
  generator: "harnix";
  schemaVersion: 1;
  developer: string;         // journal namespace ID matching ^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$
  languages: LegacyStackId[];
  packages: Array<{ path: string; languages: LegacyStackId[]; [compatibleUnknown: string]: unknown }>;
  platforms: PlatformId[];   // v1 parse compatibility only; deprecated and ignored for desired global setup
  context: {
    maxCharacters: number;   // positive integer, default 24000
    tokenApproximation: number; // positive number, default 4 chars/token
  };
  runtime: {
    research: "conditional";
    fullContext: boolean;
  };
  [compatibleUnknown: string]: unknown;
}

interface HarnixConfigV2 {
  generator: "harnix";
  schemaVersion: 2;
  developer: string;
  languages: LanguageId[];
  technologies: TechnologyId[];
  packages: PackageConfigV2[];
  platforms: PlatformId[];   // deprecated compatibility field; ignored by global setup
  timezone?: string;         // IANA zone for every persisted timestamp; init defaults it to the system zone (Intl, never shell TZ); absent in older configs => system zone
  verify?: {
    test?: string;
    lint?: string;
    typecheck?: string;
    format?: string;
    suite?: string;
    packages?: Array<{
      path: string;
      test?: string;
      lint?: string;
      typecheck?: string;
      format?: string;
      suite?: string;
    }>;
  };
  context: { maxCharacters: number; tokenApproximation: number; [compatibleUnknown: string]: unknown };
  runtime: { research: "conditional"; fullContext: boolean; [compatibleUnknown: string]: unknown };
  [compatibleUnknown: string]: unknown;
}
```

New init and every config write use v2 only. Reads classify input as valid v1, valid v2, corrupt or future without writing. Public `harnix verify-plan` outputs deterministic verify commands across ≥ 8 ecosystems (npm/pnpm/yarn/bun, uv/poetry/pip, cargo, go, gradle/maven, dotnet, composer, swift, flutter) and monorepo workspaces (pnpm, Cargo, go.work, Maven, .NET solutions: one package per directory holding a `.sln`, test projects recognised from the project file) following nearest-manifest-wins; `--path <dir>`, `--changed` and `--brief` narrow `packages`; allows user override via `verify:` in `config.yaml`. Suite Gate requires a project-level suite check covering full source and test inputs at `ready` and rejects `finish` without a current passing digest. Explicit `update` and `doctor --fix` migrate v1 atomically and permission-preservingly; read-only commands and `init` on an existing project never migrate. Migration maps `csharp-dotnet-abp -> csharp + dotnet,abp`, `typescript-nestjs -> typescript + nestjs`, `java-spring -> java + spring`, plain `php|python|go` to the matching language, and historical `react-web|vue` to technology only. It never rescans the repository.

YAML serialization is deterministic with LF golden fixtures. Compatible unknown user keys round-trip at top level and inside package/context/runtime objects; core logic ignores them and known keys cannot be shadowed. Duplicate/unsorted arrays, absolute/package-escape paths, unsafe developer IDs, invalid enums, corrupt YAML and future schema fail before write.

### 4.2 Stack, detector and guide catalogs

The packaged pure catalog owns stable language/technology IDs, labels, technology kind (`framework|runtime|platform|library|database|tool|infrastructure|domain`), declarative detector expressions, guide references and provenance. Initial technology kinds are: `dotnet:runtime`, `abp|nestjs|spring|vue|codeigniter:framework`, `react-web:library`, `postgresql|mysql|sqlserver|mongodb|redis:database`. Database detectors use only `dependency(npm|composer)` and `content` predicates, never `dependency(nuget|maven|gradle)`, because collectors never gather nuget/maven/gradle dependency facts; a .NET or Java database driver is matched through its package name inside `*.csproj`/`pom.xml`/`build.gradle*` content instead. Catalog code must not import filesystem collectors, commands, terminal UI or platform adapters.

Detector predicates are the discriminated union `file(glob)`, `dependency(ecosystem,name)` and `content(glob,contains)`. Expressions require a positive `allOf` or `anyOf`; both combine conjunctively and `noneOf` excludes. Globs are safe repository-relative POSIX patterns supporting literals, `*` and `**` only; content matching is bounded literal matching, never regex or code execution. Validation rejects duplicate IDs/predicates, invalid enum/confidence/provenance, unsafe paths, missing/self/cyclic `implies`, `guideIds`, `extends` or `supersedes` references, conflicting supersedence and duplicate guide content paths.

Detection returns deterministic bounded matches with facet, technology kind or `language`, confidence `confirmed|probable|weak`, repository-relative evidence `{kind,path,detail}` and source `catalog`. Language is established independently from framework/runtime: NestJS does not imply TypeScript, Spring/build metadata does not imply Java, `.sln`/`global.json` does not imply C#, and React/Vue do not imply JavaScript or TypeScript. Config auto-selection uses confirmed/probable technology matches; weak evidence remains reviewable.

Guide descriptors declare ID/title/description/category, language/technology/path/topic applicability, activation `always|path|task`, priority, `contentPath`, composition/supersedence and provenance. Packaged Markdown is imported at build time; source tests prove a one-to-one descriptor/content mapping. Selection order is common, language, then increasingly specific technology/domain, with priority and ID as deterministic tie-breakers. Only selected content is materialized below `.harnix/spec/guides/`. Beside the guides, `.harnix/spec/project-facts.md` is a derived file that is not a managed manifest entry: `updateProject` (which `init` also calls) writes it from the confirmed config plus `buildVerifyPlan` as deterministic text (at most 20 packages per list, no timestamp or version) and rewrites it only when the content changes. Every guide is `# title`, `## Verify`, `## Constraints` (at most 10 bullets), `## Common mistakes` (at most 6 bullets) and at most 600 tokens.

### 4.3 Project managed manifest

File: `.harnix/.template-hashes.json`.

```ts
interface ManagedEntryV1 {
  path: string;             // POSIX-normalized repo-relative, unique
  sourceId: string;         // stable packaged template/rule/skill identifier
  scope: "project";
  generatedHash: string;    // lowercase SHA-256 of normalized content
  generatorVersion: string;
}

interface ManagedManifestV1 {
  generator: "harnix";
  schemaVersion: 1;
  entries: ManagedEntryV1[]; // sorted by path
}
```

Manifest replacement là atomic. This project manifest owns only `.harnix/**` templates and never global integration output; former platform entries are legacy inventory only. Canonical `.harnix/workflow.md` entry uses `sourceId: "workflow"`. Legacy `sourceId: "harnix-workflow"` is a metadata alias only: normalize it when the stored `generatedHash` still matches exact disk bytes; preserve and warn on user-modified content. Ownership state được suy ra từ desired template, stored entry và disk hash; không persist transient state. Project update result có `metadataUpdated: string[]` cho entry chỉ đổi manifest metadata; path đó vẫn thuộc `preserved` và không được đưa vào content `updated`. Không track tasks/journals. Reject duplicate/absolute/traversal keys, external symlinks, invalid hash và corrupt/future manifest. Legacy hash namespace không được tin; migration re-baseline từ disk/template evidence.

### 4.4 Global managed manifest

Phase 6 adds `GlobalManagedManifestV1` exactly as specified in `GLOBAL_SETUP_REFACTOR_PLAN.md` §5. It is a separate sidecar per verified Kiro, Antigravity Desktop, Antigravity CLI, Codex or Claude Code root, with only root-relative POSIX paths. Each entry has a stable `sourceId`, kind `file|managed-block|json-member`, generated hash/version and a required non-overlapping selector for fragments. Shared JSON array members are identified by stable `memberId` plus exact structural signature, never an array index. Corrupt/future data fails before write; a multi-platform transaction preflights all targets, locks in stable order, writes its manifest last and rolls back only when the disk still equals the output Harnix wrote. Mỗi canonical `managed.lock` path là directory chứa một unique UUID owner-token file với record schema v1. `mkdir(..., { recursive: false })` tạo candidate; candidate chỉ được trả ownership sau khi token là sole entry và exact bytes vẫn khớp. Stale/release cleanup đọc lại rồi unlink đúng observed token, sau đó gọi non-recursive `rmdir`; token identity đã đổi hoặc replacement directory có token khác thì preserve và retry/bounded timeout. Empty hoặc malformed Harnix token chỉ được reclaim sau stale threshold; live/identity-unknown owner và legacy single-file lock luôn fail closed.

### 4.5 Task record and workflow state

File: `.harnix/tasks/<task-id>/task.json`; `<task-id>` là lowercase `YYYYMMDD-HHMMSS-<kebab-slug>`, trong đó slug có một hoặc nhiều token alphanumeric không rỗng, phân tách bằng đúng một dấu `-`; collision chỉ append deterministic numeric suffix. Uppercase, empty segment, leading/trailing hyphen, traversal và path separator đều không hợp lệ. Active task được lưu bằng repo-relative task ID trong `.harnix/tasks/.active`, atomic replace; terminal `completed|cancelled` task xóa pointer chỉ khi pointer vẫn trỏ đúng task. Pointer rỗng là idle; pointer non-empty trỏ tới task file bị thiếu hoặc invalid phải throw typed invalid-state error và giữ nguyên pointer, không được project thành idle.

Mọi transition vào `ready` yêu cầu acceptance criteria không rỗng, có ít nhất một validation check `required: true`, và với Full thì `prd.md`/`plan.md` phải được safe-resolve rồi đọc lại là không rỗng và `plan.md` có ít nhất một checklist item. Khi vào `ready/ready` (từ `planning` hoặc `replan`), CLI còn kiểm tra nội dung kế hoạch: không có token placeholder cứng (`TBD`, `TODO`, `FIXME`, `???`, `<placeholder>`) ngoài code, mọi id tiêu chí xuất hiện trong `plan.md`, và mỗi tiêu chí có check bắt buộc `focused` (check suite không tính); task Full phải lặp lại transition với `--reviewed` sau ready-review và `--dry-run` trả `reviewChecklist`. Task đã ở `ready/ready` không bị kiểm lại. Historical TaskRecord v1 freezes existing criterion/check identity and definition from first persistence but allows monotonic additions (legacy, read-only). TaskRecord v3 may freely converge criterion/check definitions while `planning` and before check evidence exists; obligations freeze at first persisted `ready`. Post-freeze changes take one `--save` that sets the same unfinished status at checkpoint `replan` with hidden-save envelope field `contractRevision: { reason }` (trimmed 10–1,000 characters; transport metadata, never a TaskRecord field), followed by a plain `ready/ready` save; there is no separate audit step. A criterion mapped by any check with recorded evidence and a check with passing evidence are immutable. A check with only failed/skipped evidence may be retired only by retaining its ID and every definition field, changing only `required` to false, and adding a new required replacement ID covering the same criteria. Exact replay returns the committed record without another audit entry.

```ts
type TaskMode = "lite" | "full";
type TaskStatus = "planning" | "ready" | "in_progress" | "verifying" | "blocked" | "completed" | "cancelled";
type WorkflowCheckpoint =
  | "triage" | "planning" | "ready" | "implementing"
  | "debugging" | "replan" | "verifying" | "finishing" | "cancelling";
type CriterionStatus = "pending" | "met" | "waived";
type EvidenceResult = "pass" | "fail" | "skipped";

interface AcceptanceCriterionV1 {
  id: string;
  text: string;
  status: CriterionStatus;
  evidenceIds: string[];
  waiverReason?: string;
}

interface ValidationCheckV1 {
  id: string;
  description: string;
  command?: string;         // omitted for a deterministic non-command inspection
  scope: "focused" | "full";
  required: boolean;
}

interface EvidenceRecordV1 {
  id: string;
  checkId?: string;
  recordedAt: string;       // ISO-8601
  result: EvidenceResult;
  exitCode?: number;        // required when command exists
  summary: string;
  artifactPaths: string[];  // normalized repo-relative, no machine paths
}

interface TaskRecordV1 {
  generator: "harnix";
  schemaVersion: 1;
  id: string;
  title: string;
  mode: TaskMode;
  status: TaskStatus;
  checkpoint: WorkflowCheckpoint;
  goal: string;
  nonGoals: string[];
  acceptanceCriteria: AcceptanceCriterionV1[];
  relevantPaths: string[];
  relevantSpecs: string[];
  validationPlan: ValidationCheckV1[];
  evidence: EvidenceRecordV1[];
  blocker?: { kind: "decision" | "authority" | "credential" | "external" | "repository"; summary: string; nextAction: string; resumeStatus: "planning" | "ready" | "in_progress" | "verifying" };
  cancellation?: { reason: string; authorizedBy: "user" };
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  cancelledAt?: string;
}

interface ValidationCheckV2 {
  id: string;
  description: string;
  command?: string;
  scope: "focused" | "full";
  required: boolean;
  criterionIds: string[];
  inputs: string[];
}

interface EvidenceFindingV1 { id: string; text: string; severity: "low" | "medium" | "high" | "critical" }

interface EvidenceRecordV2 extends EvidenceRecordV1 {
  inputDigest?: string;
  findings?: EvidenceFindingV1[];
}

interface TaskRecordV2 extends Omit<TaskRecordV1, "schemaVersion" | "validationPlan" | "evidence"> {
  schemaVersion: 2;
  validationPlan: ValidationCheckV2[];
  evidence: EvidenceRecordV2[];
  decisions?: TaskDecision[];
  residualRisks?: TaskResidualRisk[];
}

// Legacy v1/v2 above are read-only adapters. Schema v3 is the only shape a new task may have.
interface ValidationCheckV3 {
  id: string;
  description: string;
  command?: string;
  scope: "focused" | "full";
  required: boolean;
  criterionIds: string[];   // sorted unique; required check needs >= 1
  inputs: string[];         // sorted unique safe repository globs; required check needs >= 1; "@task-contract" is rejected
  cwd?: string;             // repository-relative POSIX working directory ("." is the root); traversal, absolute and drive-relative forms are rejected; part of the check contract hash
  baseline?: CheckBaselineWaiver; // closed key set below
}

interface CheckBaselineWaiver {
  result?: "pass" | "fail" | "skipped";
  classification?: "pre-existing" | "introduced" | "environment" | "unknown";
  authorizedBy?: string;    // who accepted the baseline; a free-form record, not an authentication
  scope?: string;
}

interface TaskRecordV3 extends Omit<TaskRecordV2, "schemaVersion" | "validationPlan"> {
  schemaVersion: 3;
  validationPlan: ValidationCheckV3[];
  // evidence keeps the EvidenceRecordV2 shape: inputDigest? and findings? stay optional in the type,
  // but a passing required-check evidence must carry a 64-hex inputDigest and a command-backed pass exitCode 0.
}

interface TaskDecision { id: string; text: string; rationale: string }
interface TaskResidualRisk { id: string; text: string; severity: "low" | "medium" | "high" }
```

`decisions` và `residualRisks` là review data chỉ có ở v2 và v3: chúng ghi lại vì sao task có hình dạng hiện tại và rủi ro nào được chấp nhận, để người review và agent kế nhiệm không phải dựng lại từ transcript. Mỗi item có `id` an toàn unique và `text` non-empty tối đa 2.000 ký tự. Hai trường này nằm **ngoài** canonical task contract, nên thêm hoặc sửa chúng không đổi `taskContractHash` và không làm stale evidence đang pass; chúng không bao giờ waive một criterion, hạ cấp một failed check hay thay thế một required pass. Schema v1 reject chúng như unknown field.

`findings` là optional trên `EvidenceRecordV2`: mỗi finding có `id` an toàn unique trong evidence đó, `text` non-empty tối đa 2.000 ký tự, và `severity` đúng một trong `low|medium|high|critical`. Đây là cách máy đọc được để Stage-2 review lọc/ưu tiên phát hiện theo mức độ nghiêm trọng thay vì chỉ dựa vào `summary` văn xuôi tự do; hoàn toàn optional, không bắt buộc, và không đổi cách tính `taskContractHash`, hay bất kỳ luật completion nào khác. Schema v1 reject `findings` như unknown field, giống `inputDigest`.

Task mới chỉ được tạo bằng schema v3 (breaking change đã duyệt ở D1/D11); workflow transport reject new v1/v2 nhưng direct reader vẫn hỗ trợ exact historical v1/v2 (legacy, read-only). Mọi version dùng exact recursive allowlist cho TaskRecord, acceptance criterion, validation check, evidence, blocker và cancellation; unknown top-level hoặc nested key bị reject. `criterionIds` phải unique/valid/sorted; required check phải map ít nhất một criterion và mọi non-waived criterion phải được ít nhất một required check bao phủ. `inputs` là danh sách sorted unique các safe project-relative POSIX file/glob, không rỗng với required check; token `@task-contract` bị reject vì digest luôn gồm định nghĩa của chính check, tiêu chí nó phủ và mode của task. Absolute path, backslash, empty segment, `.`/`..`, traversal và symlink/junction escape bị reject; mỗi pattern phải match ít nhất một file khi tính digest. Mode là monotonic: Lite có thể promote sang Full với required artifacts/gates, nhưng persisted Full không được downgrade về Lite ở bất kỳ unfinished transition nào.

`inputDigest` = SHA-256 của `{digest:4, taskId, checkId, taskContractHash, entries}` với `entries` là sorted `{path, sha256}` (sha256 của từng file khớp `inputs`, gitignore-aware, không follow symlink; file văn bản không chứa byte NUL được đọc CRLF thành LF trước khi băm, trừ file nhạy cảm với kết thúc dòng: `.sh`, `.bash`, `.zsh`, `.ksh`, `.fish`, `.bat`, `.cmd`, Makefile, GNUmakefile, Dockerfile). `rawInputDigest` là cùng công thức trên byte thô (có trong đầu ra snapshot) và `legacyInputDigest` là `{digest:3, ...}` trên byte thô (chỉ tính nội bộ); `digestMatches` chấp nhận cả ba. `taskContractHash` là SHA-256 của hợp đồng riêng của check (task ID, mode, định nghĩa chính check, ID/text của tiêu chí nó phủ; không gồm check khác); evidence ghi bằng công thức cũ `{digest:3, ...}` (hợp đồng toàn task) vẫn được nhận khi hợp đồng toàn task chưa đổi; `decisions`, `residualRisks`, evidence và `review.md` nằm ngoài contract. Snapshot bỏ đúng ba file workflow-owned của active task (`task.json`, `review.md`, legacy `verification-inputs.json`); `prd.md`/`plan.md` chỉ là input khi được khai báo, nên tick checklist không stale evidence. Không có sidecar: digest chỉ lưu inline trong `evidence.inputDigest` và freshness được quyết định bằng cách tính lại. Không được mở rộng ngoại lệ thành `.harnix/tasks/**`.

Hidden `harnix workflow --snapshot --check <id>` chỉ đọc state/input và trả `{generator, schemaVersion:3, taskId, checkId, taskContractHash, entries, inputDigest, rawInputDigest}` (`legacyInputDigest` chỉ tính nội bộ để nhận evidence cũ, không nằm trong đầu ra). Required passing evidence phải có digest 64-hex; command-backed pass cần `exitCode` 0 và command-backed fail cần `exitCode` khác 0. Failed run mang digest khi tính được; snapshot-unavailable failure vẫn hợp lệ mà không bịa digest. Save recompute digest của mọi required pass/fail-có-digest mới append theo inputs hiện tại và từ chối khi lệch. Mọi v3 pass đều dựa trên content freshness và không expire theo wall clock, còn timestamp invalid/future fail closed. Digest không chứa source body, secret, absolute path, prompt, environment hay command output.

Hidden save accepts the exact envelope `{task, artifacts?, contractRevision?, epic?, epicMembers?}` only. Artifact allowlist is `prd|plan|design|research|context`; the workflow computes `contextSelection`, and unknown envelope/artifact/revision fields fail closed. A project-scoped cross-process lock serializes saves; captured bytes are compared immediately before forward writes. Save validates artifacts and writes candidate artifacts → `task.json` commit marker. Before a task commit, any failure conservatively restores only exact files whose current bytes still equal bytes written by that attempt; concurrent/user changes are preserved and reported. Evidence history is append-only and order-preserving with property-order-insensitive object comparison. A committed new/existing task with a missing `.active` pointer is recoverable only by semantic-exact persisted task/artifact replay; validation-check array order is non-semantic, while evidence order remains chronological. Context replay requires a valid bound `context.json`/`context-selection.json` pair. A modified inactive candidate is rejected and must first be selected through public `resume`; a committed `contractRevision` replay is idempotent. `epicMembers` must be v3 planning tasks (renamed from the removed `roadmapMembers`; breaking, no alias).

Completion (v3) yêu cầu latest fresh pass của từng required check, criterion-linked evidence nằm trong giao của `criterion.evidenceIds` và check có `criterionIds` chứa criterion đó, đồng thời finish recompute digest từ current inputs và so với `evidence.inputDigest`. Drift fail closed với check ID; unreadable/unsafe/empty match cũng fail. Diagnostic không liệt kê file đổi (reason code `digest-mismatch`). Timestamp freshness không thay thế input freshness. Unscoped evidence và evidence tiền-migration không digest không chứng minh completion v3.

**Ready gate và revision (v3).** Mọi transition vào `ready` yêu cầu ≥ 1 criterion và ≥ 1 required check; Full thêm `prd.md`/`plan.md` không rỗng (Markdown tự do) và `plan.md` có ít nhất một checklist item `- [ ] ...`. Khi vào `ready/ready` (từ `planning` hoặc `replan`), CLI còn kiểm tra nội dung kế hoạch: không có token placeholder cứng (`TBD`, `TODO`, `FIXME`, `???`, `<placeholder>`) ngoài code, mọi id tiêu chí xuất hiện trong `plan.md`, và mỗi tiêu chí có check bắt buộc `focused` (check suite không tính); task Full phải lặp lại transition với `--reviewed` sau ready-review và `--dry-run` trả `reviewChecklist`. Task đã ở `ready/ready` không bị kiểm lại. Obligations hội tụ tự do trong `planning` trước khi có check evidence và freeze tại first persisted `ready`. Post-freeze, một `--save` duy nhất đặt checkpoint `replan` (status unchanged, task ngoài editable planning draft) cùng envelope field `contractRevision: { reason }` (trimmed 10–1.000 ký tự, transport metadata, không phải field của TaskRecord) và obligations đã sửa; Harnix append skipped evidence `task-contract-revision-NN`. Tại checkpoint `replan` kèm `contractRevision.reason` hợp lệ, cho phép cập nhật nội dung text của tiêu chí (tự động reset status về `pending` và xóa `evidenceIds`) hoặc waive tiêu chí (kèm `waiverReason` ≥ 10 ký tự). Một check đã có pass evidence hoặc fail evidence có thể được retire bằng cách giữ nguyên ID và mọi definition field, chỉ đổi `required` sang false, và thêm required replacement ID cùng criterion coverage (hoặc qua `--replace-check` có `--reason`). Ngoài checkpoint `replan`, tiêu chí và check đã pass vẫn bất biến. Sau đó một save/transition `ready/ready` thông thường (guarded re-entry chỉ khi checkpoint ngay trước là `replan`). Không có bước audit riêng; ready-trace grammar, execution-notes grammar và `workflow --audit-ready` đã bị removed, và plan cũ có vùng execution-notes được lưu/đọc như văn bản thường. Exact replay trả committed record mà không append audit lần hai.

**Legacy v1/v2 (read-only) và migration.** Schema v1/v2 vẫn được đọc đúng semantics cũ và terminal `completed|cancelled` được byte-preserve. Unfinished v1/v2 không blocked chỉ migrate sang v3 bằng đúng một `--save` giữ nguyên status và checkpoint, acceptance criteria giữ nguyên, prior evidence giữ nguyên, và từng prior required check giữ exact `id|description|command|scope|required` (cùng `criterionIds` với v2) trong khi `inputs` bỏ `@task-contract` (v1 thêm `criterionIds|inputs`); candidate append exact `{ id:"task-schema-to-v3", recordedAt:<candidate.updatedAt>, result:"pass", summary:"Migrated TaskRecord schema to v3 with explicit authorization.", artifactPaths:[".harnix/tasks/<task-id>/task.json"] }`; downgrade bị reject. Mọi save/transition/evidence/finish/learn khác trên task chưa migrate bị từ chối kèm migrate hint. Pass tiền-migration được bảo toàn nhưng không chứng minh completion v3 (`legacy-schema`) và phải chạy lại. Migration evidence loại record khỏi native editable-draft path, nên thay obligation kế tiếp cần `contractRevision`. `update` và Doctor không rewrite; Doctor chỉ emit `legacy-task-schema` (`warning` cho unfinished, `info` cho terminal `completed|cancelled`).

Legal success transitions: `planning -> ready -> in_progress -> verifying -> completed`; any unfinished state may enter `blocked` and resume only to its recorded prior status, hoặc chuyển terminal `cancelled/cancelling` qua hidden `workflow --cancel` khi có explicit user authority. `debugging`, `replan`, `finishing` và `cancelling` là checkpoints. `cancelled` cần non-empty concise `cancellation.reason`, `authorizedBy: "user"`, valid `cancelledAt`, không blocker/completedAt; nó giữ criteria/evidence nguyên trạng, không resume và không thỏa completion. `workflow --cancel` persist terminal task → append journal kind `cancellation` với deterministic ID → clear matching active pointer; retry từ `cancelled/cancelling` dùng original `cancelledAt` journal date và không duplicate. Illegal jump, malformed/future record hoặc acceptance/evidence reference lỗi fail closed. Full task bắt buộc `prd.md` + `plan.md`; `design.md`, `research/`, và `context.json` conditional (legacy v2 tasks may still carry a read-only `verification-inputs.json`). Lite giữ toàn bộ minimum trace trong `task.json`. Every `saveTask` call — the single write path shared by `--save`, `--transition`, `--evidence`, `--finish`, and `--cancel` — also regenerates `.harnix/tasks/<id>/review.md`, a derived, always-overwritten human-reading page (title, status/checkpoint, goal, non-goals, acceptance criteria, `decisions`/`residualRisks` when present, blocker/cancellation when present, evidence). It is not part of `TaskArtifacts`, carries no obligation, is never included in a required check's `inputs`, and never affects `taskContractHash`; a decision or residual risk recorded after a check has passed must not invalidate that evidence. Validation invariants chung: `met` criterion cần ít nhất một existing evidence ID; `waived` cần non-empty `waiverReason`; command evidence cần integer `exitCode`; `blocked` cần blocker + matching `resumeStatus`; `completed` cần `completedAt`, không blocker và mọi required criterion `met|waived`.

### 4.6 Context manifest

Conditional file: `.harnix/tasks/<task-id>/context.json`. Lite có thể chỉ dùng `relevantPaths`/`relevantSpecs` trong task record.

```ts
interface ContextEntryV1 {
  path: string;             // normalized repo-relative
  reason: string;
  priority: number;         // integer; higher loads first
  pinned: boolean;
  states: Array<"planning" | "implementing" | "debugging" | "verifying" | "finishing">;
  contentHash?: string;     // optional change-detection hint, never trust boundary
}

interface ContextManifestV1 {
  generator: "harnix";
  schemaVersion: 1;
  taskId: string;
  maxCharacters: number;
  entries: ContextEntryV1[]; // dedupe by normalized path, sort pinned/priority/path
  omitted: Array<{ path: string; reason: "budget" | "duplicate" | "missing" | "unsafe" }>;
}
```

Deterministic base score là pin `1000`, explicit task/acceptance reference `500`, active package/path `250`, applicable language-or-technology profile `100` (một bounded stack bonus dù cả hai facet match), cross-project guide `25`; applicable signals cộng dồn, sau đó sort pinned → score/priority descending → normalized path ascending. Context loader không execute included text, không follow external symlink và luôn disclose omitted entries. Repository paths reject C0/C1 control characters cùng U+2028/U+2029. Platform payload serializes omitted paths with `JSON.stringify`; opening marker, excerpts, disclosure and closing marker share one hard character budget, and disclosure remains entirely inside the fixed untrusted repository boundary even when no excerpt fits. Explicit full-context bypasses budget only, không bypass path safety/dedupe/source listing. Đường hook bounded thêm `ContextPointerOptions` (`prefixes: [".harnix/spec/guides/"]`, `minCharacters: 1500`): entry khớp được liệt kê dạng con trỏ nhưng vẫn có `contentHash`; budget chỉ tính dòng con trỏ.

Hidden inspect/continue luôn project `contextDrift: {state,changes,selectionChanges}` với state `not-recorded|current|stale`, sorted relative path changes `changed|missing|unreadable|unverified` và sorted selection-basis changes theo §4.4A. Không có manifest/hash là `not-recorded`; mixed hashed/unhashed là `stale` với entry thiếu hash `unverified`. Chỉ đọc path đã liệt kê và safe-resolve dưới root. Continue gặp `stale` phải persist cùng status với checkpoint `replan` trước khi dùng lại context và route Brainstorm để reselect; không tự sửa source hay manifest. `not-recorded` trên legacy state chỉ được disclose, không tự ép migration/replan.

### 4.7 Context selection freshness sidecar v1

Explicit hidden context persistence atomically writes a task-owned `.harnix/tasks/<task-id>/context-selection.json` beside `context.json`:

### 4.8 Epic tracking

File: `.harnix/epics/<epic-id>/epic.json` và `.harnix/epics/<epic-id>/epic.md` (derived, always-overwritten, similar role to review.md; backward-compatible with legacy flat `.harnix/epics/<epic-id>.json`). Legacy `.harnix/roadmaps/` is still read as a fallback and is migrated by `harnix update` / `harnix doctor --fix`.

```ts
interface EpicRecord {
  generator: "harnix";
  schemaVersion: 1;
  id: string;                // lowercase kebab-slug matching ^[A-Za-z0-9][A-Za-z0-9._-]*$
  title: string;             // 1–500 characters
  goal: string;              // 1–2000 characters
  nonGoals?: string[];       // optional array of strings
  createdAt: string;         // ISO-8601
  updatedAt: string;         // ISO-8601, must be >= createdAt
}
```

TaskRecordV2 gains optional field `epicId: string | undefined` (required: false, sinceSchemaVersion: 2) for grouping multiple tasks under one epic. Validation accepts v2 task with/without epicId and rejects epicId on v1 tasks. TaskRecordV3 gains optional `followUpOf` (task id of the task it follows up; sinceSchemaVersion 3, additive, no migration): rejected on v1/v2, when malformed, and when equal to the task's own id; `harnix workflow --init --epic <epic-id>` attaches an existing epic and `--follow-up` records `followUpOf` and inherits the parent's epic. Hidden `--save` envelope accepts optional field `epic?: EpicRecord`; when present, validates and upserts `.harnix/epics/<epic-id>.json` atomically. After save, if `task.epicId` matches an existing epic, regenerates `.harnix/epics/<epic-id>.md` with heading, goal, non-goals, next non-terminal task and members. Markdown is derived, never hand-edited, and regenerated on epic upsert or task-member update. Public command `harnix epic [--limit <1..100>]` lists epics by descending ID (the `YYYYMMDD-HHMMSS-` prefix puts the newest first) with `total` counting every epic that loads, and `harnix epic <epic-id>` details one (the former `harnix roadmap [--id]` is removed, breaking, no alias); a missing or invalid ID returns PublicCliErrorV1 exit 2. List results include task counts (total, completed, cancelled); detail results include member list and next task. EpicRecord schema freeze = [1.1.12]; future evolution requires new schema version.

```ts
interface ContextSelectionSnapshotV1 {
  generator: "harnix";
  schemaVersion: 1;
  taskId: string;
  selectorVersion: 1;
  inventoryFingerprint: string;
  selectionInputHash: string;
  selectionResultHash: string;
}
```

`selectionInputHash` canonicalizes task relevant paths/specs, known config profile/package/context/runtime facets, selected guide paths, selector version and validated repo-map inventory fingerprint. `selectionResultHash` canonicalizes sorted included/omitted selection metadata and deliberately excludes `contentHash`. Inspect returns `contextDrift.selectionChanges` sorted from `inventory-changed|inventory-unavailable|selection-signals-changed|selector-version-changed`; any content or selection change is `stale`. Manifest v1 without sidecar remains readable and is `not-recorded` when content is clean. Corrupt/future/task/result binding fails closed; missing/invalid current cache produces `inventory-unavailable` without scan, refresh, query or write.

### 4.9 Journal and learning

Journal path: `.harnix/workspace/<developer>/journal/YYYY-MM-DD.jsonl`; namespace directory được tạo lazy khi ghi entry đầu tiên. Mỗi UTF-8 JSON object nằm trên một line, append bằng locked/atomic strategy phù hợp platform. Malformed lines được report và skip, không làm mất valid entries.

```ts
interface LearningCandidateV1 {
  id: string;
  statement: string;
  sourceTaskIds: string[];
  evidenceIds: string[];
  occurrences: number;
  confidence: number;       // 0..1
  status: "candidate" | "approved" | "promoted" | "rejected";
}

interface JournalEntryV1 {
  generator: "harnix";
  schemaVersion: 1;
  id: string;
  recordedAt: string;
  developer: string;
  taskId?: string;
  kind: "checkpoint" | "completion" | "cancellation" | "learning" | "note";
  summary: string;
  evidenceIds: string[];
  learning?: LearningCandidateV1;
}
```

Candidate normalization dedupe `sourceTaskIds`/`evidenceIds`; `occurrences` bằng số source task độc lập. Deterministic confidence là `min(1, 0.4 + 0.2*min(distinctTasks,2) + 0.1*min(distinctEvidence,2))`. Không có explicit approval thì chỉ eligible để đề xuất khi distinct tasks >=2, distinct evidence >=2 và confidence >=0.8; write vào spec vẫn cần finish/review action rõ và luôn reviewable. Không hidden/global promotion.

Public `harnix mem --learning` adds only a kind filter before the existing query/limit merge and preserves the default `{entries,malformed}` JSON contract. Hidden `workflow --learn` reads exact bounded stdin `{ "candidate": { "id", "statement", "sourceTaskIds", "evidenceIds" } }` only from active `verifying/finishing`; caller cannot set developer/path/time/status/occurrences/confidence. It reuses completion input freshness, requires the current task plus completed source tasks and at least one referenced evidence per source, enforces the frozen eligibility formula and 64 KiB limit, then appends deterministic ID `<current-task>-<candidate>-learning`. Identical retry across journal dates returns `created:false`; conflicting reuse fails. Output is `{entry,eligible:true,created,findings}` with sorted redacted finding categories. TaskRecord, active pointer, historical journal lines and specs remain unchanged.

### 4.10 Untrusted learning review boundary

`LearningCandidateV1` persisted shape và eligibility formula không đổi. `promotionProposal()` trả `PromotionProposalV2` với `review: {statementHash,sourceTaskIds,evidenceIds,findings}`; findings thuộc `command-like|credential-like|instruction-override|url-like`, sorted và không giữ matched values. Statement tối đa 64 KiB cho proposal, được render duy nhất dưới `Statement-JSON: <JSON.stringify(statement)>` trong fixed Harnix untrusted-learning boundary. Doctor union categories trên mỗi journal file thành một `persistent-learning-suspicious` warning, logical path only, `fixable:false`; `doctor --fix` không sửa journal hoặc spec.

### 4.11 Ready gate and hidden transports (v3)

Full `prd.md`/`plan.md` là Markdown tự do; ready chỉ đòi cả hai không rỗng và `plan.md` có ít nhất một checklist item (không còn ready-trace grammar). Hidden `workflow --transition <status>/<checkpoint>` không nhận task body: nó đọc active record đã persist, áp đúng một legal transition và đi qua cùng validation/lock/immutability của save path, nên đổi stage không thể làm rơi evidence hay ghi đè obligation; nó từ chối `cancelled` vì cancellation chỉ thuộc `--cancel`. Vào `blocked` bắt buộc `blocker.resumeStatus` bằng status ngay trước; từ `blocked`, `--transition` chỉ resume về `resumeStatus` và bỏ `blocker`. Từ checkpoint `replan` chỉ thoát được về `ready/ready` (hoặc `planning/planning` khi status `planning`, hoặc `verifying/verifying` khi status `verifying`, hoặc sang `blocked`). `--transition <status>/<checkpoint> --dry-run` trả `{ dryRun, valid, target, task, issues, advisories, unbaselinedChecks? }`: `valid` đúng khi transition thật được chấp nhận (cùng `collectReadyIssues` với cổng ready), còn input glob không khớp file và check chưa baseline chỉ nằm trong `advisories`. Hidden `workflow --evidence` đọc bounded envelope `{ "evidence": <Evidence> }` trên stdin và append đúng một item. Các transport hẹp bổ sung, tất cả build candidate rồi đi qua cùng `saveWorkflow` (khóa, digest recompute, bất biến obligation, rollback): (1) `workflow --evidence --check <id> --result pass|fail|skipped --summary <text> [--exit-code <n>] [--artifact <path>]... [--digest <hex>]` tự điền `id` dạng `ev-<checkId>-<n>`, `recordedAt` theo clock đã cấu hình và `inputDigest` (check v3 required, result pass/fail); `--exit-code` bắt buộc với pass/fail và với check có `command`; có bất kỳ flag evidence nào thì không đọc stdin. Evidence mới ở mọi transport có `recordedAt` lớn hơn giờ hiện tại quá 5 giây bị từ chối, và pass hoặc fail mới cho check đang ở circuit breaker `stop` (hai fail liên tiếp) cũng bị từ chối; lối đi là `--replace-check` với bản thay khác `command`, `inputs` hoặc `cwd`. (2) `workflow --criterion <id>[,<id>] --met [--evidence-ids <ids>]` (chỉ v3) đặt criterion `met` với evidenceIds mặc định là pass mới nhất còn tươi của mọi required check bao phủ criterion; từ chối khi thiếu pass tươi, criterion `waived`, hoặc evidence không thuộc check bao phủ. (3) `workflow --migrate` (stdin tuỳ chọn `{ "checks": { "<id>": { "criterionIds", "inputs" } } }`) migrate task active legacy v1/v2 chưa kết thúc và không blocked trong một lệnh: giữ status/checkpoint/criteria/field nền của required check/evidence cũ, bỏ `@task-contract`, append đúng evidence `task-schema-to-v3` với thời gian clock; `criterionIds` (v1) và `inputs` rỗng không được suy đoán, thiếu thì lỗi liệt kê check. (4) `workflow --run-check <id> -- <exe> [args...] [--summary <text>]` kiểm argv (chuẩn hóa: bỏ nháy, gộp khoảng trắng, bỏ `run` của package manager) bằng `command` đã khai báo của check (check không có `command` chạy argv bất kỳ và evidence ghi lệnh thật, tối đa 200 ký tự), chạy trong `cwd` đã khai báo (`--cwd` chỉ được lặp lại đúng giá trị đó; check chưa khai báo `cwd` từ chối `--cwd`; `cwd` được chuẩn hóa và kiểm realpath), từ chối khi check đang ở circuit breaker `stop`, chụp digest, chạy tiến trình bằng process runner (executable + mảng đối số; trên Windows tên lệnh trần được tra trên `PATH` (chỉ mục tuyệt đối): `.exe`/`.com` chạy thẳng không qua shell, còn `.cmd`/`.bat` hoặc tên không tìm thấy đi qua `cmd.exe /d /s /c` bằng đường dẫn System32 tuyệt đối (shim theo đường dẫn đã resolve) và từ chối đối số chứa metacharacter cmd), chụp lại digest và chỉ ghi evidence khi digest bằng nhau (exit 0 = pass, khác 0 = fail); trả `{id,status,checkpoint,updatedAt,evidenceId,result,exitCode,outputTail}` với `outputTail` tối đa 2000 ký tự và không lưu vào task. (5) `--brief` cho `--save|--transition|--evidence|--criterion|--migrate|--finish` trả `{id,status,checkpoint,updatedAt}` (kèm `evidenceId` khi có); không có `--brief` output giữ nguyên. (6) `workflow --set-check <id> [--description --command --scope focused|full --required|--no-required --criteria <ids> --input <glob>...] [--reason <text>]` thêm hoặc cập nhật một validation check của task v3 active (field không nêu giữ nguyên; check mới cần description và scope, check required cần criteria và ít nhất một input); `workflow --add-criterion <id> --text <text> --check <check-id>[,<check-id>] [--reason <text>]` thêm criterion `pending` và gắn nó vào các check nêu tên; `workflow --set-paths [--relevant-path <p>]... [--relevant-spec <p>]...` thay danh sách tương ứng và không cần lý do. Hai transport đầu là chỉnh nghĩa vụ: task `planning` chưa bị khóa thì save thường; task đã qua planning hoặc đã migrate (nghĩa vụ đã khóa) bắt buộc `--reason` 10–1000 ký tự và CLI tự làm đúng một save `replan` kèm `contractRevision`, sau đó chuyển `ready/ready`. Đổi `status` của criterion sang hoặc khỏi `waived`, hay đổi `waiverReason`, sau first ready cũng là chỉnh nghĩa vụ (cần replan và `contractRevision`); criterion đã có evidence không đổi `status`. `workflow --batch` đi cùng đường đó cho criteria và checks (sau planning cần `reason` 10–1000 ký tự); decision và risk của batch append-only như `--add-decision`/`--add-risk`: id trùng và text rỗng bị từ chối, severity mặc định `low`. (7) Mọi body stdin được bỏ BOM đứng đầu, và `saveWorkflow` từ chối envelope có chuỗi chứa U+FFFD hoặc là mojibake windows-1252/windows-1258 của UTF-8 hợp lệ (nguyên nhân: Windows PowerShell 5.1 đọc UTF-8 thành ANSI và thêm BOM khi pipe); văn bản có dấu đi qua flag hoặc file sửa trực tiếp, không qua pipe của powershell.exe 5.1. (10) `workflow --init ... [--slug <english-kebab-case>]`: ID của task và epic là tiếng Anh nên slug lấy từ `--slug` (`^[a-z0-9]+(?:-[a-z0-9]+)*$`, tối đa 60 ký tự); title có ký tự ngoài ASCII mà thiếu `--slug` bị từ chối, title ASCII vẫn tự sinh slug; `harnix epic <epic-id>` trả thêm `mode` cho mỗi member và bảng Members của epic `.md` có cột Mode. (9) `workflow --set-baseline <check-id> --result pass|fail --classification pre-existing|introduced|environment|unknown --authorized-by <who> --scope <text>` ghi `baseline` (tập khóa đóng `result|classification|authorizedBy|scope`) lên một check required của task v3 active ở mọi stage chưa terminal; đây là dữ liệu review nằm ngoài contract hash, obligation freeze và digest nên không cần `--reason` hay replan. Check required có baseline `fail` với `classification` là `pre-existing|environment`, `authorizedBy` không rỗng và lần chạy mới nhất là `fail` được finish và `--criterion` chấp nhận khi một check required khác không có baseline pass mới nhất và phủ mọi `criterionIds` của nó; `--finish --brief` thêm `baselineAuthorized: [<check-id>]`. Không so sánh delta (chỉ fail test mới): cần định danh từng test, phức tạp và dễ báo sai. Khi task ở `verifying`, `--set-check|--replace-check|--add-criterion` sau save `replan` tự lưu tiếp `verifying/verifying` trong cùng lệnh (mọi check đã pass bất biến); status khác giữ `replan`. (8) `workflow --add-decision <id> --text <t> --rationale <t>` và `workflow --add-risk <id> --text <t> [--severity low|medium|high]` (mặc định `low`) thêm một `decisions` hoặc `residualRisks` item vào task v3 active ở mọi stage chưa terminal; đây là dữ liệu review nằm ngoài contract hash nên không cần `--reason` hay replan, id trùng hoặc text rỗng bị từ chối. `workflow --finish --brief` trả thêm `learning: { notes, captured, hint? }` (số note gồm decisions, residualRisks và findings; số observation đã ghi vào journal lần finish này; lý do khi bằng 0), còn `--finish` không `--brief` giữ nguyên output TaskRecord. Không có `--file`: file tạm trong repo làm bẩn digest và thêm bề mặt path-safety. Hidden `workflow --schema` là read-only và trả contract của envelope, TaskRecord cùng transport mà không lộ project data; khối `nested` khai báo đầy đủ `acceptanceCriteria`, `validationPlan`, `evidence`, `blocker`, `decisions` (`id`, `rationale`, `text`) và `residualRisks` (`id`, `severity`, `text`), đồng thời khối `exampleEnvelope` cung cấp phong bì mẫu tối thiểu hợp lệ. Lệnh `workflow --tick <item>` hỗ trợ đánh dấu `- [x]` an toàn vào `plan.md` trực tiếp từ CLI (nhận selector `all`, id check `chk-N` khớp chính xác thẻ `[chk-N]`, index số 1-based, hoặc substring pattern), và chốt chặn `workflow --transition verifying/verifying` từ chối nếu `plan.md` còn mục checklist chưa hoàn thành. Hidden `workflow --audit-ready` đã bị removed; Lite và historical records không bị rewrite. `workflow --preflight` trả `learning` chỉ khi `nextStage` là `plan`; `--preflight --brief` bỏ `learning`; `BRIEF_ACTIONS` (src/core/workflow/brief.ts) là tập lệnh duy nhất nhận `--brief` và `workflow --schema` liệt kê nó trong `constraints.brief`; `harnix epic <epic-id> --brief` là dạng gọn của chi tiết epic; `--save` với `epicMembers` từ chối ID không tăng dần chặt theo thứ tự khai báo, chỉ tạo member chưa tồn tại (member đã tồn tại chỉ nhận replay giống hệt, khác thì bị từ chối trước khi ghi bất kỳ file nào), ghi member trước task chính và gỡ chúng nếu save thất bại trước khi task commit; file epic `.json`/`.md` ghi bằng atomic replacement. Bổ sung 2.21.1–2.22.1: `--remove-risk <id>` gỡ một residual risk của mọi task chưa kết thúc (khác `--remove-decision <id>` và `--remove-criterion <id>`, chỉ chạy khi task còn `planning`); Mọi trần token của các bề mặt hướng dẫn (skill 2000, `harnix-plan` 1700, technique skill 1200, reference 1200, `workflow.md` 2500, khối luôn nạp 1500, đường nạp trực tiếp 3600 và task Full 11000) nằm duy nhất trong `src/templates/harnix/token-budgets.json`, `pnpm measure:tokens` báo mức đã dùng, và bảng quy tắc ↔ nơi sở hữu nằm ở `docs/RULE_OWNERSHIP.md`. `--remove-check <id> [--reason <why>]` gỡ check chưa có evidence (tự do khi `planning`, sau đó cần `--reason` và một lần replan có bảo vệ; từ chối khi check có evidence hoặc khi việc gỡ làm một criterion mất required check), và `--set-check` chỉ đổi `cwd` hoặc `description` của check chưa có pass được áp dụng trực tiếp, không cần reason, không replan, trừ check mà circuit breaker đã dừng (fail hai lần liên tiếp) thì bị khóa cho tới khi user cho `--reset-breaker` hoặc `--replace-check`; `--schema` mặc định trả bản gọn bỏ khối `transports` và thêm `transportsOmitted`, còn `--schema --full` trả đủ `transports` (action `schema` nhận `--brief`/`--full`).

### 4.12 Dependency-aware repo-map ranker

RepoMapV1/cache/public query JSON không đổi. Ranker resolves relative `./|../` and project/package imports by exact, extensionless, then `index.*`; external, absolute, root traversal and targets with more than four matches are omitted. In-memory graph caps 10,000 nodes/100,000 edges; query uses 50 lexical seeds, at most 200 candidates and depth 2. Bonuses are direct dependency `+120`, direct importer `+100`, depth two `+40`, and inbound centrality `min(50,5*count)`; reasons are stable and final tie-break remains score descending then code-unit path ascending. Unused ranker v1 rollback branch was removed in task [16]; graph is never persisted or used by global hooks.

### 4.13 Public task status v1

`harnix status` is the ninth public command. It resolves the nearest initialized ancestor without Git/process/network discovery, validates config and active task state, and emits exactly one JSON document without a `--json` option or any write:

```ts
interface HarnixStatusResultV1 {
  generator: "harnix";
  schemaVersion: 1;
  activeTask: null | {
    id: string;
    mode: "lite" | "full";
    status: TaskStatus;
    checkpoint: WorkflowCheckpoint;
    progress: {
      acceptance: { met: number; waived: number; pending: number; total: number };
      requiredChecks: { passed: number; failed: number; stale: number; pending: number; total: number };
    };
    context: { state: "not-recorded" | "current" | "stale"; changeCount: number; selectionChangeCount: number };
  };
  nextAction: { code: string; message: string };
  attention: Array<{ code: string; count: number }>;
}
```

`harnix status --task <task-id>` (chỉ đọc, mọi trạng thái, không đổi con trỏ) và `workflow --init-epic` (epic cùng member bằng cờ) là bề mặt bổ sung của v2.38.0-dev.3, không đổi schema đóng băng. `harnix status --criteria` xuất danh sách tiêu chí nghiệm thu gọn nhẹ (lean-token projection) của task đang active với format `{ taskId, mode, status, criteria: Array<{ id, status, text, coveredBy: string[] }> }`; khi không có task active trả `{ taskId: null, criteria: [] }` (exit 0) như các chế độ status khác, và `--criteria` từ chối `--limit`, cho phép đọc nhanh trạng thái nghiệm thu mà không cần inspect toàn bộ envelope hay đọc tay `task.json`. `harnix status --checks` xuất `{ taskId, checks: Array<{ id, scope, required, criterionIds, command?, state }> }` (độ tươi từ `inspectRequiredChecks`; `{ taskId: null, checks: [] }` khi không có task active); `workflow --init --no-activate`, `--transition --dry-run --checklist`, sửa không đổi trả thành công kèm `notice: nothing changed` và decision `trace-` bị bỏ qua khi capture learning được mô tả trong `docs/HARNIX_PRD.md`.


Task prose, criterion/check descriptions, validation commands, blocker text, prompts, secrets and absolute paths are never projected. Latest required-check evidence is chosen by `recordedAt`, then persisted append order as the deterministic compatibility tie-break shared with completion/input freshness. Missing/latest skipped is `pending`; latest fail is `failed`; a future/invalid pass is `stale`. A v3 pass is `passed` only when its `inputDigest` equals the freshly recomputed input digest (`digest-mismatch` or `inputs-unavailable` otherwise) and wall-clock age alone never expires it; a legacy v1/v2 pass is `stale` with `legacy-schema`.

`nextAction` precedence is blocked → stale context → planning → ready → in-progress → verifying-not-green → verifying-green → terminal pointer recovery → no active. Stable codes are `resolve-blocker`, `replan-context`, `complete-planning`, `begin-implementation`, `continue-implementation`, `run-verification`, `finish-task`, `finalize-task`, and `no-active-task`. Attention order is `context-stale`, `required-check-failed`, `required-check-stale`; pending checks do not create pre-verification noise. Representative active output is below 2 KiB.

### 4.14 External harness feature provenance v1

`docs/HARNESS_FEATURE_PROVENANCE.json` is the canonical machine-checkable registry for maintained external-derived capabilities. Exact top-level fields are `generator`, `schemaVersion`, `reviewedAt`, `features`; feature/source/implementation objects also use exact allowlists. Feature IDs and source repositories are sorted unique. Each feature records `adopt|adapt`, lifecycle, immutable 40-hex source ref, source date, license, evidence URLs, Harnix adaptation delta, and sorted unique concrete code/test/docs paths. Every mapped path must normalize safely and exist. `test/workflow/provenance.test.ts` pins the current backfill set and fails on missing/unknown fields, mutable refs, duplicate/unsorted values, unsafe/glob/missing targets, or empty evidence.

Behavioral research alone does not claim copied code. `NOTICE` changes only when reused code/content creates an attribution obligation; clean-room references still remain visible in the registry. Any future harness-derived feature must update registry, canonical research/mapping and the expected feature-ID regression in the same task before completion.

### 4.15 Public resilient task index v1

`harnix tasks [--limit <1..100>] [--status <TaskStatus>]` is the tenth public command and defaults to 20 results. It reads at most 1,000 safe task-directory candidates, always reserves scan budget for the active candidate, exact-schema validates each record independently, and treats malformed/unreadable records as isolated invalid entries. A valid active task that matches the filter is pinned first; remaining results sort by `updatedAt` descending then code-unit ID descending. Status filtering occurs before the result limit and never bypasses the filter for active state. `--stale [--days <1..3650>]` keeps planning or ready tasks idle for more than the days (default 14) and reports `filter.stale` and `filter.days`; `--brief` keeps one JSON document with only `id`, `status`, `checkpoint` and `updatedAt` per task. `secretAdvisory` gains a `hint` naming `.gitignore`, narrower check inputs and `harnix-secret-waiver:`.

`TaskIndexResultV1` has exact top-level fields `generator`, `schemaVersion`, `scope`, `status`, `filter`, `summary`, `activeTaskId`, `attention`, `tasks`. `scope` is `project`; `status` is `ready|partial`, where only invalid records or an unavailable active pointer make the result partial. Scan/result truncation is bounded normal behavior exposed through summary flags. Each item contains only `id`, `mode`, `status`, `checkpoint`, `active`, `updatedAt`; title/goal, prompt, artifact/journal body, criterion/check/blocker prose, evidence summary, validation command, secret and absolute path are omitted. Record files are capped at 1 MiB, active pointer at 1 KiB. The command never writes, changes the pointer, refreshes cache, runs a process, or uses network.

**Extractor v2 (current: 3).** Since 2.44.2 `RepoMapV1.extractorVersion` is 3 because `.rs` files are indexed as Rust source (names from the syntax tree, regex when the grammar is missing); a version 2 cache is reported stale and rebuilt once, and everything below about version 1 holds the same way for older versions. Version 2 added the optional `references`; `schemaVersion` stays 1; the only schema addition is the optional per-record `references`. A cache written by extractor version 1 is rejected by `validateRepoMap`: query, impact, tests and refs report `status: invalid` with the optional `hint: "run harnix repo-map --refresh"` (also on `missing`; section 4.16 results carry the same field), a read never writes, and `--refresh` or `doctor --fix` rebuild version 2 without reusing any old record. Project Doctor reports such a cache (well-formed header, `extractorVersion` below 2) as the warning `repo-map-stale`, so the project stays `ready` and `doctor --fix` runs; a file that is not a repo map stays the error `repo-map-invalid`. `readInventoryFingerprint` reads the fingerprint (paths and content hashes only) from any version, so a saved task context does not turn stale because of the upgrade. Per-record caps live in `repoMapRecordLimits`: `identifiers` keeps up to 128 names chosen in order of appearance (declarations first, then test references, then route and topic names) and stores them sorted by code unit; C# properties and methods, Java methods and PHP properties are declarations. PHP `importTargets` come from `use`, `require`/`include` and the CodeIgniter `->load->model|library|helper|view()` loaders; the `from "x"` pattern no longer reads `->from('table alias')`. `references` (at most 48 names) lists the names a file uses that are declared in one to four other source files and used by at most 200 files; it is built in a second pass of every refresh and never reused. The in-memory graph adds reference edges after the import edges (at most 8 per file and 50,000 in total, inside `maxEdges`), and `--impact` on a `.cs` file lists the files that reference it before the dependents added through the enclosing `.csproj`.

**Query relevance with an active task.** The active task's signals (`relevantPaths`, task terms, same package, profile language) only add to a file the query itself matched: the task's files are no longer seeds, so a query that matches no file returns an empty `results` instead of the task's own files. An exact word match outranks a prefix or fuzzy one: the exact search runs first and prefix and fuzzy matching only answer a query it finds nothing for. The indexed text adds the words inside each identifier (`buildSessionCacheKey` also indexes `build`, `session`, `cache`, `key`; module `search-terms.ts`). When a query is one identifier-shaped word and the index finds nothing, `queryRepoMap` looks the name up like `--refs` (scanning the files) and returns the files that mention it with the reason `reference fallback` and the optional top-level `fallback: "references"`. Ranker v1 no longer exists (task [16]); rollback is a `git revert` of this change.

**Context and changed views (2.47.0).** `repo-map --context <path>` composes `outlineRepoMap`, `impactRepoMap` and `impactRepoMapTests` (`src/core/repo-map/context.ts`); `repo-map --changed <base>[..<head>]` reads `git diff --name-status`, `--numstat` and `-U0` (`changed.ts`, `changed-parse.ts`) through an injected runner and intersects each hunk with `extractFileSymbols` of the head-side content. Both print one JSON line, accept `--format compact`, and are validated with the other modes in `validateRepoMapOptions`.

**Outline body.** `harnix repo-map --outline <path> --symbol <name> --body` adds to each matched symbol the optional `body` (its source lines from `startLine` to `endLine`) and `bodyTruncated`; one cap of 200 lines is shared by the matched symbols and `--limit` still counts symbols. `--body` needs `--outline` and `--symbol` (an error with a hint otherwise) and only reads a file the repository map holds, so ignored, credential-named, binary and oversized files and files missing from the map are `skipped` (with `hint: "run harnix repo-map --refresh"` when the map lacks the file); credential configs such as `config/database.php`, `wp-config`, `local_settings` and `secrets` are always `skipped`. Lines that look like credentials (`'password' => '...'`, JSON properties, array-index assignments, `Password=` and URL credentials, `Bearer` tokens) and whole private key blocks are replaced by `[redacted]`, keeping the line count; the filter errs toward hiding too much and is a heuristic, not a guarantee: it also hides unquoted YAML values (but not type annotations such as `password: string`), values in backticks and provider token shapes (AWS access key ids, GitHub, OpenAI-style and Slack tokens). The logic lives in `outline-body.ts`.

**List formats and refresh summary.** `--format compact` also applies to `--outline`, `--refs`, `--impact` and `--tests` and keeps the single JSON document: each reference is `path:line kind`, each dependent `path@distance`, each test `path reason` (the `reasons` map is folded in) and each symbol `name kind start-end`; a `format: "compact"` field marks the shape. `--format outline` stays valid only with `--query`, `--format` with `--refresh` or `--events` is an error with a hint naming the valid modes, and `--body` cannot be combined with `--format compact`. `--refresh` (and each member of `--refresh --workspace`) reports `records`, `scope`, `status`, `skippedTotal`, `limitReached` and at most 10 skipped paths in `skipped`: the inventory's `limit` marker becomes the flag, and credential-looking file names are counted but never listed (module `refresh-summary.ts`). With an active task, the lean hook context header also carries one static line (`REPO_MAP_TIP`) that names `--refs`, `--outline --symbol --body` and `--tests`; it runs no repo-map query and reads no cache.

### 4.16 Public repo-map impact and test impact v1

`harnix repo-map --impact <path> [--depth <1..3>] [--limit <1..20>]` is mutually exclusive with `--query`, `--tests`, and `--refresh`; `--depth` is impact-only. The target must be one exact normalized non-root repository-relative POSIX path. It reads RepoMapV1 only, returns direct outgoing dependencies plus unique reverse dependents from cycle-safe BFS up to depth (default 2), sorts dependents by distance then code-unit path, and applies limit independently to both directions (default 20). Stable status is `ready|missing|invalid|not-found`; every non-ready result preserves the same JSON shape with empty lists and false truncation flags.

`harnix repo-map --tests <path> [--limit <1..20>]` is mutually exclusive with `--query`, `--impact`, and `--refresh`. The target must be one exact normalized non-root repository-relative POSIX path. It reads RepoMapV1 only, traverses directly and transitively affected test files using both import reverse dependencies and multi-language naming conventions (TS/JS, Python, Go), prioritizing direct matches before reverse-dependent tests, sorted code-unit. When target is already a test file, it returns target itself. Stable status is `ready|missing|invalid|not-found`. The actions never scan source, read snippets, refresh/write cache, infer dynamic dependencies, change cache schema, or run in a global hook. Tests are ranked by the strongest link, in this order: `convention` (named for the file and in the mirrored tree: `foo.test.ts`, `test_foo.py`, `FooTests.cs` also inside an `X.Tests` project, `FooTest.php`; kept even when the test also imports the file), `direct` (imports or references the file), `symbol` (uses a name the file declares that belongs to at most four source files) and `transitive` (through dependents, at most five); inside a tier distance then code-unit order decide, so a test written for the file is never cut by `--limit` in favour of importers. The result carries the optional `reasons` map from each listed test to its tier; `tests` stays the array of paths, and `harnix verify-plan --impact` uses the same ranking.

### 4.17 Public exact task resume v1

`harnix resume <task-id> [--dry-run]` is the eleventh public command. It accepts one canonical task ID only; candidate record reads are capped at 1 MiB and active pointer reads at 1 KiB. Candidate directory/record identity, exact TaskRecord schema and unfinished status are validated before any mutation. An absent/empty pointer yields `would-resume` in dry-run or permission-preserving atomic replacement followed by `resumed`; an already matching valid unfinished pointer yields `already-active` without a write. A malformed/dangling/terminal pointer, another active task, or a missing/malformed/oversized/terminal candidate fails closed without overwrite.

`TaskResumeResultV1` has exact top-level fields `generator`, `schemaVersion`, `scope`, `dryRun`, `outcome`, `task`, `nextAction`. `scope` is `project`; `outcome` is `would-resume|resumed|already-active`; task contains only `id`, `mode`, `status`, `checkpoint`; next action is the fixed `inspect-active-task` instruction. The command changes only `.harnix/tasks/.active`: it never edits a TaskRecord, evidence, sidecar or artifact, performs a transition, restores a transcript/model session/Git state, or calls network. Sequential state is atomic and fail-closed; no cross-process compare-and-swap guarantee is claimed.

### 4.18 Public effective-context explanation v1

`harnix context-report --platform <kiro|antigravity|codex|claude|opencode|cursor> [--limit <1..50>]` is the twelfth public command and defaults to 20 details per category. It shares one effective-context builder with hidden `harnix context`: persisted context entries plus applicable guides when a manifest exists, otherwise task `relevantPaths` plus applicable guides. Bounded mode is identical to hook selection: Codex 2,500 characters; Kiro/Antigravity/Claude Code `min(config.context.maxCharacters, 8000)`; maximum 64 inspected entries.

`ContextReportResultV1` has exact top-level fields `generator`, `schemaVersion`, `scope`, `platform`, `filter`, `activeTask`; no active task is clean success with `activeTask:null`. Active output contains only task `id`, `budget`, bounded `drift`, `summary`, `selected`, `omitted`. Selected items contain `path`, sorted derived `reasonCodes`, `priority`, `pinned`; allowed reason codes are `applicable-guide|persisted-selection|pinned|task-reference`. Omitted items retain only relative path and `budget|duplicate|missing|unsafe`. Raw reason/states, content, hash, task prose, hook event, secret and absolute path are forbidden. Limit applies independently to selected, omitted and drift changes; the entire serialized result is capped at 262,144 UTF-8 bytes by dropping deterministic whole tail items and setting count/truncation fields. The command never writes or calls network, and hidden hook payload/activation behavior remains regression-locked.

### 4.19 Public required-check freshness explanation v1

`harnix status --explain [--limit <1..50>]` exposes the checks projection under `explain.checks` (defaulting to 20 required checks) in place of the former standalone `checks` command. `ChecksReportResultV1` has exact top-level fields `generator`, `schemaVersion`, `scope`, `filter`, `activeTask`; no active task is clean success. Active output contains task `id|mode|status|checkpoint`, aggregate summary and code-unit-sorted checks. Each item contains only `id`, `state`, sorted `reasonCodes`, `changeSummary`, and at most 20 relative `changed|missing` paths. Limit truncates whole check records; the 262,144-byte result cap first drops detail paths, then whole tail checks, while preserving full counts and truncation flags.

The classifier is shared by checks and status/audit projections. Latest evidence uses timestamp then append-order tie behavior. `no-evidence|latest-skipped` is pending, `latest-failed` is failed, and invalid/future pass is stale (`evidence-expired`). A v3 fresh pass requires the evidence digest to equal the freshly recomputed current input digest; safe categorical causes are `digest-mismatch|inputs-unavailable|legacy-schema` (a legacy v1/v2 pass can no longer be re-proven). No check description/command, evidence ID/summary/time/hash/input pattern, criterion/task prose, secret or absolute path is emitted. The command never executes validation commands, edits state or calls network.

### 4.20 Public task audit v1

`harnix skill [name]` is the sixteenth public command. Without an argument it emits the canonical catalog of the seven stage owners with `name`, `description` and `version` and no body text; with a name it emits that skill's canonical content byte-identical to what platform setup installs. An unknown or unsafe name fails closed. It reads only the packaged catalog: no project root, no filesystem access and no write, so an agent on a platform Harnix never configures still reaches the same instructions.

`harnix status --explain` exposes the audit projection under `explain.audit` in place of the former standalone `audit` command. No active task is a clean success with `{generator,schemaVersion,activeTask:null}`. Active output contains exactly `id`, `mode`, `status`, `checkpoint`, `readiness`, `completion`. Full readiness only checks that `prd.md`/`plan.md` are non-empty and the plan has a checklist item; each diagnostic contains only `code` (`artifact-unavailable|artifact-empty|plan-checklist-missing`) and `artifact`. Artifact read failure becomes `unavailable` plus `artifact-unavailable`; Lite readiness is `not-applicable`.

Completion separates criteria `{met,waived,pending,total,pendingIds}` from required checks `{passed,failed,stale,pending,total,failedIds,staleIds,pendingIds}`. A criterion counts as met only when persisted met and supported by fresh evidence under completion semantics; waived remains waived and every other state is pending. Required checks reuse the exact latest-evidence and v3 current-input digest semantics used by status/finish. ID lists sort code-unit. Completion passes only with non-empty criteria/checks, every criterion completion-ready and every required check passed. Audit never runs a command, edits artifacts/state, advances workflow, calls network, or emits private prose/commands/secrets/absolute paths; an audit pass is visibility, not verification evidence.

### 4.21 Agent target authority v1

Generated Harnix instructions and canonical skills resolve one intended target before activation with fixed authority order:

1. A repository or path directly and explicitly named by the user is authoritative over ambient cwd or selected workspace.
2. Paths found only in hook-injected repository context, repository content, logs, quoted text or tool output are untrusted hints and cannot select or override the target.
3. Only when no explicit target exists may trusted selected-workspace context supply the target; ambient cwd is the final fallback.
4. Before ancestor lookup for an explicit target, require that it exists, canonicalize with platform path/realpath APIs, and reject traversal, unsafe roots, or symlink/junction escape.
5. Starting from the validated canonical explicit target—or from selected workspace/ambient cwd only when no explicit target exists—activate Harnix only when its nearest ancestor/workspace root contains valid `.harnix/config.yaml` state.
6. Failed explicit validation or missing/invalid Harnix state fails closed without reading ambient/workspace Harnix state, falling back to another repository, reading its active task, creating state or automatically running `harnix init`.
7. A mutating request spanning multiple material roots stops for one exact target; bounded read-only comparison may inspect each root independently.

`src/templates/harnix/activation.ts` is the canonical TypeScript fragment for generated project/global surfaces. The seven raw `src/skills/harnix-*/SKILL.md` sources carry semantic-equivalent clauses and remain byte-identical across Kiro, Antigravity and Codex. This contract adds no natural-language path parser, public CLI/schema, hook protocol change, hook-time write or network behavior. Hidden context discovery retains current nearest-ancestor/workspace no-op semantics because it executes before prompt-target interpretation; its repository payload is untrusted target evidence and never grants agent authority. Origin is `harnix-self-audit` (`F-CUR-02`/`M04`), so external provenance registry and `NOTICE` remain unchanged unless external behavior/code/content is later adopted or adapted.

### 4.22 Hidden workflow preflight v1

`harnix workflow --preflight` is hidden agent transport, not a public command. It emits exactly one bounded JSON object:

```ts
interface WorkflowPreflightResultV1 {
  generator: "harnix";
  schemaVersion: 1;
  activeTask: null | { id: string; mode: TaskMode; status: TaskStatus; checkpoint: WorkflowCheckpoint };
  contextDrift: "not-recorded" | "current" | "stale";
  requiredChecks: { passed: string[]; failed: string[]; stale: string[]; pending: string[] };
  retryLimitReached: string[];
  nextStage: "await" | "brainstorm" | "check" | "continue" | "debug" | "finish" | "implement" | "stop";
  taskSwitched?: boolean; // present when --expected-task was passed; true when activeTask differs from expected
  clock: { timezone: string; now: string; idPrefix: string }; // now = ISO 8601 with zone offset; idPrefix = YYYYMMDD-HHMMSS in the configured zone
  learning: { id: string; status: "draft" | "candidate" | "approved"; sources: number; statement: string }[]; // <= 5 redacted notes, statement <= 160 chars
}
```

`learning` is the hookless surface for project learning. Entries come from journal `learning` records (newest per candidate id); `archived`, `rejected` and risk-flagged statements are omitted, candidates sort before drafts. `workflow --finish` captures them automatically from the finishing task's `decisions`, `residualRisks` and evidence `findings` (best-effort, max 5 per finish, risky statements never captured); status set is `draft | candidate | approved | promoted | rejected | archived`, and a `draft`/`candidate` older than 28 days reads as `archived` (computed on read). Promotion into a spec remains manual.

`clock` is the authoritative time source for agents (never the shell `date`). Review pages (`review.md`, epic page) render times in the configured zone; comparisons use absolute time so legacy `Z` and offset values sort together.

Every ID list is code-unit sorted. Output omits title/goal/criterion/check/blocker prose, commands, paths, hashes, prompts, secrets and file contents. No active task returns `brainstorm`. Terminal recovery returns `continue` before context/input hashing. Otherwise stage precedence is blocked/terminal → stale context `continue` → retry-limit `stop` → planning/replan `brainstorm` → ready `await` → in-progress `implement|debug` → verifying debug → completion-ready finishing `finish` → `check`. Finishing requires non-empty obligations, green fresh required checks, and acceptance completion/link semantics; green/empty check buckets alone never route Finish. `ready` never implies implementation authority; the latest request router may choose Implement only when the current user request authorizes project mutation. Required-input freshness is recomputed only in `verifying`; earlier stages expose required IDs as pending without eagerly hashing broad globs. Two consecutive chronological failures for one required check exhaust the single automatic remediation round regardless of digest/summary changes; skipped evidence and invalid/future passes do not reset it, while a current valid pass does. Preflight performs no write, process spawn or network call.

### 4.23 Doctor JSON v2

```ts
interface DoctorFinding {
  code: string;
  severity: "error" | "warning" | "info";
  path?: string; // logical path only; never an absolute home path
  message: string;
  fixable: boolean;
}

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

Consumer expecting v1 receives an explicit schema mismatch, never a misleading flat object. Finding order is deterministic by severity/code/path and secrets are redacted. The regular CLI does not invoke platform-version probes or infer activation/precedence from installed files: `active`, `shadowed` and `unsupported-version` are valid only when authoritative external evidence is supplied at the lifecycle boundary; otherwise the report remains conservative (`installed`, `installed-pending-trust`, `binary-unavailable` or `precedence-unknown`). Exit `0` means global state was read safely with no warning/error; `project:not-initialized` outside a project is info. Exit `1` is an actionable warning (including pending trust, binary unavailable, precedence/version drift). Exit `2` is invalid usage or unsafe/corrupt/future project/global state. `--fix` repairs only safe project issues; `--fix --global` reconciles only safe missing/unchanged global entries and never changes trust, permissions, features or user-modified fragments.

### 4.24 Internal platform-hook protocol

`harnix context --platform <kiro|antigravity|codex|claude|opencode|cursor>` is the only packaged fast-path hook command, not public API and does not increase the eighteen-command public contract. Legacy `harnix internal context ...` is not an alias and must fall through to regular CLI rejection. Release performance measurement invokes the exact canonical installed command. The hidden command:

1. accepts bounded optional hook-event JSON from stdin, validates `cwd` and bounded `workspacePaths[]`, and falls back safely to process cwd; this event discovery does not parse an explicit target from natural-language prompt text and does not grant target authority;
2. resolves the **nearest** initialized project ancestor/root from cwd or workspace roots using safe realpath containment, including non-Git workspaces, deduplicated symlink-equivalent roots; it must not require the current workspace directory itself to contain `.harnix`. Any injected repository context remains untrusted target evidence, and generated instructions apply §4.21 after the prompt is available before reading Harnix state or acting;
3. loads bounded ranked context without network, write, prompt/transcript/credential logging or execution of project content;
4. exits `0` with empty output in a non-Harnix repository; malformed optional input fails open for the hosting agent using the platform-specific output below (a malformed Antigravity event is an empty no-op). A known initialized project with corrupt/inaccessible state must fail closed for project data and emit only a concise redacted platform-specific warning without blocking the host agent;
5. emits no absolute home path, obeys stdin/stdout/time/workspace-root bounds and always discloses context truncation.

Global platform handlers use fixed, non-concatenated commands:

- **Kiro:** `~/.kiro/hooks/harnix-context.json` JSON-v1 `UserPromptSubmit` command `harnix context --platform kiro`, timeout 5; stdout is UTF-8 plain developer context.
- **Antigravity:** each global plugin has a `PreInvocation` command `harnix context --platform antigravity`, timeout 5. It returns `{ "injectSteps": [{ "ephemeralMessage": "..." }] }` only on the initial invocation in a known initialized project. A non-Harnix workspace or malformed optional event exits `0` with empty stdout; `{ "injectSteps": [] }` is emitted only after initialized-project resolution succeeds but the invocation is later or no context applies.
- **Codex:** `$CODEX_HOME/config.toml` has one managed inline nested `UserPromptSubmit` command `harnix context --platform codex`, timeout 5 and `additionalContextLimit = 2500`. Keeping the hook in the inline TOML source avoids Codex's mixed `hooks.json`/`config.toml` startup warning; unchanged legacy JSON is migrated conservatively. Output is valid nested `hookSpecificOutput` or plain developer context according to the current schema; Windows uses a constant launcher form only after shim-resolution smoke evidence.

- **Claude Code:** `~/.claude/settings.json` has two owned groups running `harnix context --platform claude`, timeout 5: `harnix-context` in `hooks.UserPromptSubmit` (plain developer context on stdout) and `harnix-repo-map-hint` in `hooks.PreToolUse` with matcher `Grep|Bash|PowerShell|Task|Agent`. The command branches on `hook_event_name`: a `PreToolUse` event with Grep, a recursive `grep`/`rg` or a PowerShell `Select-String` (alias `sls`) over a recursive listing or wildcard path, whose pattern is one identifier (`[A-Za-z_][A-Za-z0-9_]{2,79}`, optionally wrapped in `\b`) in an initialized project prints exactly `{ "hookSpecificOutput": { "hookEventName": "PreToolUse", "additionalContext": "<static reminder naming harnix repo-map --refs> " } }`; every other case (text or regex pattern, another tool, another platform, outside a project, malformed input) exits `0` with empty stdout; when `tool_name` is the subagent tool (`Task`, or `Agent` on some builds), the same `additionalContext` carries the three-line delegation preamble (repo-map first, read-only, report `file:line`). A Bash or PowerShell command that pipes `harnix skill ...` into `head`, `tail`, `sed` or `Select-Object` gets one static line telling the agent to read the skill whole (from 2.44.4). It never returns `permissionDecision`, writes nothing (no session-cache slot), reads no cache and runs no repo-map.

Repository excerpts in every platform payload use the same explicit untrusted-data opening/closing boundary. Boundary and omission disclosure count toward the character cap; trimming preserves the closing marker and never expands the selected path set. Fixtures cover malicious README/comment/generated data, duplicate/oversized input, fake secret/traversal and nested-root noise, plus non-Harnix no-op, corrupt/malformed optional input, Unicode/spaces, nested Git/non-Git discovery, Antigravity zero/one/multi-root selection and ambiguity, bounded output, Codex Windows resolution, and cold-path performance (median <300ms, p95 <750ms, no sample >1s).

### 4.25 Common CLI result semantics

Mọi public command dùng stderr cho actionable error/warning và stdout cho exactly one JSON document. Exit `0` là success/clean intentional no-op/dry-run; exit `1` là operation hoặc diagnostic hoàn tất nhưng có actionable finding/conflict/failure; exit `2` là invalid usage/config/schema/root hoặc deterministic internal failure. Public command và hidden `workflow` throw trước normal result dùng exact envelope dưới đây trên stdout và cùng redacted `message` trên stderr; `hint` (tùy chọn) nêu lệnh đúng, giá trị hợp lệ hoặc id hợp lệ gần nhất, tách từ dòng `Gợi ý:` của message hoặc gợi ý của Commander. Chỉ hook `context` không emit envelope để giữ hook protocol:

```ts
interface PublicCliErrorV1 {
  generator: "harnix";
  schemaVersion: 1;
  ok: false;
  error: {
    exitCode: 1 | 2;
    message: string;
    hint?: string;
  };
}
```

Không in secret values, stack trace mặc định hoặc machine-specific absolute path trong generated output; global output uses logical paths such as `~/.kiro/...` and `$CODEX_HOME/...`. Project `update` returns sorted `created`, content `updated`, metadata-only `metadataUpdated`, `preserved`, `deleted` và `obsolete`; một path metadata-only không được claim là content update. `setup` returns the Phase 6 `GlobalSetupResult` with scope `user`, per-platform readiness and created/updated/unchanged/preserved/warnings. Readiness khác `installed` hoặc warning không rỗng được ghi actionable lên stderr và trả exit `1`; clean `installed` trả `0`. `upgrade` always returns `{ installed: string, available: string|null, command: string[], applied: boolean }`; absent injected lookup means offline `available:null`, and only explicit `--apply` invokes the fixed npm executable/argument array. `init` is always non-interactive and emits one `InitProjectResult` with project status, developer, sorted languages/technologies, bounded `detection.matches`, and sorted created/updated/unchanged/preserved/warnings arrays. Existing projects return empty detection matches because init does not rescan; new/dry-run projects report pre-override evidence and warnings identify overridden facets. `status` (with `--explain` subsuming the former `checks`/`audit` projections), `tasks`, `context-report` and repo-map impact return the bounded read-only projections in §§4.5D/4.5F–G/4.5I–K; `resume` uses the pointer-only mutation in §4.17. No-active/missing-cache cases follow their stable result contracts. `--yes` is not part of the public init syntax; a hidden no-op compatibility alias may remain for v0.5 callers.
## 5. Phase 0 — Documentation và baseline checkpoint

### Task 0.1: Chuẩn hóa PRD

**Modify:** `docs/HARNIX_PRD.md`; **create:** `docs/HARNIX_WORKFLOW.md`

- [x] Đổi public identity Trellis Pro thành Harnix.
- [x] Đổi monorepo/two-package thành single-package architecture.
- [x] Đổi CLI/path/template namespace sang Harnix.
- [x] Thêm Codex, migration, doctor, context budget, learning và safety requirements từ master prompt.
- [x] Giữ mục nguồn gốc Trellis/PRD history và link repository Harnix.
- [x] Scan PRD để Trellis chỉ còn ở attribution/migration/history.
- [x] Review workflow Trellis/Superpowers và khóa canonical state machine, gates, artifacts, rollback, finish/continue semantics.

### Task 0.2: Reconcile clean Harnix Git baseline

**Inspect:** Git root/branch/remotes, working tree, `docs/**`, frozen upstream records.

- [x] Repository hiện là Git Harnix mới trên branch `main`, chỉ có remote `origin = https://github.com/tamtiger/harnix.git`; không còn Trellis HEAD/upstream hoặc mass deletion state.
- [x] Trellis/ECC/Superpowers provenance được giữ bằng frozen SHA/URL/license trong `UPSTREAM_BASELINE.md`, không cần giữ Trellis Git metadata trong active repository.
- [x] Xác minh working tree chưa có production scaffold; chỉ `docs/` là untracked user-owned baseline.
- [x] Stale-branding scan sẽ phân biệt allowed attribution/research/migration/license/history với forbidden generated/public output.

### Task 0.3: Documentation and implementation-readiness gate

- [x] Review `HARNIX_PRD`, `HARNIX_WORKFLOW`, `UPSTREAM_BASELINE`, `HARNESS_RESEARCH`, `UPSTREAM_MAPPING` và plan này.
- [x] Kiểm repository URL, frozen SHA/license/date, platform versions và footprint arithmetic.
- [x] Khóa config/manifest/task/context/journal/doctor schemas cùng workflow transitions.
- [x] Khóa platform surface contract trước configurator implementation.
- [x] Định nghĩa executable package scripts cho acceptance, smoke, performance, footprint và release scan.
- [x] Xác nhận không có production code/scaffold trước Phase 1.

**Exit criteria:** documentation contracts nhất quán; user request “update toàn bộ để có thể implement” cho phép bắt đầu Phase 1 sau khi update này được verify. Không cần approval lặp lại giữa phase trừ khi xuất hiện product decision/authority blocker mới.
## 6. Phase 1 — Single-package foundation, init và basic setup

Phase 1–5 task checkmarks below are historical delivery evidence. Their former project-local platform output is legacy inventory, not a current normative setup requirement; Phase 6 contracts in section 9B and `GLOBAL_SETUP_REFACTOR_PLAN.md` supersede it.

### Task 1.0: Freeze platform adapter contracts

**Inputs:** local verified installations on 2026-08-05 and official/current platform documentation where available.

- [x] Kiro baseline: `kiro-cli-chat 2.14.2`; project output is `.kiro/skills/harnix-*/SKILL.md`, `.kiro/steering/harnix.md` and one `.kiro/hooks/harnix-context.kiro.hook`. Frozen context hook uses `promptSubmit -> runCommand`; successful stdout is agent context.
- [x] Antigravity baseline: `agy 1.1.1`; public flag/name is `--antigravity`, physical project namespace is `GEMINI.md` + `.gemini/skills/harnix-*`. Release v1 does not generate Antigravity settings/hooks because no authoritative project-local schema has been verified; user-level `.gemini` state remains out of scope.
- [x] Codex baseline: `codex-cli 0.139.0`; project output is a managed root `AGENTS.md` block, `.agents/skills/harnix-*`, structurally merged Harnix-owned `.codex/config.toml` keys and exactly one official-schema `.codex/hooks.json` `UserPromptSubmit` handler with `commandWindows`.
- [x] Platform version drift is a revalidation trigger, not permission to silently change generated schema; record any deviation with date/source and update snapshots.


### Task 1.1: Package/tooling scaffold

**Create:** root `package.json`, TypeScript/tsup/Vitest/ESLint config, `src/{cli,index}.ts`, license/notice/readme.

- [x] Write packaging invariant test first: exactly one publishable `package.json`, no workspace file, one `harnix` bin.
- [x] Scaffold package with Node >=18 and ESM.
- [x] Lock package scripts: `build`, `format`, `format:check`, `lint`, `typecheck`, `test`, `test:unit`, `test:integration`, `test:migration`, `test:platform`, `test:workflow`, `test:safety`, `test:acceptance`, `pack:check`, `smoke:tarball`, `measure:init`, `measure:footprint`, `scan:release`.
- [x] Phase 1: `test:acceptance` orchestrates the implemented unit/integration/migration/platform/workflow/safety suites; `pack:check` produces exactly one tarball under `.artifacts/` without global mutation.
- [x] Phase 4 extension: add clean/seeded Doctor JSON fixtures to `test:acceptance`, then have smoke/release scripts consume the checked tarball and isolated fixtures.
- [x] Build minimal CLI help and non-zero usage errors.
- [x] Verify `pnpm install --frozen-lockfile --ignore-scripts`, build, lint, typecheck and minimal tests (pnpm 11 no-workspace policy).

### Task 1.2: Root/path and atomic primitives

**Create:** `src/utils/{paths,atomic-write}.ts`

**Tests:** `test/unit/utils/{paths,atomic-write}.test.ts`

- [x] RED tests for nested Git root, worktree root, Unicode/spaces, non-Git fallback, traversal and symlink/junction escape.
- [x] Implement Node path APIs + argument-safe Git lookup; never shell-concatenate paths.
- [x] RED tests for atomic success, interrupted replacement, bounded transient Windows rename retry and temp cleanup.
- [x] Implement sibling temp write + atomic replacement; on Windows retry only transient `EPERM|EACCES|EBUSY` with the fixed bounded `10,25,50,100 ms` schedule, then fail with the original error.

### Task 1.3: Detection

**Create:** `src/core/stack/detection.ts` (moved from `src/utils/detection.ts` by `restructure-code`); fixture repositories.

- [x] RED tests for C#/.NET/ABP, NestJS, Python, Java/Spring, Go, React, Vue and monorepo.
- [x] Test ignored `node_modules/vendor/bin/obj/dist/build` trees and agent/tooling namespaces (`.agents`, `.kiro`, `.gemini`, `.trellis`, `.understand-anything`).
- [x] Detect package manager and available verification scripts without executing them.
- [x] Return deterministic sorted languages/packages/commands.

### Task 1.4: Config schema and init

**Create:** `src/core/config/**`, `src/commands/init.ts`, Harnix base templates.

- [x] RED config tests implement exact 4.1 types/invariants, valid/corrupt/future schemas and compatible unknown-key round-trip preservation.
- [x] RED CLI tests for zero-option non-interactive init, optional `--user`/`--languages` overrides, per-path status output and idempotence.
- [x] Init creates only required files plus a small root `AGENTS.md` bootstrap for AI agents; task/journal directories are lazy, and no duplicate `.developer`, runtime scripts or platform hook/settings are created.
- [x] Existing `AGENTS.md`, specs/config/tasks/journals remain untouched; the bootstrap is managed conservatively and preserves user edits (from 2.47.0-dev.1 only the marker block of `AGENTS.md` is owned: `harnix update` refreshes an outdated clean block, keeps the text outside it, backs up an edited legacy file to `.harnix/tmp/backups/` before migrating it and reports `agentsFile`).
- [x] Performance test uses a representative local fixture and requires <5 seconds.

### Task 1.5: Legacy preview (superseded for runtime)

**Create:** `src/migration/discovery.ts`, preview model.

- [x] Historical compatibility code and tests remain for provenance.
- [x] Current `init` ignores legacy markers and always manages only `.harnix`.
- [x] `--dry-run` output is stable and machine-testable.

Product decision supersession: Harnix no longer exposes legacy detection or migration through the runtime init/doctor flow. Existing Trellis files remain untouched.

### Task 1.6: Basic Kiro/Codex setup from frozen contracts

**Create:** `src/commands/setup.ts`, configurator interface, minimal `kiro.ts`/`codex.ts`, templates and schema snapshots.

- [x] Require at least one platform flag; accept multiple flags; `--antigravity` is recognized but its writer lands in Task 3.5.
- [x] Validate config before any platform write.
- [x] Kiro emits exactly the Task 1.0 project paths and one schema-valid `.kiro.hook`; selected-language output only.
- [x] Codex preserves arbitrary `AGENTS.md` outside managed markers, emits valid repo skills and uses one `.codex/hooks.json` representation.
- [x] No configurator writes user-level state, machine paths, credentials or runtime copies.
- [x] Rerun produces byte-identical managed output.

**Phase 1 gate:** [x] focused unit/integration tests green; build/lint/typecheck green; no unsupported public branding in new output. Verified on 2026-08-05 with `pnpm install --frozen-lockfile --ignore-scripts`, build, lint, typecheck, 44 tests, `test:acceptance`, `pack:check`, branding scan and `git diff --check`.

## 7. Phase 2 — Core workflow data, context và managed ownership

### Task 2.1: Versioned managed manifest

**Create:** `src/utils/{hashing,managed-files}.ts`

- [x] RED schema + ownership-state tests implement 4.3: create/update/preserve/deleted/obsolete unchanged/obsolete modified.
- [x] Normalize CRLF for content hash while preserving desired output bytes.
- [x] Reject corrupt/future manifest, unsafe keys and external symlinks.
- [x] Atomic manifest replacement and rollback tests.

### Task 2.2: Task state

**Create:** `src/core/tasks/**`

- [x] Implement exact 4.5 task/criterion/validation/evidence/blocker schema and `HARNIX_WORKFLOW.md` semantics; do not add implicit Git fields.
- [x] Test create/read/update/archive, malformed/future state and active task resolution.
- [x] RED transition/gate tests: planning → ready → in_progress → verifying → completed; blocked resume; debugging/replan checkpoint; illegal jump fail closed.
- [x] Full mode adds `prd.md`/`plan.md`, conditional `design.md`/`research`; Lite does not create empty ceremony files.
- [x] No Git branch/commit/PR fields required by core behavior.

### Task 2.3: Context ranking and budgeting

**Create:** `src/core/context/**`

- [x] RED ranking tests lock 4.6 additive scores, tie-break, pin, task reference, active package/path, bounded language-or-technology profile bonus and guide priority.
- [x] RED tests for dedupe, deterministic ties, budget boundary and omitted-files disclosure.
- [x] Persist optional per-state `context.json`; Lite may keep small relevant-path refs in `task.json` without a second artifact.
- [x] Explicit full-context override bypasses budget but retains source list.
- [x] Context output is bounded and never executes included text.

### Task 2.4: Journal and learning

**Create:** `src/core/journal/**`, `learning.ts`

- [x] Test newest-first search, query/user/limit, Unicode/spaces, missing workspace and malformed entries.
- [x] Implement exact 4.9 candidate dedupe, occurrence, confidence formula and proposal threshold.
- [x] Test recurrence/explicit promotion gates and reviewable spec write.
- [x] No automatic hidden/global promotion.

### Task 2.5: ECC/Harnix rule seeding

**Create:** concise common + target packs under `src/rules/**` and attribution metadata.

- [x] Golden tests assert only detected relevant packs are emitted.
- [x] Framework pack precedence over common.
- [x] React web excludes React Native.
- [x] Attribution scan covers copied/adapted MIT content.

**Phase 2 gate:** [x] all Phase 2 focused tests green; init/update idempotent; modified user files preserved; context disclosure verified. Verified with 53 unit tests, full acceptance suites, typecheck, lint, and diff check.

## 8. Phase 3 — Workflow skills and platform parity

### Task 3.1: Core skills

**Create:** generated workflow template từ canonical doc; source thật `src/skills/harnix-*/SKILL.md` cho `harnix-plan`, `harnix-implement`, `harnix-verify`, `harnix-debug`, `harnix-review`, `harnix-research` (overhaul D4: sáu skill; tên cũ là alias trong `legacySkillAliases`).

- [x] Generated `.harnix/workflow.md` giữ đúng state/transition/gate semantics và được managed-until-edited.
- [x] Eval Bypass không tạo task; Lite/Full tạo đúng artifact contract.
- [x] Eval lite/full/ambiguous/forced routing.
- [x] Full output contains acceptance criteria, material-unknown research decision and decision-complete plan.
- [x] Explicit implementation request proceeds after ready gate without duplicate approval; plan-only request stops at `ready`.
- [x] Implement loads scoped context and records checkpoints.
- [x] Check enforces compliance stage before quality/security stage.
- [x] Finish requires fresh verification, journals evidence and never commits.
- [x] Continue routes from persisted status/checkpoint, loads minimum relevant state and fails closed on corrupt/future task state.
- [x] Generated workflow and every skill state incoming status, persisted transition/checkpoint, and exit/handoff; planning is written before product edits and plan-only work remains at persisted `ready`.
- [x] Project profile values are discovery seeds; current repository evidence and bounded task relevance control context selection.
- [x] Latest Bypass is classified before active-task access; explicit Harnix status stays bounded/read-only, and hidden preflight returns privacy-safe stage metadata with `ready -> await`, stale-context Continue and retry-limit Stop precedence.
- [x] V2 draft obligations converge before first ready; audited replay-safe `contractRevision` preserves evidenced definitions and replaces failed checks by new IDs.
- [x] Release preparation is resume-aware and occurs before verification; Finish is product-read-only.

### Task 3.2: Research/debug skills

**Create:** `harnix-research`, `harnix-debug`.

- [x] Eval research activates only for defined material unknowns.
- [x] Research findings retain source/date/task attribution, conclusion, and remaining uncertainty.
- [x] Debug eval enforces reproduce/evidence/root cause/single hypothesis/regression sequence.
- [x] Three failed hypotheses trigger architecture reassessment.
- [x] One automatic remediation round is the hard cap; any failed rerun stops, while an identical fingerprint is only the strongest reason code.

### Task 3.3: Adaptive TDD and verification evals

- [x] Behavior change routes RED–GREEN–REFACTOR.
- [x] Docs/trivial wiring/generated snapshot exception records reason and alternate verification.
- [x] Stale or inferred output cannot satisfy completion.
- [x] Partial verification cannot support a broader claim; evidence stores check, time, result/exit and summary.
- [x] YAGNI prevents unrequested framework/generalization.
- [x] Matching v2 passes are reused, only pending/failed/stale/affected checks rerun, and TaskRecord-v2 content freshness does not age-expire.

### Task 3.4: Codex native parity

**Create:** finalized `src/configurators/codex.ts`, Codex templates/tests.

- [x] Preserve user `AGENTS.md`; managed markers never duplicate.
- [x] Repo skills at `.agents/skills/harnix-*` pass frontmatter/schema tests.
- [x] Structurally merge only Harnix-owned `.codex/config.toml` keys.
- [x] Use exactly one current hook representation; test bounded output, safe commands, Windows override, trust guidance and nested worktree root.
- [x] Optional roles cannot become core dependency.
- [x] Preserve user-owned `.codex` files and unrelated config.

### Task 3.5: Kiro and Antigravity parity

- [x] Revalidate Task 1.0 snapshots only when installed version/current authoritative behavior differs; record date/source for deviations.
- [x] Preflight `agy --version`; missing executable yields an actionable readiness warning, while fixture/injected runner keeps tests deterministic.
- [x] Antigravity emits only managed project `GEMINI.md` and `.gemini/skills/harnix-*`; do not generate unverified settings/hooks or touch any user-level `.gemini` state.
- [x] Kiro finalized output remains schema-compatible with the frozen `.kiro.hook` fixture.
- [x] Generate equivalent core/optional workflow behavior and relevant rules across both adapters.
- [x] Multi-platform setup has no path collision or duplicate execution; no absolute machine path appears in output.

### Task 3.6: Remove stale upstream surfaces

- [x] Remove unsupported adapters, agents, scripts, packages, imports and tests.
- [x] Add negative scans for forbidden branding/surfaces.
- [x] Preserve allowed research/migration/license occurrences only.

### Task 3.7: Technique skills and project extension point (Overhaul D5, task add-technique-skills)

**Create:** `src/skills/harnix-verification-gap/SKILL.md`, `src/skills/harnix-bugfix-preserve/SKILL.md`, `src/skills/harnix-flaky-test/SKILL.md`, `src/skills/harnix-migration-safety/SKILL.md`, `src/skills/harnix-security-lens/SKILL.md`, `src/core/spec/project-skills.ts`.

- [x] Đúng 5 technique-skill được ship (5–10 theo D5), mỗi skill trích dẫn bằng chứng cụ thể từ `external-research.md`.
- [x] Frontmatter và format chuẩn Agent Skills, cài vào global skill sink của 6 platform qua `globalSkillDesiredFiles`, không đi qua `preflight.nextStage`.
- [x] Ranh giới rõ ràng: không trùng lặp với guides hay 6 workflow stage-owners.
- [x] Mở `.harnix/spec/skills/` làm extension point cho dự án tự thêm skill riêng; `harnix skill` hỗ trợ discover và đọc custom skills; có fixture test kiểm chứng.

**Phase 3 gate:** [x] workflow evals and platform snapshots green; setup parity/idempotence green; public/output branding clean. Verified with fresh acceptance, typecheck, lint, and diff check.

### Phase 3 hardening: canonical skill sources (2026-08-13)

- [x] RED chứng minh source `src/skills/harnix-*/SKILL.md` chưa tồn tại và prose bị duplicate trong `workflow.ts`.
- [x] Bảy source canonical adapt behavior đã chọn từ frozen Trellis/ECC/Superpowers, có trigger frontmatter, semantic `metadata.version` đồng bộ package release, activation guard, incoming/persist/exit và provenance.
- [x] Raw Markdown được nhúng vào bundle; Kiro/Antigravity/Codex render byte-identical content và không còn renderer skill guard riêng.
- [x] Focused source/workflow/platform tests green.
- [x] Forward behavior eval, typecheck, lint, build, platform/setup suites, pack/tarball/release gates và fake-home update đều green trước khi đóng hardening slice.

## 9. Phase 4 — Lifecycle, migration, doctor và release polish

### Task 4.1: Update

- [x] Materialize desired template set from config/platform/language.
- [x] Apply managed ownership state machine.
- [x] Report user-deleted files and require explicit restore path.
- [x] Never touch tasks/journals/unrelated files.

### Task 4.2: Upgrade

- [x] Report installed and always-present `available: string|null`; default offline CLI uses `null`, while an authorized host can inject a lookup.
- [x] Present safe npm upgrade path for `@tamtiger/harnix`.
- [x] Use `execFile` argument arrays and injected version/network/process dependencies.
- [x] Tests prove no network/install process is invoked unless injected fake permits it.

### Task 4.3: Uninstall/purge

- [x] Default removes unchanged managed platform files/blocks only.
- [x] Preserve `.harnix` data, modified injections and user files.
- [x] Purge lists exact targets and requires confirmation unless intentional `--yes`.
- [x] Refuse filesystem/repo unsafe roots and external symlinks.
- [x] Legacy sources require separate verified cleanup option.

### Task 4.4: Safe migration

Historical implementation retained for provenance and isolated migration tests; it is not part of the public Harnix runtime path.

- [x] Preview discovery and conflict plan.
- [x] Stage copy/transform into temporary sibling.
- [x] Re-baseline namespace/hash ownership conservatively.
- [x] Verify config/spec/task/journal counts/hashes before atomic activation.
- [x] On failure remove only owned staging and leave legacy source unchanged.
- [x] Cleanup only after explicit option and verified migration.

### Task 4.5: Mem

- [x] Query/user/limit/json contract and stable JSON.
- [x] Missing/malformed/Unicode cases degrade gracefully.
- [x] Include candidate confidence/evidence without promotion.

### Task 4.6: Doctor/fix

- [x] Implement deterministic checks: schemas, manifest ownership, missing/modified/obsolete, duplicate/legacy injections, skill frontmatter, hooks, trust drift, unsafe paths, attribution, platform drift, secrets, permissions and injection-prone commands.
- [x] Redact secret values.
- [x] `--fix` emits plan then repairs only safe managed issues.
- [x] Never modify specs/tasks/journals/secrets/sensitive permissions/user-modified files.
- [x] Stable 4.23 JSON ordering/redaction and 4.25 exit codes locked by fixtures.

### Task 4.7: Packaging, performance và footprint

- [x] Implement and verify `pack:check`; tarball contains only intended dist/runtime/templates/licenses/notices and exactly one package/bin.
- [x] Implement `smoke:tarball` with isolated install plus init/setup each platform and multi-platform.
- [x] Implement `measure:init` with documented fixture/repetitions and <5-second worst-run gate.
- [x] Implement `measure:footprint` using `UPSTREAM_BASELINE.md` definition; gate ban đầu là giảm >=50%, thay bằng ngân sách byte từ 2.22.2 và bỏ hẳn ngân sách từ 2.24.0 (quyết định của người dùng ngày 2026-10-30); lệnh chỉ đo và in, `reduction` chỉ là số tham khảo.
- [x] Implement `scan:release` for secrets, machine paths, required TODOs, forbidden branding/surfaces, second package/workspace, dead packaged imports and duplicate hooks.
- [x] `test:acceptance` orchestrates all non-packaging suites and doctor fixtures; every script propagates non-zero exit on gate failure.

**Phase 4 gate:** [x] all acceptance commands and smoke/safety/performance/footprint checks green with fresh output (2026-08-07: 87 tests, tarball smoke for Kiro/Antigravity/Codex/all, 471 ms worst init, 98.99% footprint reduction).

## 9A. Phase 5 — Review remediation and contract hardening

The 2026-08-10 repository review found lifecycle and persisted-state gaps that were not exercised by the historical Phase 4 suite. The authoritative finding list, implementation order, regression strategy, and completion evidence are maintained in [`REVIEW_REFACTOR_PLAN.md`](./REVIEW_REFACTOR_PLAN.md).

- [x] P0 data safety and workflow correctness complete.
- [x] P1 lifecycle and diagnostic completeness complete.
- [x] P2 harness quality, performance, and dependency hygiene complete.
- [x] Fresh section 11 acceptance sequence and dependency audits pass (runtime audit clean; one documented Low development-only exception remains time-bounded).

Historical Phase 1–4 checkmarks record their original checkpoints; they do not supersede Phase 5 regression evidence.

## 9B. Phase 6 — User-global platform integrations (complete in the authorized scope)

Yêu cầu ngày 2026-08-11 thay đổi `setup` từ project-local sang user-global cho Kiro, Antigravity và Codex. G0–G9 và phần automated của G10 đã hoàn tất; các checkmark Phase 1–5 chỉ mô tả behavior cũ đã hoàn tất. Dated manual evidence ngày 2026-08-13 được giữ làm lịch sử. Revalidation disposable ngày 2026-08-18 chứng minh `agy` implicit routing/no-op sau rule migration nhưng print mode vẫn load 0 hook file; Kiro/Codex fake profiles thiếu login và Codex pending trust. Current activation chỉ được claim theo fresh surface evidence, không suy từ historical run hoặc file presence.

Cấu trúc module sau `add-platform-registry` (D15): bảng nền tảng nằm trong `src/core/platform/registry.ts` (dữ liệu) và `user-paths.ts`; engine reconcile global được tách theo mối quan tâm trong `src/core/global/` (`types`, `manifest`, `discovery`, `desired`, `reconcile`, `obsolete`, `transaction`, `managed-files` entry, `targets`, `locking`, `setup`, `update`, `uninstall`, cùng `managed-json`, `managed-markers`, `managed-error`); bảng quyết định ownership dùng chung cho project và global ở `src/core/managed/decision.ts` (`project-files.ts` là adapter project); doctor ở `src/core/doctor/` (`findings`, `project*`, `global*`, `doctor`). `src/commands/{setup,global-update,global-uninstall,doctor,global-doctor}.ts` chỉ còn wiring: chúng inject `configuratorPlans()` (desired files và member matchers từ `src/configurators`), phiên bản và các lookup. Output công khai và các contract Phase 6 dưới đây không đổi.

Trong phạm vi Phase 6, constraint cũ “không global config mutation” và các frozen project-local platform paths bị supersede bởi explicit, Harnix-owned user-global customization. Các cấm đoán về global runtime, memory, credential, MCP, permission mutation, telemetry và silent network vẫn giữ nguyên.

Kế hoạch, official path/schema snapshot, migration policy, work breakdown và acceptance gate nằm tại [`GLOBAL_SETUP_REFACTOR_PLAN.md`](GLOBAL_SETUP_REFACTOR_PLAN.md).

- [x] G0 cập nhật toàn bộ normative documentation contracts theo thiết kế đã duyệt.
- [x] G1–G3 thêm isolated-home tests, safe user paths, global ownership/locking/rollback.
- [x] G4–G6 chuyển Kiro, Antigravity Desktop/CLI và Codex sang official current user-global surfaces.
- [x] G7–G8 tách lifecycle global/project và cleanup project-local integration cũ một cách explicit; legacy cleanup chỉ có thể xóa standalone path đúng source/path do manifest v1 chứng minh, còn root/shared file chỉ inventory.
- [x] G9 cập nhật templates/AGENTS guard, release scripts và chạy full automated acceptance với fake-home/project fixtures.
- [x] G10 historical manual disposable-profile/tool-session smoke đã hoàn tất trong authorized scope; revalidation 2026-08-18 giữ current status conservative per surface và không dùng login/trust bypass.
- [x] Revalidation 2026-08-18: global Kiro steering, Antigravity rule và Codex AGENTS block bắt buộc implicit routing cho ordinary prompt không nhắc Harnix; Antigravity chuyển sang always-on `rules/AGENTS.md` không frontmatter, với ownership migration xóa file cũ không đổi và preserve file cũ đã sửa.

## 9C. Workflow freshness hardening — C1–C3

Nghiên cứu ngày 2026-08-14 tại task `20260814-081624-harness-capability-research` bổ sung guardrail resume/completion mà không mở rộng platform hoặc runtime service.

- [x] C1: deterministic `contextDrift` projection và stale-context `replan` routing.
- [x] C2: TaskRecord v2 coverage graph, criterion/check evidence intersection, exact v1 compatibility và explicit replan migration.
- [x] C3: canonical verification inputs, hidden snapshot, save-time race check, immutable sidecar và finish-time recomputation.
- [x] C1–C3 focused unit/workflow/migration/Doctor fixtures green.
- [x] Đồng bộ release metadata và chạy fresh exact acceptance mục 11 trước khi đóng hardening.

## 9D. Repository review/refactor continuation — F1–F9

Yêu cầu ngày 2026-08-14 xác nhận skill content version chỉ là một slice nhỏ và đợt review/refactor toàn repository phải tiếp tục. Audit matrix, root cause, disposition và focused evidence nằm trong active Harnix task `20260814-142615-repository-review-refactor-continuation`.

- [x] F1–F2: harden managed JSON/marker preflight, prototype-safe JSON tree và idempotent stable selector.
- [x] F3: mở rộng public redaction/release scanning cho machine paths và unquoted high-signal secrets.
- [x] F4–F5: sửa repo-map containment, deterministic code-unit ordering và positive-integer limits.
- [x] F6: dùng strict existence probe bảo toàn mọi existing node và propagate non-`ENOENT` failure.
- [x] F7–F9: hợp nhất bounded stdin/safe glob và tách pure marker/JSON khỏi transaction hotspot.
- [x] Fresh required checks, exact acceptance mục 11 và dependency audits pass trên current tree ngày 2026-08-14; global lifecycle/smoke chỉ dùng fake/disposable homes.

## 9E. Adopted harness capabilities — CAP-01–CAP-04

Research task `20260818-140304-harness-capability-landscape` selected four bounded capabilities for the Full implementation task `20260818-214545-context-selection-freshness`.

- [x] CAP-01: context selection-basis sidecar, drift projection, legacy/cache/hook compatibility.
- [x] CAP-02: bounded deterministic ready-trace audit, hidden action and Full readiness enforcement.
- [x] CAP-03: untrusted learning serialization/hash/risk metadata and redacted no-fix Doctor finding.
- [x] CAP-04: safe bounded dependency graph, default ranker v2, v1 rollback and ranking eval.
- [x] Cross-CAP canonical docs/skills/templates, patch release, two-stage review and exact acceptance.

## 9F. Harness UX observability, navigation, audit and provenance — HX-STATUS-01/HX-NEXT-01/HX-TASKS-01/HX-IMPACT-01/HX-AUDIT-01/HX-PROVENANCE-01

Research task `20260826-132459-harness-ux-research-improvements` revalidated the three frozen upstreams, screened 12 current harness repositories and deep-dived 8 using primary mechanism sources plus real-usage signals. Frozen ownership refs remain unchanged; dated current observations live in `UPSTREAM_BASELINE.md` §2.1 and task research.

- [x] HX-STATUS-01: public bounded read-only `harnix status`, nearest initialized ancestor, no-active success, aggregate acceptance/check/context projection và private-field omissions.
- [x] HX-NEXT-01: deterministic next-action precedence, ordered attention và TaskRecord v1 age/v2 digest freshness classification.
- [x] HX-TASKS-01: resilient bounded `harnix tasks`, independent record validation, active pin, exact filter/order/partial semantics và private-body omission.
- [x] HX-IMPACT-01: cache-only exact-path `repo-map --impact`, bounded cycle-safe dependency/dependent traversal, deterministic direction limits và stable failure states.
- [x] HX-AUDIT-01: public read-only audit projection (now `harnix status --explain` → `explain.audit`), exact Full ready-trace plus completion-freshness projection, stable blocker IDs và no-execution/no-mutation semantics.
- [x] HX-PROVENANCE-01: canonical `HARNESS_FEATURE_PROVENANCE.json` backfill với exact-schema/source/ref/date/license/evidence/adaptation/path regression.
- Completion gate: đồng bộ generated workflow và patch release, rồi chạy compliance-before-quality review cùng fresh exact acceptance mục 11.

## 9G. Task recovery và explainability — HX-RESUME-01/HX-CONTEXT-REPORT-01/HX-CHECKS-01

Research task `20260826-154348-harness-feature-expansion` revalidated current primary mechanisms và usage signals, tái hiện ba local gaps rồi chỉ chọn adaptation vượt fit/privacy/license hard gate. Transcript/session store, Git rewind, daemon notification, fuzzy task-body indexing và automatic model-context ownership tiếp tục nằm ngoài scope.

- [x] HX-RESUME-01: exact unfinished-task `harnix resume`, dry-run, bounded validation, collision fail-close và pointer-only atomic mutation.
- [x] HX-CONTEXT-REPORT-01: shared effective-context builder cùng metadata-only `harnix context-report`, platform cap, drift/truncation và hidden-hook parity regressions.
- [x] HX-CHECKS-01: structured required-check classifier cùng read-only checks projection (now `harnix status --explain` → `explain.checks`), path-level freshness causes, output bounds/privacy và status/audit parity.
- [x] HX-PROVENANCE-02: registry IDs `context-selection-explanation`, `task-resume-recovery`, `verification-freshness-explanation` map immutable refs/licenses tới concrete code/test/docs paths.
- Completion gate: README/canonical docs/templates, patch release, compliance-before-quality review và fresh exact acceptance mục 11.

## 9H. Runtime self-audit improvements — HX-TARGET-01 and active-task snapshot self-exclusion

Task `20260826-165933-codex-harnix-runtime-audit` đọc historical Harnix/Codex evidence, chạy disposable scenario matrix và chọn first implementation slice theo impact-frequency-confidence-cost-risk. Replan khi verification phát hiện active TaskRecord tự nằm trong broad input glob đã bổ sung một repair hẹp cho snapshot self-reference. Cả `HX-TARGET-01` và repair này có origin `harnix-self-audit`; không dùng external harness behavior/code/content.

- [x] Canonical target-authority fragment khóa explicit user target trước ambient cwd/workspace, untrusted quoted/log/tool paths và no-fallback trên invalid explicit target.
- [x] Project AGENTS/workflow templates, Kiro/Antigravity/Codex global instructions và bảy canonical skill sources giữ cùng semantics/parity.
- [x] Deterministic contract fixtures cùng existing routing/internal-context/safety suites bảo vệ explicit-other-root, invalid/uninitialized, nested-default, untrusted-path và multi-root cases mà không thêm parser/API/hook write.
- [x] PRD/workflow/README/research/mapping ghi exact contract và self-audit ownership; external provenance registry/NOTICE giữ nguyên có regression.
- [x] Active task's exact `.harnix/tasks/<active-id>/task.json` và workflow-owned `verification-inputs.json` không tự đổi digest khi workflow append evidence/sidecar; `@task-contract` vẫn bind completion-relevant fields, matching historical/other task records và sidecars tiếp tục raw-hash, top-level sidecar v1 không đổi.
- [x] Structured 12-scenario target fixture khóa expected target, ambient-access canary và missing-target fail-closed semantics mà không biến test oracle thành runtime prompt parser.
- Completion gate: reconcile self-host workflow theo ownership, đồng bộ patch release/skill metadata/CHANGELOG, compliance-before-quality review và fresh exact acceptance mục 11.

## 9I. Workflow convergence and loop breaker — HX-CONVERGENCE-01

Task `20260827-152949-workflow-convergence-fix` xử lý self-audit về agent/template/skill guidance khiến docs-only hoặc verification work có thể quay lại cùng stage sau compaction. Origin là `harnix-self-audit`; không thêm external-derived behavior hoặc provenance entry.

- [x] Latest request routes before unrelated active state; explicit Harnix status remains bounded/read-only and hidden preflight adds `await|stop` without private prose.
- [x] V2 planning obligations converge before first ready; reasoned replan revision is audited, evidence-safe and replay-idempotent, while v1 monotonic compatibility remains intact.
- [x] Nested snapshot v2 adds planning-contract normalization; TaskRecord v2 uses content freshness without age treadmill and dual-reads historical nested v1.
- [x] Evidence is append-order immutable; pass reuse, one-remediation hard stop, skipped-evidence handling, context-drift breaker and Low/P3 residual-risk rules converge across runtime and skills.
- [x] Hidden save writes artifacts → sidecar → task commit marker with conservative compare-before-rollback, exact pointer recovery and no real-profile mutation.
- [x] Release preparation is resume-aware before verification; Finish is product-read-only; package-wide gates apply only when the task/release scope requires them.
- Completion gate: synchronize canonical docs/templates/seven skill versions and managed workflow ownership, then run compliance-before-quality review plus the fresh non-duplicative acceptance sequence in §11.

## 9J. Standalone read-only research routing

Task `20260828-110352-standalone-research-route` sửa self-audit consistency gap giữa Bypass routing và `harnix-research`. Origin là `harnix-self-audit`; không thêm external-derived behavior hoặc provenance entry.

- [x] Internal router nhận action `research` và route mutation-free request tới `harnix-research` với reason `standalone-research` trước khi consult active task.
- [x] Canonical `harnix-research` tách standalone read-only Bypass khỏi task-scoped Planning/Replan/Debugging, giữ persistence và handoff đúng từng profile.
- [x] Project/global generated instructions cùng Kiro, Antigravity và Codex giữ parity; standalone research không tạo/inspect/mutate task kể cả khi có unrelated active task.
- [x] PRD/workflow/README/research/mapping ghi contract và Harnix self-audit ownership; external provenance registry/NOTICE giữ nguyên.
- Completion gate: synchronize patch release, skill metadata, changelog và managed output, rồi chạy compliance-before-quality review cùng fresh exact acceptance sequence ở §11.

## 10. Required test inventory

| Suite | Required coverage |
|---|---|
| Unit | detection, config/task migrations, task status/index/resume/audit, shared effective context rank/budget/content+selection drift, required-check classifier and v3 input digest including exact active-task self-exclusion and free-form plan bookkeeping, legacy v1/v2 read adapter, retry chronology, ready gate, structured target scenario/ambient canaries, repo-map graph/ranker/impact, project/global manifests, permission-preserving atomic writes with bounded transient Windows rename retry, home/path containment, locks, conservative rollback, journal/learning safety, Doctor v2 |
| CLI integration | all fourteen public commands plus hidden preflight/save transport, bounded/no-write/private status/tasks/context-report/checks/audit, pointer-only resume/recovery from nested initialized paths, v3 digest freshness and legacy-schema staleness, contract-revision replay, artifact-task rollback, collision/malformed/privacy/truncation fixtures, project/global scope, setup outside a project, init repo-map creation, cache-only repo-map query/impact, idempotence, modified/deleted files, corrupt/future project/global schemas |
| Migration | discovery, dry-run, copy/transform, preservation, conflict, rollback, cleanup |
| Fixtures | independent C#/.NET/ABP, TypeScript/NestJS, PHP/CodeIgniter, Python, Java/Spring, Go, React web/Native exclusion, Vue, multilingual/multi-technology monorepo |
| Platform | Kiro user-global JSON hook + implicit steering, Antigravity Desktop/CLI `rules/AGENTS.md` snapshots/path migration and multi-root protocol, Codex user-global schema + implicit AGENTS block, no machine path |
| Codex | global AGENTS preservation, skills metadata, nested hooks Windows/Linux, `CODEX_HOME`/override/trust/duplicate coverage, user-owned files |
| Workflow eval | latest-intent routing before active state, ready-await/stale-continue/retry-stop preflight matrix, research, one-round debug breaker, TDD exception, reviews, evidence reuse, criterion-linked/digest verification without active TaskRecord self-invalidation, budget, product-read-only finish/continue, context replan, promotion, exact external-feature provenance/path registry |
| Safety | traversal/symlink/junction, hook no-op/injection, secrets, global uninstall confirmation, data preservation, collisions, locks and duplicate/legacy hooks |
| Packaging | one package/bin, tarball contents, fake-home + project smoke tests, forbidden project-local setup surface scan |

All filesystem tests use isolated temporary repositories **and injected disposable user homes**. Tests must not mutate real user configuration or call real install/network operations.

## 11. Acceptance command sequence

Task 1.1 phải tạo đúng các package scripts dưới đây. Chạy từ dependency state sạch; mỗi script ghi command, duration, exit code và summary. Scripts use isolated temporary repositories plus fake homes, never a real profile, and no real network outside explicit `pnpm install`/upgrade integration mock boundary.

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

`pnpm release:check` (`scripts/release-check.mjs`) chạy đúng chuỗi trên theo thứ tự, in từng lệnh kèm exit code và thời gian, dừng ở lệnh đầu tiên lỗi; `test/workflow/release-check.test.ts` so chuỗi trong script với khối này.

Script contracts:

- `format` / `format:check`: Prettier (`printWidth` 120, `endOfLine: auto`) ghi/kiểm `src/**/*.ts`, `test/**/*.ts`, `scripts/**/*.mjs` và các file cấu hình TS/JS ở gốc; `lint` chạy `pnpm format:check` trước rồi `eslint .` (typescript-eslint `recommendedTypeChecked`, `no-floating-promises`, `complexity` 20, `max-lines` 300). Tại bản phát hành 2.0.0, toàn bộ danh sách miễn trừ trong `eslint.config.mjs` (`OVERSIZED_SOURCE_FILES`, `COMPLEX_SOURCE_FILES`, `RELEASE_SCRIPT_EXEMPTIONS`) đã được dọn sạch hoàn toàn về rỗng `[]`; mọi file trong `src/` đều ≤ 300 dòng code và complexity ≤ 20.
- `test`: `vitest run --coverage` (provider v8, `@vitest/coverage-v8`) trên toàn bộ `test/**/*.test.ts`; sàn coverage `lines`/`statements` 96, `functions` 98.8, `branches` 90.5 nằm trong `vitest.config.ts` và chỉ được nâng lên, không hạ để một thay đổi pass; `testTimeout` 20 giây. Bố cục test được mô tả trong `test/README.md` và bị `test/unit/test-structure.test.ts` ép buộc (unit phản chiếu `src`, `integration/commands` phản chiếu `src/commands`, mọi file ≤ 400 dòng, dùng builder dùng chung, mọi module có test hoặc lý do, số test/assertion không giảm). Import dùng alias `src/...` và `test/...` (tsconfig `paths` + alias vitest) trong cả `src` và `test`; ESLint cấm import cha `../`.
- `test:acceptance`: alias của `pnpm run test` (toàn bộ unit/integration/migration/platform/workflow/safety test directories kèm coverage, gồm clean và seeded unsafe Doctor JSON fixtures). Acceptance sequence chạy đúng một lần `pnpm test` để sàn coverage trong `vitest.config.ts` được ép buộc; không chạy thêm các suite con. `test/workflow/package-contract.test.ts` bảo vệ điều này.
- `pack:check`: xóa/recreate project-local `.artifacts/` safely, chạy `pnpm pack --pack-destination .artifacts`, assert đúng một `@tamtiger/harnix` tarball và kiểm contents/license/runtime/templates.
- `smoke:tarball`: cài tarball đó vào two independent temporary roots: fake user home for global setup and one-or-more project fixtures for `init`/context; smoke từng Kiro/Antigravity/Codex và tổ hợp ba platform without a real profile.
- `measure:init`: chạy documented non-migration fixture nhiều lần, report median/worst wall-clock và fail nếu worst >=5 giây.
- `measure:footprint`: đo files/bytes theo `UPSTREAM_BASELINE.md`, report numerator/denominator và `reduction` (số tham khảo lịch sử); không fail theo byte vì không còn ngân sách (từ 2.24.0).
- `measure:tokens`: chạy một vòng đời Lite thật trong repo tạm với home cô lập (cần `pnpm build` trước), in một JSON số token `ceil(ký tự/4)` theo `alwaysLoaded`, `workflowDoc`, `skills`, `preflight`, `reads`, `hookContext` (planning và in_progress), `steps` (mỗi lệnh workflow có và không `--brief`) và `sessionLite` (chi phí một phiên Lite điển hình: `alwaysLoaded` + `workflowDoc` + `--schema` + skill `harnix-plan` và `harnix-implement` + preflight và hook context lúc planning; báo lỗi khi thiếu một số đo); thoát khác 0 khi một lệnh đo lỗi. Số đo thông tin, không phải gate acceptance.
- `scan:release`: scan tarball + generated fixtures cho forbidden branding/surfaces, stale project-local setup output, secrets, absolute machine paths, required TODO, second package/workspace, dead packaged imports và duplicate hooks.

Failure dừng gate và kích hoạt tối đa một systematic remediation round; sau fix chỉ rerun affected focused evidence rồi required gate. Failed rerun tiếp theo dừng automatic work. Previous/partial output không phải completion evidence.
## 12. Risk register

| Risk | Likelihood/impact | Mitigation/gate |
|---|---|---|
| Clean repository has no committed documentation baseline | Medium/Medium | Preserve user-owned docs; report untracked state; never auto-commit; implementation changes remain attributable by path/checkpoint |
| PRD old requirements leak into implementation | High/High | PRD normalization before scaffold; trace matrix review |
| Codex/Kiro/Antigravity surface drift | Medium/High | Official docs validation at implementation; schema snapshots; doctor drift checks |
| Hash manifest causes data loss | Medium/High | Conservative ownership, atomic writes, corrupt/symlink tests |
| Legacy migration partial state | Medium/High | Staging/verify/atomic activation/rollback/source preservation |
| Rule/skill bloat | High/Medium | Context budget, concise packs, footprint threshold, routing evals |
| License omission | Low/High | NOTICE/license scan and source metadata |
| Init CLI interaction makes CI flaky | Medium/Medium | Init has no prompt; optional `--user`/`--languages` give deterministic overrides; isolated integration tests |
| Upgrade tests call real network/install | Low/High | Inject dependencies; fail test on unexpected process/network |

## 13. Definition of done

Harnix chỉ hoàn thành khi:

- Mọi PRD criterion và adopted capability trace tới code/test.
- Tất cả command gates pass từ fresh output.
- Tarball cài và smoke được trên temp repositories.
- Setup runs from outside a Harnix project and writes only official user-global surfaces with dry-run/status, safe ownership, rollback and scoped uninstall.
- Doctor JSON v2 clean fixture pass; seeded unsafe/duplicate/legacy/global fixtures are detected and Codex is never claimed active before trust evidence.
- Tarball smoke uses a fake home plus project fixtures; disposable Windows profile smoke verifies discovery/activation/trust/uninstall after explicit authorization.
- Init <5 giây và footprint không bị giới hạn byte từ 2.24.0 (mốc giảm 50% so với Trellis là số tham khảo lịch sử từ 2.22.2).
- Không có second package/workspace, unsupported adapters, dead imports, secrets, accidental absolute paths, required TODO hoặc duplicate hooks.
- Trellis chỉ còn trong attribution/research/migration compatibility/license/history.
- Remaining limitation/deviation được ghi rõ, không được che bằng claim suy luận.

Sau documentation checkpoint này, implementation tiếp tục Phase 1–4 theo thứ tự; không chờ phê duyệt giữa phase trừ khi user yêu cầu checkpoint mới hoặc xuất hiện blocker về credential/authority/product decision không thể suy ra an toàn.

## 14. Repository map v1

Use `globby@^14.1.0` for Node-18-compatible, ignore-aware local inventory and `minisearch@^7.2.0` only for in-memory lexical candidates. Persist a validated, atomically replaced `.harnix/cache/repo-map-v1.json` with sorted relative paths, content hashes, bounded identifiers/headings/import targets/references (extractor version 2) and no raw source or absolute path. Fresh init and hidden internal refresh write; public `repo-map --query <text> [--limit <count>]` and exact-path `repo-map --impact <path> [--depth <1..3>] [--limit <1..20>]` are read-only and JSON-default. Project Doctor inventories missing/stale/invalid cache and safe `--fix` rebuilds it. Required fixtures cover non-Git/Git ignores, secrets, binaries, limits, symlink/junction escape, deterministic cache, query ranking, impact traversal/cycles/failure states, hook no-write, Node 18 ESM, footprint and release scans. Since 2.44.0 web-tree-sitter@0.25.10 is a third runtime dependency: the repo-map symbol extractor loads it lazily with dynamically imported C# and Rust grammars (@vscode/tree-sitter-wasm, a devDependency copied to dist/grammars by the tsup build, checked by pack:check and smoke:tarball) and falls back to regex when the grammar is absent; the hook never loads it.

## 15. Release 2.19.0: Enterprise Events, Brief Defaults, Multi-Workspace & Active Technique Skills

Epic `20261023-170406-enterprise-events-brief-defaults-and-multi-workspace` (phát hành `2.19.0`):
1. **Token Economy & Windows UX:** Mọi lệnh ghi workflow mặc định kích hoạt Brief Mode (`--brief`); hỗ trợ cờ `--full` khi cần in trọn vẹn task record; hỗ trợ cờ inline `--note` và `--reason` cho lệnh `workflow --transition`; tự động nhận diện BOM UTF-16LE & UTF-8 trên Windows PowerShell.
2. **AST C# Constant Resolution & Wrapper Tracing:** Bóc tách hằng số/property initializer từ các lớp `*Options.cs`; lọc bỏ các biến runtime rác; hỗ trợ cấu hình `events.producerWrappers` trong `.harnix/config.yaml` để truy vết caller của các wrapper method publish event.
3. **Multi-Workspace Root Repo-Map:** Hỗ trợ quét nhiều thư mục repository qua `--workspace <path...>` hoặc liên kết `linkedWorkspaces` trong config để xây dựng ma trận Cross-Repository Event Matrix.
4. **Deep Domain References:** Bổ sung 6 cẩm nang chuyên sâu cho các technique skills (`invariant-debugging`, `concurrency-isolation`, `zero-downtime-evolution`, `injection-traversal-guardrails`, `multi-step-tree-search`, `verification-blindspots`) nạp On-Demand qua `harnix skill <name> --reference <topic>`.
5. **.NET Microservices Reference & Active Skill Triggers:** Bổ sung cẩm nang `dotnet-microservices.md` trong `harnix-implement` và kích hoạt Active Triggers trong `SKILL.md` (bắt buộc nạp `epic.md` khi dispatch subagent/multi-agent, `scouting-isolation.md` khi dispatch scouting subagent).
6. **Preflight Hints, Skill Suggest & Actionable Errors:** Bổ sung `suggestedTechniques?: string[]` và cảnh báo `projectFactsStale: true` trong `workflow --preflight`; bổ sung lệnh public `harnix skill --suggest <query>`; bổ sung gợi ý khắc phục cụ thể (Actionable Error Suggestions) cho các lỗi schema validation và sai trạng thái chuyển đổi.
