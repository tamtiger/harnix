// Presentation of an audit report: the change since an earlier report, and a Markdown table. Pure functions.

/** A value read from an earlier report file counts only when it is a finite number; anything else is unknown (null). */
const numberOrNull = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);

function flatten(rates) {
  const flat = {};
  for (const [name, value] of Object.entries(rates ?? {})) {
    if (value === null || typeof value !== "object") continue;
    if ("rate" in value) flat[name] = numberOrNull(value.rate);
    else for (const [inner, rate] of Object.entries(value)) flat[`${name}.${inner}`] = numberOrNull(rate?.rate);
  }
  return flat;
}

/** For each rate in both reports: its earlier value, its value now and the difference (null when either is unknown). */
export function compareRates(current, previous) {
  const after = flatten(current);
  const before = flatten(previous);
  const changes = {};
  for (const name of Object.keys(after)) {
    if (!(name in before)) continue;
    const delta =
      before[name] === null || after[name] === null ? null : Math.round((after[name] - before[name]) * 1000) / 1000;
    changes[name] = { before: before[name], after: after[name], delta };
  }
  return changes;
}

const cell = (value) => (value === null ? "-" : String(value));

function rows(rates) {
  const lines = [];
  for (const [name, value] of Object.entries(rates)) {
    if ("rate" in value) lines.push(`| ${name} | ${value.n}/${value.d} | ${cell(value.rate)} | ${value.confidence} |`);
    else
      for (const [inner, rate] of Object.entries(value))
        lines.push(`| ${name}.${inner} | ${rate.n}/${rate.d} | ${cell(rate.rate)} | ${rate.confidence} |`);
  }
  return lines;
}

/** The use block as Markdown: how many catalog entries were called, then the names that never were. */
function useLines(use) {
  if (use === undefined) return [];
  const lines = [];
  for (const kind of ["commands", "flags", "tools"]) {
    const total = Object.keys(use[kind]).length;
    const unused = use.unused[kind];
    lines.push(
      `Use ${kind}: ${total - unused.length}/${total} called. Unused: ${unused.length === 0 ? "none" : unused.join(", ")}.`,
    );
  }
  return [...lines, ""];
}

export function renderMarkdown(report) {
  const out = [`# Agent usage audit (schema ${report.schemaVersion})`, ""];
  for (const [agent, block] of Object.entries(report.agents)) {
    out.push(
      `## ${agent}`,
      "",
      `Sessions ${block.sessions}, Harnix sessions ${block.harnixSessions}, sample ${block.sampleSize} (${block.confidence}).`,
      "",
      "| rate | n/d | value | confidence |",
      "| --- | --- | --- | --- |",
      ...rows(block.rates),
      "",
      ...useLines(block.use),
    );
  }
  if (report.unverified !== undefined) out.push(`Unverified: ${report.unverified.join(", ")}.`, "");
  out.push(`Not supported: ${report.unsupported.map((entry) => entry.agent).join(", ")}.`, "");
  return out.join("\n");
}
