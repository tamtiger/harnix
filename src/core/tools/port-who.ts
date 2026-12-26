import { redactText } from "src/core/tools/redact.js";
import { ToolUsageError, type ToolContext, type ToolDefinition, type ToolOutput } from "src/core/tools/types.js";

export interface PortHolder {
  pid: number;
  name: string | null;
  command: string | null;
}

const endsWithPort = (address: string, port: number): boolean => address.endsWith(`:${port}`);

/** PIDs listening on the port from `netstat -ano` (Windows); `-p TCP` would leave out every IPv6 listener. */
export function parseNetstat(output: string, port: number): number[] {
  const pids = new Set<number>();
  for (const line of output.split(/\r?\n/u)) {
    const cells = line.trim().split(/\s+/u);
    if (cells[0]?.toUpperCase() !== "TCP" || cells.length < 5 || cells[3]?.toUpperCase() !== "LISTENING") continue;
    if (endsWithPort(cells[1] ?? "", port)) pids.add(Number(cells[4]));
  }
  return [...pids].filter((pid) => Number.isInteger(pid) && pid > 0);
}

/** Holders from `ss -ltnpH` (Linux): the process name and PID sit in `users:(("name",pid=N,fd=M))`. */
export function parseSs(output: string, port: number): { pid: number; name: string }[] {
  const holders: { pid: number; name: string }[] = [];
  for (const line of output.split(/\r?\n/u)) {
    const cells = line.trim().split(/\s+/u);
    if (!endsWithPort(cells[3] ?? "", port)) continue;
    for (const match of line.matchAll(/\("([^"]+)",pid=(\d+)/gu))
      holders.push({ name: match[1]!, pid: Number(match[2]) });
  }
  return holders;
}

/** Holders from `lsof -Fpc` output (macOS and Linux fallback): `p<pid>` then `c<name>`. */
export function parseLsof(output: string): { pid: number; name: string }[] {
  const holders: { pid: number; name: string }[] = [];
  let pid: number | undefined;
  for (const line of output.split(/\r?\n/u)) {
    if (line.startsWith("p")) pid = Number(line.slice(1));
    else if (line.startsWith("c") && pid !== undefined && Number.isInteger(pid))
      holders.push({ pid, name: line.slice(1) });
  }
  return holders;
}

async function windowsHolders(context: ToolContext, port: number): Promise<PortHolder[] | undefined> {
  const netstat = await context.runProcess("netstat.exe", ["-ano"], {
    cwd: context.cwd,
    timeoutMs: 20_000,
  });
  if (netstat.exitCode !== 0) return undefined;
  const holders: PortHolder[] = [];
  for (const pid of parseNetstat(netstat.output, port)) {
    const list = await context.runProcess("tasklist.exe", ["/FI", `PID eq ${pid}`, "/FO", "CSV", "/NH"], {
      cwd: context.cwd,
      timeoutMs: 20_000,
    });
    const name = /^"([^"]+)"/u.exec(list.output.trim())?.[1] ?? null;
    holders.push({ pid, name, command: null });
  }
  return holders;
}

async function unixHolders(context: ToolContext, port: number): Promise<PortHolder[] | undefined> {
  const options = { cwd: context.cwd, timeoutMs: 20_000 };
  let found: { pid: number; name: string }[] | undefined;
  if (context.platform === "linux") {
    const ss = await context.runProcess("ss", ["-ltnpH"], options);
    if (ss.exitCode === 0) found = parseSs(ss.output, port);
  }
  if (found === undefined) {
    const lsof = await context.runProcess("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-Fpc"], options);
    if (lsof.exitCode === 0) found = parseLsof(lsof.output);
    else if (lsof.exitCode === 1) found = [];
  }
  if (found === undefined) return undefined;
  const holders: PortHolder[] = [];
  for (const holder of found) {
    const ps = await context.runProcess("ps", ["-o", "args=", "-p", String(holder.pid)], options);
    holders.push({
      ...holder,
      command: ps.exitCode === 0 && ps.output.trim() !== "" ? redactText(ps.output.trim().slice(0, 300)).text : null,
    });
  }
  return holders;
}

export const PORT_WHO_TOOL: ToolDefinition = {
  name: "port-who",
  kind: "builtin",
  summary: "Shows which process listens on a TCP port (Windows, Linux, macOS). Read-only: it never ends a process.",
  details: { example: "harnix tool port-who 3000" },
  requires: [],
  args: [{ name: "<port>", type: "positional", required: true, description: "TCP port (1-65535)." }],
  run: async (context): Promise<ToolOutput> => {
    const port = Number(context.parsed.positionals[0]);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new ToolUsageError("The port must be an integer from 1 to 65535.", "harnix tool port-who 3000");
    }
    const holders =
      context.platform === "win32" ? await windowsHolders(context, port) : await unixHolders(context, port);
    if (holders === undefined) {
      return { ok: false, port, supported: false, reason: "netstat, ss or lsof could not be run here", processes: [] };
    }
    return { ok: true, port, listening: holders.length > 0, processes: holders };
  },
};
