import { existsSync } from "node:fs";
import { join } from "node:path";

import {
  addTokens,
  EMPTY_TOKENS,
  num,
  obj,
  type PlatformReport,
  type ReaderInput,
  type Tokens,
} from "src/core/tools/session/types.js";

interface Statement {
  all: (...parameters: unknown[]) => Record<string, unknown>[];
}
interface Database {
  prepare: (sql: string) => Statement;
  close: () => void;
}
type OpenDatabase = (path: string, options: { readOnly: boolean }) => Database;

/** `node:sqlite` exists from Node 22.5; the specifier is a variable so older Node and its typings are never needed. */
async function openDatabase(): Promise<OpenDatabase | undefined> {
  const specifier = "node:sqlite";
  try {
    const loaded = (await import(specifier)) as {
      DatabaseSync: new (path: string, options: { readOnly: boolean }) => Database;
    };
    return (path, options) => new loaded.DatabaseSync(path, options);
  } catch {
    return undefined;
  }
}

const parse = (text: unknown): Record<string, unknown> => {
  try {
    return obj(JSON.parse(String(text)) as unknown);
  } catch {
    return {};
  }
};

export async function readOpencode({ home, env, since }: ReaderInput): Promise<PlatformReport> {
  const file = join(env.XDG_DATA_HOME ?? join(home, ".local", "share"), "opencode", "opencode.db");
  if (!existsSync(file)) return { platform: "opencode", supported: false, reason: "No OpenCode database was found." };
  const open = await openDatabase();
  if (open === undefined) {
    return {
      platform: "opencode",
      supported: false,
      reason: "Reading the OpenCode database needs Node 22.5 or newer (node:sqlite).",
    };
  }
  const db = open(file, { readOnly: true });
  try {
    const cutoff = since?.getTime() ?? 0;
    const sessions = db
      .prepare("select count(*) as n from session where parent_id is null and time_updated >= ?")
      .all(cutoff);
    let userTurns = 0;
    let tokens: Tokens = EMPTY_TOKENS;
    for (const row of db
      .prepare("select m.data as data from message m join session s on s.id = m.session_id where s.time_updated >= ?")
      .all(cutoff)) {
      const data = parse(row.data);
      if (data.role === "user") userTurns += 1;
      const used = obj(data.tokens);
      const cache = obj(used.cache);
      tokens = addTokens(tokens, {
        input: num(used.input),
        output: num(used.output),
        cacheRead: num(cache.read),
        cacheWrite: num(cache.write),
      });
    }
    let commands = 0;
    let toolErrors = 0;
    let skillLoads = 0;
    for (const row of db
      .prepare("select p.data as data from part p join session s on s.id = p.session_id where s.time_updated >= ?")
      .all(cutoff)) {
      const data = parse(row.data);
      if (data.type !== "tool") continue;
      if (data.tool === "bash") commands += 1;
      if (data.tool === "skill") skillLoads += 1;
      if (obj(data.state).status === "error") toolErrors += 1;
    }
    return {
      platform: "opencode",
      supported: true,
      sessions: num(sessions[0]?.n),
      skippedLarge: 0,
      notes: ["Sessions are top-level sessions; subagent sessions are counted inside their parent's turns and tools."],
      userTurns,
      commands,
      toolErrors,
      skillLoads,
      tokens,
    };
  } finally {
    db.close();
  }
}
