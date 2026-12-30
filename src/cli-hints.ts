import type { Command } from "commander";
import { closestMatch } from "src/utils/suggest.js";

const HINT_MARKER = "\nGợi ý: ";

/** Splits a message into the error itself and its `Gợi ý:` lines or Commander's `(Did you mean …?)` suggestion. */
export function splitHint(message: string): { message: string; hint?: string } {
  const marker = message.indexOf(HINT_MARKER);
  if (marker >= 0)
    return { message: message.slice(0, marker), hint: message.slice(marker + HINT_MARKER.length).trim() };
  const suggestion = /\n\((Did you mean [^)]+\?)\)\s*$/u.exec(message);
  if (suggestion !== null) return { message: message.slice(0, suggestion.index), hint: suggestion[1]! };
  return { message };
}

function commandsWithOption(program: Command, flag: string): string[] {
  return program.commands
    .filter((command) => command.options.some((option) => option.long === flag || option.short === flag))
    .map((command) => command.name());
}

/** Commands that moved or never existed, mapped to what to run instead. */
const RENAMED_COMMANDS: Readonly<Record<string, string>> = { facts: "harnix update" };

/**
 * An option a command is often given by mistake, mapped to the flag or command that does the job. These beat the
 * generic "that option belongs to another command" hint, which lists owners that are not the right answer.
 */
const SPECIFIC_OPTION_HINTS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  workflow: {
    "--waived": 'Cờ đúng là --waive: harnix workflow --criterion <ids> --waive --reason "<why>" --brief.',
  },
  pause: {
    "--brief": "harnix pause không nhận --brief; xem trạng thái ngắn bằng harnix status --summary.",
  },
  "repo-map": {
    "--brief": "harnix repo-map không nhận --brief; dùng --format compact để in gọn.",
  },
  status: {
    "--inspect": "harnix status không nhận --inspect; dùng harnix workflow --inspect hoặc harnix status --explain.",
  },
};

/** `workflow` options that take a value but share a name with a listing `harnix status` prints without one. */
const STATUS_LISTINGS: ReadonlySet<string> = new Set(["--criteria", "--summary"]);

/** Hints for an unknown command (the nearest real one) and for surplus arguments (the command takes none). */
function argumentHints(program: Command, message: string, invoked: string | undefined): string[] {
  const unknown = /unknown command '([^']+)'/u.exec(message);
  if (unknown !== null) {
    const replacement = RENAMED_COMMANDS[unknown[1]!];
    if (replacement !== undefined) return [`Dùng ${replacement}; \`harnix --help\` liệt kê các lệnh.`];
    const nearest = closestMatch(
      unknown[1]!,
      program.commands
        .filter((command) => !(command as { _hidden?: boolean })._hidden)
        .map((command) => command.name()),
    );
    return nearest === undefined ? [] : [`Có phải ý bạn là harnix ${nearest}?`];
  }
  const missing = /option '(-{1,2}[\w-]+) (<[^>]+>)' argument missing/u.exec(message);
  if (missing !== null) {
    const flag = missing[1]!;
    const example =
      flag === "--with-check"
        ? ' Ví dụ: --with-check "id=chk-1;command=pnpm test;criteria=ac-1;input=src/**".'
        : invoked === "workflow" && STATUS_LISTINGS.has(flag)
          ? ` Để xem task, dùng harnix status ${flag}.`
          : "";
    return [`${flag} cần một giá trị ngay sau cờ (${flag} ${missing[2]!}).${example}`];
  }
  const surplus = /too many arguments for '([\w-]+)'\. Expected (\d+) arguments? but got/u.exec(message);
  if (surplus === null) return [];
  const accepts = surplus[2] === "0" ? "không nhận đối số" : `nhận tối đa ${surplus[2]} đối số`;
  return [`harnix ${surplus[1]} ${accepts}; chạy harnix ${surplus[1]} --help để xem cờ.`];
}

function nearestOption(program: Command, invoked: string | undefined, flag: string): string[] {
  const command = program.commands.find((candidate) => candidate.name() === invoked);
  const flags = command?.options.flatMap((option) => (option.long === undefined ? [] : [option.long])) ?? [];
  const nearest = closestMatch(flag, flags);
  return nearest === undefined ? [] : [`Có phải ý bạn là ${nearest}?`];
}

/**
 * Hints Commander cannot give: an option that exists, but on another command, and a `--run-check` whose command was
 * not put after `--`, so its own options were read as harnix options.
 */
export function commandHints(program: Command, argv: readonly string[], message: string): string {
  const hints: string[] = [];
  const unknown = /unknown option '(-{1,2}[\w-]+)'/u.exec(message);
  // argv[2] is the command only when it names one; `harnix --limit 3` has no command at all.
  const invoked = program.commands.some((command) => command.name() === argv[2]) ? argv[2] : undefined;
  let ownerFound = false;
  if (unknown !== null) {
    const specific = invoked === undefined ? undefined : SPECIFIC_OPTION_HINTS[invoked]?.[unknown[1]!];
    if (specific !== undefined) {
      ownerFound = true;
      hints.push(specific);
    } else {
      const owners = commandsWithOption(program, unknown[1]!).filter((name) => name !== invoked);
      if (owners.length > 0 && invoked !== undefined) {
        ownerFound = true;
        hints.push(
          `${unknown[1]} không thuộc harnix ${invoked}; nó dùng với ${owners.map((name) => `harnix ${name}`).join(", ")}.`,
        );
      }
    }
    if (!ownerFound && !message.includes("Did you mean")) hints.push(...nearestOption(program, invoked, unknown[1]!));
    if (invoked === "workflow" && argv.includes("--run-check") && !argv.includes("--"))
      hints.push("Đặt lệnh cần chạy sau dấu --: harnix workflow --run-check <check-id> -- <exe> [args...].");
  }
  hints.push(...argumentHints(program, message, invoked));
  if (hints.length === 0) return message;
  const { message: base, hint } = splitHint(message);
  // Commander's own "Did you mean" names a sibling option of the wrong command; the owner hint replaces it.
  const kept = hint === undefined || ownerFound ? [] : [hint];
  return `${base}${HINT_MARKER}${[...hints, ...kept].join(" ")}`;
}
