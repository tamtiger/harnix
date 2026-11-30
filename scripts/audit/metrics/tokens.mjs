// Context cost seen from outside: how many characters `harnix` results put in front of the agent. Counts only.
const HARNIX_CALL = /\bharnix\s+[a-z]/u;
const BIG_RESULT = 20_000;

export function tokens(events) {
  const counters = { resultChars: 0, bigResults: 0, workflowMdReads: 0 };
  const calls = new Set();
  for (const event of events) {
    if (event.kind === "command") {
      if (/workflow\.md/u.test(event.command)) counters.workflowMdReads += 1;
      if (HARNIX_CALL.test(event.command) && event.callId !== undefined) calls.add(event.callId);
    } else if (event.kind === "read" && /(^|\/)workflow\.md$/u.test(event.path)) counters.workflowMdReads += 1;
    else if (event.kind === "result" && calls.has(event.callId)) {
      counters.resultChars += event.length;
      if (event.length > BIG_RESULT) counters.bigResults += 1;
    }
  }
  return counters;
}
