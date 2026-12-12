import { describe, expect, it } from "vitest";

import { detectKind, parseDelimited, PEEK_SAMPLE_BYTES, topLevelItems } from "src/core/tools/peek.js";
import { useToolWorkspace } from "test/support/tool-run.js";

const workspace = useToolWorkspace();
const peek = async (ws: ReturnType<ReturnType<typeof useToolWorkspace>>, ...args: string[]) =>
  (await ws.run(["peek", ...args])).output;

describe("harnix tool peek", () => {
  it("describes a JSON array of objects: count, keys with types, trimmed samples", async () => {
    const ws = workspace();
    ws.write(
      "d.json",
      JSON.stringify([
        { id: 1, name: "a", tags: [] },
        { id: 2, name: null },
        { id: 3, long: "x".repeat(500) },
      ]),
    );
    const out = await peek(ws, "d.json", "--rows", "2");
    expect(out).toMatchObject({ ok: true, kind: "json", shape: "array", count: 3, truncated: false });
    expect(out.keys).toEqual([
      { name: "id", types: ["number"], count: 3 },
      { name: "name", types: ["null", "string"], count: 2 },
      { name: "long", types: ["string"], count: 1 },
      { name: "tags", types: ["array"], count: 1 },
    ]);
    expect(out.samples).toHaveLength(2);
    ws.write("o.json", '{"a":1,"b":{"c":2}}');
    expect(await peek(ws, "o.json")).toMatchObject({ shape: "object", count: 2 });
  });

  it("reads only the first megabyte of a large JSON file and says it is partial", async () => {
    const ws = workspace();
    const items = Array.from({ length: 60_000 }, (_, id) => JSON.stringify({ id, pad: "x".repeat(30) }));
    ws.write("big.json", `[${items.join(",")}]`);
    const out = await peek(ws, "big.json");
    expect(out).toMatchObject({
      ok: true,
      shape: "array",
      partial: true,
      truncated: true,
      sampledBytes: PEEK_SAMPLE_BYTES,
    });
    expect(out.count as number).toBeGreaterThan(1000);
    expect(out.count as number).toBeLessThan(60_000);
    expect((out.keys as { name: string }[]).map((key) => key.name)).toEqual(["id", "pad"]);
  });

  it("describes NDJSON, counting invalid lines", async () => {
    const ws = workspace();
    ws.write("e.ndjson", '{"a":1}\n{"a":2,"b":"x"}\nnot json\n');
    expect(await peek(ws, "e.ndjson")).toMatchObject({ kind: "ndjson", count: 3, invalidLines: 1 });
    ws.write("auto.log", '{"a":1}\n{"a":2}\n');
    expect(detectKind("auto.log", '{"a":1}\n{"a":2}\n')).toBe("ndjson");
  });

  it("describes CSV: quoted fields, multi-line cells, column types and fill counts", async () => {
    const ws = workspace();
    ws.write(
      "t.csv",
      'id,name,when,ok\n1,"Smith, J","2026-01-02",true\n2,"multi\nline",2026-01-03,false\n3,,2026-01-04,true\n',
    );
    const out = await peek(ws, "t.csv");
    expect(out).toMatchObject({ kind: "csv", count: 3 });
    expect(out.columns).toEqual([
      { name: "id", type: "number", filled: 3 },
      { name: "name", type: "string", filled: 2 },
      { name: "when", type: "date", filled: 3 },
      { name: "ok", type: "boolean", filled: 3 },
    ]);
    expect(parseDelimited('a,"b""c"\r\nd,e', ",")).toEqual([
      ["a", 'b"c'],
      ["d", "e"],
    ]);
    ws.write("t.tsv", "a\tb\n1\t2\n");
    expect(await peek(ws, "t.tsv")).toMatchObject({ kind: "tsv", count: 1 });
  });

  it("describes a log by level and shows the first and last lines, with secrets masked", async () => {
    const ws = workspace();
    const token = `ghp_${"d".repeat(36)}`;
    ws.write("app.log", `INFO start\nWARNING slow\nERROR failed ${token}\nINFO end\n`);
    const out = await peek(ws, "app.log", "--rows", "2");
    expect(out).toMatchObject({ kind: "log", count: 4, levels: { INFO: 2, WARN: 1, ERROR: 1 } });
    expect(JSON.stringify(out)).not.toContain(token);
  });

  it("splits a truncated top level without parsing everything and survives bad input", () => {
    expect(topLevelItems('[{"a":"x,]"},{"b":2},{"c":', 10)).toEqual({
      items: ['{"a":"x,]"}', '{"b":2}'],
      kind: "array",
    });
    expect(topLevelItems("plain", 3)).toEqual({ items: [], kind: "other" });
  });

  it("rejects bad options, a missing file, a binary file and a path outside", async () => {
    const ws = workspace();
    ws.write("bin.dat", "a\u0000b");
    expect(await peek(ws, "bin.dat")).toMatchObject({ ok: false, supported: false });
    ws.write("sub/x.txt", "a");
    await expect(ws.run(["peek", "sub"])).rejects.toThrow(/Not a regular file|Cannot read/u);
    await expect(ws.run(["peek", "none.json"])).rejects.toThrow(/Cannot read/u);
    await expect(ws.run(["peek", "bin.dat", "--rows", "99"])).rejects.toThrow(/--rows/u);
    await expect(ws.run(["peek", "../x.json"])).rejects.toThrow(/outside the working directory/u);
  });
});
