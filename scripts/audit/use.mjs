// The `use` block of an agent report: how many times each public command, workflow flag and packaged tool was called, and
// which ones never were. Names come only from the closed catalog, so nothing a session said can enter the report.

const countsOf = (names, seen = {}) => Object.fromEntries(names.map((name) => [name, seen[name] ?? 0]));
const unusedOf = (counts) =>
  Object.entries(counts)
    .filter(([, count]) => count === 0)
    .map(([name]) => name);

/** `used` is `counters.use` summed over sessions; an entry the sessions never called still shows with 0. */
export function buildUse(used = {}, catalog) {
  const commands = countsOf(catalog.COMMANDS, used.commands);
  const flags = countsOf(catalog.WORKFLOW_FLAGS, used.flags);
  const tools = countsOf(catalog.TOOLS, used.tools);
  return {
    commands,
    flags,
    tools,
    unused: { commands: unusedOf(commands), flags: unusedOf(flags), tools: unusedOf(tools) },
  };
}
