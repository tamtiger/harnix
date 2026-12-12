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
});
