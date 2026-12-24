import { Buffer } from "node:buffer";
import { spawn, spawnSync } from "node:child_process";
import { createConnection, createServer } from "node:net";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { tmpdir } from "node:os";
import { setTimeout as delay } from "node:timers/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Newest modification time under a directory (files only), used to tell a stale build from a current one. */
function newest(directory) {
  let latest = 0;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    latest = Math.max(latest, entry.isDirectory() ? newest(path) : statSync(path).mtimeMs);
  }
  return latest;
}

/** Builds dist when it is missing or older than src/tsdown config, so the exercise never runs a stale bundle. */
export function ensureFreshBuild(root, run = spawnSync) {
  const cli = join(root, "dist", "cli.js");
  const stale =
    !existsSync(cli) ||
    statSync(cli).mtimeMs < Math.max(newest(join(root, "src")), statSync(join(root, "tsdown.config.ts")).mtimeMs);
  if (!stale) return false;
  const build = run("pnpm build", { cwd: root, encoding: "utf8", shell: true });
  if (build.status !== 0) throw new Error(`pnpm build failed: ${String(build.stderr ?? build.error)}`);
  return true;
}

/** Runs `harnix tool <args>` through the built CLI in a directory with no Harnix project. */
export function tool(root, cwd, args, run = spawnSync, input = undefined, env = undefined) {
  const result = run(process.execPath, [join(root, "dist", "cli.js"), "tool", ...args], {
    cwd,
    encoding: "utf8",
    ...(input === undefined ? {} : { input }),
    ...(env === undefined ? {} : { env }),
  });
  let output;
  try {
    output = JSON.parse(result.stdout.trim().split(/\r?\n/u).pop() ?? "");
  } catch {
    output = undefined;
  }
  return { status: result.status, output, stderr: result.stderr };
}

/** A minimal zip of [name, text] pairs, enough to model a docx package. */
function zip(files) {
  const parts = [];
  const centrals = [];
  let offset = 0;
  for (const [name, text] of files) {
    const raw = Buffer.from(text);
    const body = deflateRawSync(raw);
    const label = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(label.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(label.length, 28);
    central.writeUInt32LE(offset, 42);
    parts.push(local, label, body);
    centrals.push(central, label);
    offset += 30 + label.length + body.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}

/** A TCP port nothing listens on right now. */
function freePort() {
  return new Promise((resolve) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

function listening(port) {
  return new Promise((resolve) => {
    const socket = createConnection({ port, host: "127.0.0.1" });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

/** Each group returns its failures; member tasks add `readonly`, `process` and `data`. */
export const GROUPS = {
  core(root, cwd) {
    const failures = [];
    const list = tool(root, cwd, []);
    if (list.status !== 0 || list.output?.ok !== true || !Array.isArray(list.output.tools))
      failures.push("harnix tool must list the catalog as ok:true with a tools array");
    const unknown = tool(root, cwd, ["no-such-tool"]);
    if (unknown.status !== 2 || unknown.output?.ok !== false || typeof unknown.output?.error?.hint !== "string")
      failures.push("an unknown tool must exit 2 with ok:false and a hint");
    for (const entry of list.output?.tools ?? []) {
      const help = tool(root, cwd, [entry.name, "--help"]);
      if (help.status !== 0 || help.output?.name !== entry.name)
        failures.push(`${entry.name} --help must describe the tool`);
      if (entry.kind === "script" && !existsSync(join(root, "dist", "tools", `${entry.name}.mjs`)))
        failures.push(`script of ${entry.name} is missing from dist/tools`);
    }
    return failures;
  },
  async process(root, cwd) {
    const failures = [];
    const expect = (label, result, status, check) => {
      if (result.status !== status || result.output === undefined || !check(result.output))
        failures.push(
          `${label}: expected exit ${status}, got ${String(result.status)} ${JSON.stringify(result.output)}`,
        );
    };
    const node = process.execPath;
    expect(
      "run-summary passes",
      tool(root, cwd, ["run-summary", "--", node, "-e", "console.log('hi')"]),
      0,
      (o) => o.ok === true && o.tail.includes("hi"),
    );
    const failed = tool(root, cwd, ["run-summary", "--", node, "-e", "console.error('Error: boom'); process.exit(3)"]);
    expect(
      "run-summary exit code",
      failed,
      3,
      (o) => o.exitCode === 3 && o.problemCount === 1 && o.logPath === undefined,
    );
    const free = await freePort();
    const quoted = `"${node}"`;
    const serverCode = `require('net').createServer(c=>c.end()).listen(${free},'127.0.0.1')`;
    const withServer = tool(root, cwd, [
      "with-server",
      "--server",
      `${quoted} -e "${serverCode}"`,
      "--port",
      String(free),
      "--timeout",
      "30",
      "--",
      node,
      "-e",
      "process.exit(0)",
    ]);
    expect("with-server", withServer, 0, (o) => o.ok === true);
    if (await listening(free)) failures.push("with-server left its server running");
    const holder = spawn(
      node,
      ["-e", `require('net').createServer().listen(${free},'127.0.0.1');setInterval(()=>{},1000)`],
      { stdio: "ignore" },
    );
    try {
      for (let waited = 0; !(await listening(free)) && waited < 50; waited += 1) await delay(100);
      expect(
        "port-who",
        tool(root, cwd, ["port-who", String(free)]),
        0,
        (o) => o.listening === true && o.processes.some((p) => p.pid === holder.pid),
      );
    } finally {
      holder.kill();
    }
    expect("port-who free", tool(root, cwd, ["port-who", String(await freePort())]), 0, (o) => o.listening === false);
    for (const args of [
      ["browser", "text", "https://example.test"],
      ["e2e-all", "--dir", "."],
    ]) {
      const missing = tool(root, cwd, args);
      if (missing.status !== 2 || !/npm install --save-dev playwright/u.test(missing.output?.error?.hint ?? ""))
        failures.push(`${args[0]} without playwright must exit 2 with an install hint, got ${String(missing.status)}`);
    }
    return failures;
  },
  data(root, cwd) {
    const failures = [];
    const expect = (label, result, status, check) => {
      if (result.status !== status || result.output === undefined || !check(result.output))
        failures.push(
          `${label}: expected exit ${status}, got ${String(result.status)} ${JSON.stringify(result.output)}`,
        );
    };
    writeFileSync(
      join(cwd, "items.json"),
      JSON.stringify([
        { id: 1, name: "a" },
        { id: 2, name: null },
      ]),
    );
    writeFileSync(join(cwd, "items.csv"), 'id,name\n1,"x, y"\n2,z\n');
    writeFileSync(join(cwd, "app.log"), "INFO a\nERROR b\n");
    expect("peek json", tool(root, cwd, ["peek", "items.json"]), 0, (o) => o.shape === "array" && o.count === 2);
    expect("peek csv", tool(root, cwd, ["peek", "items.csv"]), 0, (o) => o.count === 2 && o.columns?.length === 2);
    expect("peek log", tool(root, cwd, ["peek", "app.log"]), 0, (o) => o.levels?.ERROR === 1);
    const word =
      '<w:document><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Title</w:t></w:r></w:p></w:body></w:document>';
    writeFileSync(join(cwd, "a.docx"), zip([["word/document.xml", word]]));
    expect("office-text docx", tool(root, cwd, ["office-text", "a.docx"]), 0, (o) => o.markdown === "# Title");
    writeFileSync(join(cwd, "a.pdf"), "%PDF");
    expect("office-text pdf unsupported", tool(root, cwd, ["office-text", "a.pdf"]), 1, (o) => o.supported === false);
    const home = join(cwd, "fake-home");
    const prompt = "EXERCISE-PROMPT-MUST-NOT-LEAK";
    mkdirSync(join(home, ".claude", "projects", "p"), { recursive: true });
    writeFileSync(
      join(home, ".claude", "projects", "p", "s.jsonl"),
      `${JSON.stringify({ type: "user", message: { content: prompt } })}\n${JSON.stringify({ type: "assistant", message: { id: "m", usage: { input_tokens: 4, output_tokens: 2 }, content: [{ type: "tool_use", name: "Bash" }] } })}\n`,
    );
    const env = {
      ...process.env,
      HOME: home,
      USERPROFILE: home,
      CLAUDE_CONFIG_DIR: "",
      CODEX_HOME: "",
      XDG_DATA_HOME: "",
    };
    for (const name of ["CLAUDE_CONFIG_DIR", "CODEX_HOME", "XDG_DATA_HOME"]) delete env[name];
    const report = tool(root, cwd, ["session-report"], spawnSync, undefined, env);
    expect("session-report", report, 0, (o) => {
      const claude = o.platforms.find((p) => p.platform === "claude");
      const cursor = o.platforms.find((p) => p.platform === "cursor");
      return (
        claude?.sessions === 1 && claude.commands === 1 && claude.tokens?.input === 4 && cursor?.supported === false
      );
    });
    const text = JSON.stringify(report.output);
    if (text.includes(prompt) || text.includes(home))
      failures.push("session-report printed a prompt or a machine path");
    return failures;
  },
  readonly(root, cwd) {
    const failures = [];
    const expect = (label, result, status, check) => {
      if (result.status !== status || result.output === undefined || !check(result.output))
        failures.push(
          `${label}: expected exit ${status}, got ${String(result.status)} ${JSON.stringify(result.output)}`,
        );
    };
    writeFileSync(join(cwd, "clean.ts"), "export const a = 1;\n");
    writeFileSync(join(cwd, "conflict.txt"), "a\n<<<<<<< HEAD\nb\n");
    writeFileSync(join(cwd, ".env.example"), "A=\nB=\n");
    writeFileSync(join(cwd, ".env"), "A=topsecretvalue1\n");
    writeFileSync(join(cwd, "bom.txt"), "\uFEFFhello\n");
    expect("precommit clean", tool(root, cwd, ["precommit", "clean.ts"]), 0, (o) => o.ok === true);
    expect("precommit conflict", tool(root, cwd, ["precommit", "conflict.txt"]), 1, (o) => o.ok === false);
    expect("guard deny", tool(root, cwd, ["guard", "--command", "git push --force"]), 1, (o) => o.decision === "deny");
    expect("guard allow", tool(root, cwd, ["guard", "--command", "git status"]), 0, (o) => o.decision === "allow");
    expect(
      "guard sql",
      tool(root, cwd, ["guard", "--kind", "sql", "--command", "DELETE FROM t"]),
      1,
      (o) => o.decision === "deny",
    );
    const env = tool(root, cwd, ["env-check"]);
    expect("env-check", env, 1, (o) => o.missing?.[0] === "B");
    if (JSON.stringify(env.output).includes("topsecretvalue1")) failures.push("env-check printed a value");
    expect("text-check", tool(root, cwd, ["text-check", "bom.txt"]), 1, (o) => o.findings?.[0]?.rule === "bom");
    const redacted = tool(root, cwd, ["redact"], spawnSync, "password=hunter2hunter2 at C:\\Users\\me\\x");
    expect("redact", redacted, 0, (o) => !/hunter2|Users/u.test(String(o.text)));
    return failures;
  },
};

export async function main(group, root = resolve(fileURLToPath(new URL("..", import.meta.url)))) {
  const run = GROUPS[group];
  if (run === undefined) {
    process.stderr.write(`unknown group ${String(group)}; use ${Object.keys(GROUPS).join(", ")}\n`);
    return 2;
  }
  const rebuilt = ensureFreshBuild(root);
  const cwd = mkdtempSync(join(tmpdir(), "harnix-exercise-tool-"));
  try {
    const failures = await run(root, cwd);
    // browser and e2e-all are only exercised up to the missing-playwright answer: no real browser runs here.
    const mode = group === "process" ? "partial" : "full";
    process.stdout.write(
      `mode: ${mode}; exercised harnix tool group ${group} with dist/cli.js${rebuilt ? " (rebuilt first)" : ""}: ${String(failures.length)} failed\n`,
    );
    for (const failure of failures) process.stderr.write(`${failure}\n`);
    return failures.length === 0 ? 0 : 1;
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv[2] ?? "core");
}
