export type StatusMode = "workspace" | "checks" | "criteria" | "summary" | "explain" | "plain";

export interface StatusModeFlags {
  explain?: boolean | undefined;
  summary?: boolean | undefined;
  criteria?: boolean | undefined;
  checks?: boolean | undefined;
  workspace?: boolean | string | undefined;
  task?: string | undefined;
}

type Conflict = "explain" | "summary" | "criteria" | "checks" | "limit";

/** The projections that stand alone, in precedence order, with the options each refuses to be combined with. */
const STANDALONE: readonly {
  mode: "workspace" | "checks" | "criteria";
  flag: string;
  refuses: readonly Conflict[];
}[] = [
  { mode: "workspace", flag: "--workspace", refuses: ["explain", "summary", "criteria", "checks", "limit"] },
  { mode: "checks", flag: "--checks", refuses: ["explain", "summary", "criteria", "limit"] },
  { mode: "criteria", flag: "--criteria", refuses: ["explain", "summary", "limit"] },
];

function present(flags: StatusModeFlags, limitGiven: boolean, name: Conflict): boolean {
  return name === "limit" ? limitGiven : flags[name] === true;
}

function joinFlags(names: readonly string[]): string {
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}`;
}

/** A value is repeated only when it can be pasted back unquoted; a machine path never is. */
function argument(flag: string, value: string): string {
  return `${flag} ${/^[\w.-][\w./-]*$/u.test(value) ? value : "<value>"}`;
}

/** The refused combination as separate commands, so the caller does not have to work out which flags stand alone. */
function separateCommands(flags: StatusModeFlags): string {
  const task = flags.task === undefined ? "" : ` ${argument("--task", flags.task)}`;
  const chosen = (["checks", "criteria", "explain", "summary"] as const).filter((name) => flags[name] === true);
  const commands = chosen.map((name) => `harnix status --${name}${task}`);
  if (flags.workspace !== undefined)
    commands.unshift(
      `harnix status ${typeof flags.workspace === "string" ? argument("--workspace", flags.workspace) : "--workspace"}`,
    );
  return commands.length === 1 ? `drop --limit: ${commands[0]!}` : `run them one at a time: ${commands.join("; ")}`;
}

/** Picks the projection `harnix status` prints and rejects options that cannot be combined with it. */
export function resolveStatusMode(flags: StatusModeFlags, limitGiven: boolean): StatusMode {
  if (flags.workspace !== undefined && flags.task !== undefined)
    throw new Error("--task cannot be combined with --workspace; --workspace reads Git, not a task.");
  for (const { mode, flag, refuses } of STANDALONE) {
    const selected = mode === "workspace" ? flags.workspace !== undefined : flags[mode] === true;
    if (!selected) continue;
    if (refuses.some((name) => present(flags, limitGiven, name)))
      throw new Error(
        `${flag} cannot be combined with ${joinFlags(refuses.map((name) => `--${name}`))}.\nGợi ý: ${separateCommands(flags)}`,
      );
    return mode;
  }
  return flags.summary === true ? "summary" : flags.explain === true ? "explain" : "plain";
}
