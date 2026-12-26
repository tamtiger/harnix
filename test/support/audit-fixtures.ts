import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

/** Builders for the transcript lines of every agent the audit reads. Shared by the audit tests. */
export const jsonl = (...lines: unknown[]): string =>
  lines.map((line) => (typeof line === "string" ? line : JSON.stringify(line))).join("\n");

export const claudeTool = (name: string, input: object, id = "tool-id", cwd = "/work/repo") => ({
  type: "assistant",
  cwd,
  message: { content: [{ type: "tool_use", id, name, input }] },
});

export const claudeResult = (id: string, content: string | object[], isError: boolean) => ({
  type: "user",
  cwd: "/work/repo",
  message: { content: [{ type: "tool_result", tool_use_id: id, content, is_error: isError }] },
});

export const antigravityTool = (calls: { name: string; args: object }[]) => ({
  type: "PLANNER_RESPONSE",
  source: "MODEL",
  tool_calls: calls,
});

let kiroCounter = 0;
export const kiroCall = (toolName: string, args: object, toolCallId = `kc${(kiroCounter += 1)}`) => ({
  payload: { type: "tool_call", toolName, toolCallId, args },
});
export const kiroResult = (toolCallId: string, content: string, failed: boolean) => ({
  payload: { type: "tool_result", toolCallId, content, success: !failed },
});

export const codexShell = (command: string) => ({
  type: "response_item",
  payload: {
    type: "function_call",
    name: "shell",
    call_id: "c1",
    arguments: JSON.stringify({ command: ["bash", "-lc", command] }),
  },
});
export const codexPatch = (path: string) => ({
  type: "response_item",
  payload: {
    type: "custom_tool_call",
    name: "apply_patch",
    input: `*** Begin Patch\n*** Update File: ${path}\n@@\n-a\n+b\n*** End Patch`,
  },
});

interface SqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): { run(...params: unknown[]): unknown };
  close(): void;
}
type SqliteConstructor = new (path: string) => SqliteDatabase;

const require = createRequire(import.meta.url);
/** `node:sqlite` from Node 22.5; undefined on an older runtime, where the OpenCode fixture test is skipped. */
export const OPENCODE_SQLITE: SqliteConstructor | undefined = (() => {
  try {
    return (require("node:sqlite") as { DatabaseSync: SqliteConstructor }).DatabaseSync;
  } catch {
    return undefined;
  }
})();

export interface OpenCodeSessionFixture {
  id: string;
  directory: string;
  parentId?: string | null;
  updatedAt?: number;
  parts: unknown[];
}

/** A minimal OpenCode `opencode.db` shape: only the `session` and `part` columns the adapter reads. */
export function writeOpenCodeDatabase(path: string, sessions: OpenCodeSessionFixture[]): void {
  if (OPENCODE_SQLITE === undefined) throw new Error("node:sqlite is not available");
  mkdirSync(dirname(path), { recursive: true });
  const db = new OPENCODE_SQLITE(path);
  try {
    db.exec(
      "CREATE TABLE session (id TEXT PRIMARY KEY, directory TEXT NOT NULL, parent_id TEXT, time_created INTEGER NOT NULL, time_updated INTEGER NOT NULL)",
    );
    db.exec(
      "CREATE TABLE part (id TEXT PRIMARY KEY, session_id TEXT NOT NULL, message_id TEXT, time_created INTEGER NOT NULL, data TEXT NOT NULL)",
    );
    const insertSession = db.prepare(
      "INSERT INTO session (id, directory, parent_id, time_created, time_updated) VALUES (?, ?, ?, ?, ?)",
    );
    const insertPart = db.prepare(
      "INSERT INTO part (id, session_id, message_id, time_created, data) VALUES (?, ?, ?, ?, ?)",
    );
    sessions.forEach((session, sessionIndex) => {
      const updated = session.updatedAt ?? 1000 + sessionIndex;
      insertSession.run(session.id, session.directory, session.parentId ?? null, updated, updated);
      session.parts.forEach((part, partIndex) =>
        insertPart.run(`${session.id}-p${partIndex}`, session.id, `${session.id}-m`, partIndex, JSON.stringify(part)),
      );
    });
  } finally {
    db.close();
  }
}

/** The newer OpenCode layout: other table names, and parts kept in `session_part` ordered by message and ordinal. */
export function writeOpenCodeV2Database(path: string, sessions: OpenCodeSessionFixture[]): void {
  if (OPENCODE_SQLITE === undefined) throw new Error("node:sqlite is not available");
  mkdirSync(dirname(path), { recursive: true });
  const db = new OPENCODE_SQLITE(path);
  try {
    db.exec(
      "CREATE TABLE session_v2 (id TEXT PRIMARY KEY, directory TEXT NOT NULL, parent_id TEXT, time_updated INTEGER NOT NULL)",
    );
    db.exec("CREATE TABLE session_message (id TEXT PRIMARY KEY, session_id TEXT NOT NULL, seq INTEGER NOT NULL)");
    db.exec(
      "CREATE TABLE session_part (message_id TEXT NOT NULL, session_id TEXT NOT NULL, ordinal INTEGER NOT NULL, data TEXT NOT NULL)",
    );
    const insertSession = db.prepare("INSERT INTO session_v2 VALUES (?, ?, ?, ?)");
    const insertMessage = db.prepare("INSERT INTO session_message VALUES (?, ?, ?)");
    const insertPart = db.prepare("INSERT INTO session_part VALUES (?, ?, ?, ?)");
    sessions.forEach((session, index) => {
      insertSession.run(session.id, session.directory, session.parentId ?? null, session.updatedAt ?? 1000 + index);
      session.parts.forEach((part, seq) => {
        // One message per part, inserted so that only `seq` gives the true order.
        const message = `${session.id}-m${session.parts.length - seq}`;
        insertMessage.run(message, session.id, seq);
        insertPart.run(message, session.id, 0, JSON.stringify(part));
      });
    });
  } finally {
    db.close();
  }
}

/** A disposable home with the given transcripts; returns its path (the caller removes it). */
export function makeHome(files: Record<string, string>): string {
  const home = mkdtempSync(join(tmpdir(), "harnix-audit-test-"));
  for (const [relative, text] of Object.entries(files)) {
    mkdirSync(dirname(join(home, relative)), { recursive: true });
    writeFileSync(join(home, relative), text);
  }
  return home;
}
