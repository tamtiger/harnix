// Heuristic: a harnix result that names a skill (a notice or a hint) and whether that skill was loaded in the next five
// commands. It shows a habit, not a cause; the report marks it low confidence.
const HARNIX_CALL = /\bharnix\s+[a-z]/u;
const NAMED_SKILL = /harnix skill (harnix-[a-z-]+)/gu;
const WINDOW = 5;

export function advisory(events) {
  const counters = { advisorySeen: 0, advisoryFollowed: 0 };
  const calls = new Set();
  events.forEach((event, at) => {
    if (event.kind === "command" && HARNIX_CALL.test(event.command) && event.callId !== undefined)
      calls.add(event.callId);
    if (event.kind !== "result" || !calls.has(event.callId)) return;
    const named = new Set([...event.text.matchAll(NAMED_SKILL)].map((match) => match[1]));
    const next = events
      .slice(at + 1)
      .filter((later) => later.kind === "command")
      .slice(0, WINDOW);
    for (const skill of named) {
      counters.advisorySeen += 1;
      if (next.some((later) => later.command.includes(`harnix skill ${skill}`))) counters.advisoryFollowed += 1;
    }
  });
  return counters;
}
