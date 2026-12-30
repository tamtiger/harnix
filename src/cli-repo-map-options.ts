export type RepoMapCliOptions = Partial<
  Record<
    | "query"
    | "impact"
    | "tests"
    | "outline"
    | "refs"
    | "context"
    | "changed"
    | "ref"
    | "symbol"
    | "path"
    | "limit"
    | "offset"
    | "depth"
    | "format",
    string
  >
> & {
  body?: boolean;
  cached?: boolean;
  events?: boolean;
  refresh?: boolean;
  sourceOnly?: boolean;
  workspace?: string | boolean | string[];
};

function validateFormatFlag(options: RepoMapCliOptions): void {
  if (options.format === undefined) return;
  const modes = [
    options.query,
    options.outline,
    options.refs,
    options.impact,
    options.tests,
    options.context,
    options.changed,
  ];
  if (modes.every((mode) => mode === undefined))
    throw new Error(
      "--format requires repo-map --query, --outline, --refs, --impact, --tests, --context or --changed.\nGợi ý: harnix repo-map --query <text> --format compact.",
    );
  if (options.format === "outline" && options.query === undefined)
    throw new Error(
      "The outline format is only valid with repo-map --query; use json or compact here.\nGợi ý: harnix repo-map --outline <path> --format compact.",
    );
  if (options.body === true && options.format === "compact")
    throw new Error(
      "--body cannot be combined with --format compact.\nGợi ý: drop --format to print the symbol body as JSON.",
    );
}

function validateOutlineFlags(options: RepoMapCliOptions): void {
  if (options.symbol !== undefined && options.outline === undefined)
    throw new Error("--symbol requires repo-map --outline.");
  if (options.body === true && (options.outline === undefined || options.symbol === undefined))
    throw new Error(
      "--body requires repo-map --outline and --symbol.\nGợi ý: harnix repo-map --outline <path> --symbol <name> --body.",
    );
}

function validateScopedFlags(options: RepoMapCliOptions): void {
  if (options.path !== undefined && options.refs === undefined) throw new Error("--path requires repo-map --refs.");
  if (
    options.offset !== undefined &&
    options.refs === undefined &&
    options.outline === undefined &&
    options.changed === undefined
  )
    throw new Error("--offset requires repo-map --refs, --outline or --changed.");
  if (options.depth !== undefined && options.impact === undefined && options.context === undefined)
    throw new Error("--depth requires repo-map --impact or --context.");
}

function validateRefFlag(options: RepoMapCliOptions): void {
  if (options.ref === undefined) return;
  const mapBound =
    options.workspace !== undefined ||
    options.cached === true ||
    options.path !== undefined ||
    options.refresh === true;
  if ((options.refs === undefined && options.outline === undefined) || mapBound)
    throw new Error(
      "--ref reads another Git ref with repo-map --refs or --outline only, without --path, --cached or --workspace.\nGợi ý: harnix repo-map --refs <symbol> --ref origin/main.",
    );
}

function validateSourceOnlyFlag(options: RepoMapCliOptions): void {
  if (options.sourceOnly === true && (options.query === undefined || options.workspace !== undefined))
    throw new Error(
      "--source-only requires repo-map --query, and not --workspace.\nGợi ý: harnix repo-map --query <text> --source-only.",
    );
}

function validateWorkspaceFlags(options: RepoMapCliOptions, actionCount: number): void {
  if (
    options.workspace !== undefined &&
    actionCount > 0 &&
    options.query === undefined &&
    options.refs === undefined &&
    !options.refresh &&
    !options.events
  )
    throw new Error(
      "--workspace requires repo-map --query, --refs, --events, or --refresh.\nGợi ý: --outline, --tests và --impact chạy trong một project: đứng trong thư mục project đó, hoặc dùng --path <path>.",
    );
  if (options.workspace !== undefined && options.refs !== undefined && (options.path ?? options.offset) !== undefined)
    throw new Error(
      "--refs --workspace takes neither --path nor --offset.\nGợi ý: chạy trong thư mục project đó: harnix repo-map --refs <symbol> --path <path>.",
    );
}

export function validateRepoMapOptions(options: RepoMapCliOptions): void {
  const actions = [
    options.query,
    options.impact,
    options.tests,
    options.outline,
    options.refs,
    options.context,
    options.changed,
    options.events === true ? "events" : undefined,
    options.refresh === true ? "refresh" : undefined,
  ].filter((v) => v !== undefined);
  if (actions.length > 1)
    throw new Error(
      "repo-map requires at most one of --query, --impact, --tests, --outline, --refs, --context, --changed, --events, or --refresh.\nGợi ý: chỉ một thao tác mỗi lần: harnix repo-map --query <text> | --impact <path> | --tests <path> | --outline <path> | --refs <symbol> | --context <path> | --changed <base>[..<head>] | --events.",
    );
  validateOutlineFlags(options);
  validateRefFlag(options);
  if (
    options.cached === true &&
    (actions.length === 0 || options.refresh === true || options.events === true || options.workspace !== undefined)
  )
    throw new Error(
      "--cached requires repo-map --query, --outline, --refs, --impact, --tests, --context or --changed, and not --workspace.\nGợi ý: harnix repo-map --refs <symbol> --cached.",
    );
  validateSourceOnlyFlag(options);
  validateScopedFlags(options);
  validateFormatFlag(options);
  validateWorkspaceFlags(options, actions.length);
  if (options.limit !== undefined && actions.length === 0)
    throw new Error("--limit is not valid without a repo-map query, outline, refs, tests, or impact action.");
}
