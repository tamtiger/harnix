import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);

const MAX_SESSIONS = 50;
const MAX_PARTS_PER_SESSION = 2000;
const REPO_MAP = /repo-map/u;
const HARNIX_SKILL = /^harnix-/u;

/** `node:sqlite` exists from Node 22.5; on an older runtime the adapter reports itself unsupported instead of crashing. */
function loadDatabaseSync() {
  try {
    return require("node:sqlite").DatabaseSync;
  } catch {
    return undefined;
  }
}

const DATABASE_SYNC = loadDatabaseSync();

const empty = (h) => h.parsed([], [], { lines: 0, unparsed: 0 });

function flattenOutput(value) {
  if (typeof value === "string") return value;
  if (value === undefined || value === null) return "";
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

function toolPath(input) {
  return input.filePath ?? input.file_path ?? input.path;
}

/** The events one tool part leaves behind; an unknown tool contributes nothing. */
function toolEvents(h, tool, input, callId, options) {
  if (tool === "bash" || tool === "shell") return [h.command(input.command, callId, options)];
  if (tool === "read") return [h.read(toolPath(input), options)];
  if (tool === "edit" || tool === "write") return [h.edit(toolPath(input))];
  if (tool === "grep" || tool === "glob") return [h.search(callId, options)];
  if (tool === "skill") {
    const name = String(input.name ?? input.skill ?? "");
    return HARNIX_SKILL.test(name) ? [h.command(`harnix skill ${name}`, callId, options)] : [];
  }
  if (tool === "task" || tool === "subagent")
    return [h.subagent(REPO_MAP.test(String(input.prompt ?? "")), callId, options)];
  return [];
}

/** One stored part: the tool call it represents plus its settled result; only a boolean of a prompt survives. */
function partEvents(h, part, fallbackId, child) {
  if (part?.type !== "tool") return [];
  // The newer layout calls these `id` and `name`; everything read here is otherwise in the same place.
  const callId = [part.callID, part.id].find((id) => typeof id === "string") ?? fallbackId;
  const state = part.state ?? {};
  const options = child ? { child: true } : undefined;
  const events = toolEvents(h, String(part.tool ?? part.name ?? ""), state.input ?? {}, callId, options);
  if (state.status === "completed" || state.status === "error")
    events.push(
      h.result(callId, flattenOutput(state.error ?? state.output ?? state.content), state.status === "error"),
    );
  return events;
}

function closeQuietly(db) {
  try {
    db.close();
  } catch {
    // A close failure changes nothing that was already read.
  }
}

const PARTS = "SELECT data FROM part WHERE session_id = ? ORDER BY time_created ASC, id ASC LIMIT ?";
const PARTS_V2 =
  "SELECT p.data AS data FROM session_part p JOIN session_message m ON m.id = p.message_id WHERE p.session_id = ? ORDER BY m.seq ASC, p.ordinal ASC LIMIT ?";

/**
 * The newest sessions, optionally only those written since `--since` (milliseconds); the DB file holds them all. OpenCode
 * is moving to `*_v2` tables: a session in both layouts is read once, from the newer one.
 */
function selectSessions(db, since) {
  const names = new Set(
    db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((row) => row.name),
  );
  const columns = "id, directory, parent_id, time_updated";
  const newer = names.has("session_v2") && names.has("session_part");
  const sources = [];
  if (newer) sources.push(`SELECT ${columns}, 1 AS v2 FROM session_v2`);
  if (names.has("session"))
    sources.push(
      `SELECT ${columns}, 0 AS v2 FROM session${newer ? " WHERE id NOT IN (SELECT id FROM session_v2)" : ""}`,
    );
  if (sources.length === 0) return [];
  return db
    .prepare(
      `SELECT * FROM (${sources.join(" UNION ALL ")}) WHERE time_updated >= ? ORDER BY time_updated DESC LIMIT ?`,
    )
    .all(since ?? 0, MAX_SESSIONS);
}

/** `h` holds the shared helpers of `scripts/audit/common.mjs`; they are passed in because an adapter imports nothing from its parent directory. */
export const createOpenCode = (h) => ({
  root: (home, env) =>
    env.XDG_DATA_HOME === undefined ? join(home, ".local", "share", "opencode") : join(env.XDG_DATA_HOME, "opencode"),
  find: (root) => h.expand(root, ["opencode.db"]),
  binary: true,
  ...(DATABASE_SYNC === undefined
    ? {
        unavailable: () => "node:sqlite is missing (Node 22.5+), so the SQLite session store cannot be read read-only",
      }
    : {}),
  /**
   * Reads the SQLite session store without writing. Only sessions inside a Harnix repository are kept; a `parent_id`
   * marks a child (subagent) session. A subagent prompt becomes one boolean, never text.
   */
  parseFile(path, since) {
    if (DATABASE_SYNC === undefined) return empty(h);
    let db;
    try {
      db = new DATABASE_SYNC(path, { readOnly: true });
    } catch {
      return empty(h);
    }
    try {
      const events = [];
      const workdirs = [];
      const stats = { lines: 0, unparsed: 0 };
      const sessions = selectSessions(db, since);
      // The query keeps the newest sessions; emit them oldest-first so one session's events stay in time order.
      for (const session of [...sessions].reverse()) {
        const directory = typeof session.directory === "string" ? session.directory : "";
        if (directory.length === 0 || !h.inHarnixRepo(directory)) continue;
        const child = session.parent_id !== null && session.parent_id !== undefined;
        workdirs.push(directory);
        const parts = db.prepare(session.v2 ? PARTS_V2 : PARTS).all(session.id, MAX_PARTS_PER_SESSION);
        let counter = 0;
        for (const row of parts) {
          stats.lines += 1;
          counter += 1;
          let part;
          try {
            part = JSON.parse(String(row.data));
          } catch {
            stats.unparsed += 1;
            continue;
          }
          events.push(...partEvents(h, part, `oc-${session.id}-${counter}`, child));
        }
      }
      return h.parsed(events, workdirs, stats);
    } catch {
      return empty(h);
    } finally {
      closeQuietly(db);
    }
  },
});
