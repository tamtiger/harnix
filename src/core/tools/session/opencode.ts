import { harnixCounter } from "src/core/tools/session/harnix-command.js";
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

/** `node:sqlite` exists from Node 22.5 and needs no flag from 22.13; the specifier is a variable so older Node and its typings are never needed. */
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

interface Totals {
  sessions: number;
  userTurns: number;
  commands: number;
  toolErrors: number;
  skillLoads: number;
  cliSkillLoads: number;
  harnixErrors: number;
  tokens: Tokens;
}

/**
 * OpenCode renamed its tables and the fields inside them. While it migrates, one database holds both layouts and the
 * same session can be in each, so the older tables are read only for sessions the newer ones do not have.
 */
interface Layout {
  tables: readonly [session: string, message: string, part: string];
  /** Whether a message row is a turn of the user. */
  isUser: (type: unknown, data: Record<string, unknown>) => boolean;
  toolName: (data: Record<string, unknown>) => unknown;
  shell: string;
}
const OLD: Layout = {
  tables: ["session", "message", "part"],
  isUser: (_type, data) => data.role === "user",
  toolName: (data) => data.tool,
  shell: "bash",
};
const NEW: Layout = {
  tables: ["session_v2", "session_message", "session_part"],
  isUser: (type) => type === "user",
  toolName: (data) => data.name,
  shell: "shell",
};

function addLayout(db: Database, layout: Layout, cutoff: number, exclude: string, totals: Totals): void {
  const [session, message, part] = layout.tables;
  const where = `s.time_updated >= ?${exclude}`;
  // Only the newer tables keep the kind of a row in a column; the older ones have it inside `data`.
  const type = layout === NEW ? "r.type" : "null";
  const count = db.prepare(`select count(*) as n from ${session} s where s.parent_id is null and ${where}`).all(cutoff);
  totals.sessions += num(count[0]?.n);
  const rows = (table: string): Record<string, unknown>[] =>
    db
      .prepare(
        `select ${type} as type, r.data as data from ${table} r join ${session} s on s.id = r.session_id where ${where}`,
      )
      .all(cutoff);
  for (const row of rows(message)) {
    const data = parse(row.data);
    if (layout.isUser(row.type, data)) totals.userTurns += 1;
    const used = obj(data.tokens);
    const cache = obj(used.cache);
    totals.tokens = addTokens(totals.tokens, {
      input: num(used.input),
      output: num(used.output),
      cacheRead: num(cache.read),
      cacheWrite: num(cache.write),
    });
  }
  const harnix = harnixCounter();
  for (const [index, row] of rows(part).entries()) {
    const data = parse(row.data);
    if ((row.type ?? data.type) !== "tool") continue;
    const name = layout.toolName(data);
    if (name === layout.shell) {
      totals.commands += 1;
      harnix.call(String(index), obj(obj(data.state).input ?? data.input).command);
    }
    if (name === "skill") totals.skillLoads += 1;
    if (obj(data.state).status === "error") {
      totals.toolErrors += 1;
      harnix.failed(String(index));
    }
  }
  const counted = harnix.counts();
  totals.cliSkillLoads += counted.cliSkillLoads;
  totals.harnixErrors += counted.harnixErrors;
}

/** Totals over the layouts the database has; undefined when it has neither. */
function readTotals(db: Database, cutoff: number): Totals | undefined {
  const names = new Set(
    db
      .prepare("select name from sqlite_master where type = 'table'")
      .all()
      .map((row) => row.name),
  );
  const has = (layout: Layout): boolean => layout.tables.every((table) => names.has(table));
  if (!has(OLD) && !has(NEW)) return undefined;
  const totals: Totals = {
    sessions: 0,
    userTurns: 0,
    commands: 0,
    toolErrors: 0,
    skillLoads: 0,
    cliSkillLoads: 0,
    harnixErrors: 0,
    tokens: EMPTY_TOKENS,
  };
  if (has(NEW)) addLayout(db, NEW, cutoff, "", totals);
  if (has(OLD)) addLayout(db, OLD, cutoff, has(NEW) ? " and s.id not in (select id from session_v2)" : "", totals);
  return totals;
}

export async function readOpencode({ home, env, since }: ReaderInput): Promise<PlatformReport> {
  const unsupported = (reason: string): PlatformReport => ({ platform: "opencode", supported: false, reason });
  const file = join(env.XDG_DATA_HOME ?? join(home, ".local", "share"), "opencode", "opencode.db");
  if (!existsSync(file)) return unsupported("No OpenCode database was found.");
  const open = await openDatabase();
  if (open === undefined) return unsupported("Reading the OpenCode database needs Node 22.13 or newer (node:sqlite).");
  const unknownLayout = "The OpenCode database has a layout this version cannot read.";
  let db: Database | undefined;
  try {
    db = open(file, { readOnly: true });
    const totals = readTotals(db, since?.getTime() ?? 0);
    if (totals === undefined) return unsupported(unknownLayout);
    return {
      platform: "opencode",
      supported: true,
      skippedLarge: 0,
      notes: ["Sessions are top-level sessions; subagent sessions are counted inside their parent's turns and tools."],
      ...totals,
    };
  } catch {
    // A missing column, or a file that is no database: say so, a report of 0 would look like "not used".
    return unsupported(unknownLayout);
  } finally {
    db?.close();
  }
}
