import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { readOpencode } from "src/core/tools/session/opencode.js";
import { useDisposableHome } from "test/support/session-fixtures.js";

type Sqlite = {
  DatabaseSync: new (path: string) => {
    exec: (sql: string) => void;
    prepare: (sql: string) => { run: (...values: unknown[]) => void };
    close: () => void;
  };
};
const specifier = "node:sqlite";
const sqlite = await (import(specifier) as Promise<Sqlite>).catch(() => undefined);
const disposable = useDisposableHome();

describe("OpenCode database", () => {
  it("says so when there is no database", async () => {
    const { home } = disposable();
    expect(await readOpencode({ home, env: {}, since: undefined })).toMatchObject({
      platform: "opencode",
      supported: false,
      reason: "No OpenCode database was found.",
    });
  });

  it.skipIf(sqlite === undefined)("counts sessions, turns, tools and tokens read-only", async () => {
    const { home } = disposable();
    const dir = join(home, ".local", "share", "opencode");
    mkdirSync(dir, { recursive: true });
    const db = new sqlite!.DatabaseSync(join(dir, "opencode.db"));
    db.exec(
      "create table session (id text, parent_id text, time_updated integer); create table message (session_id text, data text); create table part (session_id text, data text);",
    );
    db.prepare("insert into session values (?, ?, ?)").run("s1", null, Date.now());
    db.prepare("insert into session values (?, ?, ?)").run("s2", "s1", Date.now());
    const message = (data: object) => db.prepare("insert into message values (?, ?)").run("s1", JSON.stringify(data));
    message({ role: "user" });
    message({
      role: "assistant",
      tokens: { total: 9, input: 5, output: 2, reasoning: 0, cache: { write: 1, read: 3 } },
    });
    const part = (data: object) => db.prepare("insert into part values (?, ?)").run("s1", JSON.stringify(data));
    part({ type: "tool", tool: "bash", state: { status: "completed" } });
    part({ type: "tool", tool: "skill", state: { status: "error" } });
    part({ type: "text" });
    db.close();
    expect(await readOpencode({ home, env: {}, since: undefined })).toMatchObject({
      supported: true,
      sessions: 1,
      userTurns: 1,
      commands: 1,
      skillLoads: 1,
      toolErrors: 1,
      tokens: { input: 5, output: 2, cacheRead: 3, cacheWrite: 1 },
    });
  });

  const OLD_TABLES =
    "create table session (id text, parent_id text, time_updated integer); create table message (session_id text, data text); create table part (session_id text, data text);";
  const NEW_TABLES =
    "create table session_v2 (id text, parent_id text, time_updated integer); create table session_message (session_id text, type text, data text); create table session_part (session_id text, type text, data text);";
  const used = { input: 7, output: 4, reasoning: 0, cache: { read: 2, write: 1 } };

  function openStore(home: string, tables: string) {
    const dir = join(home, ".local", "share", "opencode");
    mkdirSync(dir, { recursive: true });
    const db = new sqlite!.DatabaseSync(join(dir, "opencode.db"));
    db.exec(tables);
    const add = (table: string, ...values: unknown[]) =>
      db.prepare(`insert into ${table} values (${values.map(() => "?").join(", ")})`).run(...values);
    const oldSession = (id: string) => {
      add("session", id, null, 1000);
      add("message", id, JSON.stringify({ role: "user" }));
      add("message", id, JSON.stringify({ role: "assistant", tokens: used }));
      add("part", id, JSON.stringify({ type: "tool", tool: "bash", state: { status: "completed" } }));
    };
    const newSession = (id: string, updated = 1000) => {
      add("session_v2", id, null, updated);
      add("session_message", id, "user", JSON.stringify({ text: "x" }));
      add("session_message", id, "synthetic", JSON.stringify({ text: "x" }));
      add("session_message", id, "assistant", JSON.stringify({ tokens: used }));
      add("session_part", id, "tool", JSON.stringify({ name: "shell", state: { status: "completed" } }));
      add("session_part", id, "tool", JSON.stringify({ name: "skill", state: { status: "error" } }));
      add("session_part", id, "text", JSON.stringify({ text: "x" }));
    };
    return { db, oldSession, newSession };
  }
  const read = (home: string, since?: Date) => readOpencode({ home, env: {}, since });

  it.skipIf(sqlite === undefined)("reads the newer tables, whose names and shapes differ", async () => {
    const { home } = disposable();
    const store = openStore(home, NEW_TABLES);
    store.newSession("n1");
    store.newSession("n0", 10);
    store.db.close();
    expect(await read(home, new Date(500))).toMatchObject({
      supported: true,
      sessions: 1,
      userTurns: 1,
      commands: 1,
      skillLoads: 1,
      toolErrors: 1,
      tokens: { input: 7, output: 4, cacheRead: 2, cacheWrite: 1 },
    });
  });

  it.skipIf(sqlite === undefined)("counts a session stored in both layouts once, from the newer one", async () => {
    const { home } = disposable();
    const store = openStore(home, OLD_TABLES + NEW_TABLES);
    store.oldSession("both");
    store.newSession("both");
    store.oldSession("old-only");
    store.newSession("new-only");
    store.db.close();
    expect(await read(home)).toMatchObject({
      sessions: 3,
      userTurns: 3,
      commands: 3,
      skillLoads: 2,
      tokens: { input: 21, output: 12, cacheRead: 6, cacheWrite: 3 },
    });
  });

  it.skipIf(sqlite === undefined)(
    "says why it cannot read a layout it does not know instead of reporting 0",
    async () => {
      const unknown = { supported: false, reason: "The OpenCode database has a layout this version cannot read." };
      const first = disposable().home;
      openStore(first, "create table session_v9 (id text);").db.close();
      expect(await read(first)).toMatchObject(unknown);
      const second = disposable().home;
      openStore(second, NEW_TABLES.replace("time_updated integer", "changed integer")).db.close();
      expect(await read(second)).toMatchObject(unknown);
    },
  );
});
