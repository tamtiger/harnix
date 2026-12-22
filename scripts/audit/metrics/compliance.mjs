// Process compliance of one session: did it preflight before editing, work under a task, review before finishing.
const PREFLIGHT = /harnix\s+workflow\b[^|\n]*--preflight/u;
const TASK_WRITE =
  /harnix\s+workflow\b[^|\n]*--(?:init|init-epic|save|transition|set-check|run-check|run-checks|finish)\b/u;
const FINISH = /harnix\s+workflow\b[^|\n]*--finish\b/u;
const REVIEW_LOAD = /harnix\s+skill\s+harnix-review\b/u;
const REPLAN_WRITE =
  /harnix\s+workflow\b(?=[^|\n]*--reason\b)[^|\n]*--(?:set-criterion|add-criterion|remove-criterion|set-check|replace-check|remove-check)\b/u;

/** The checkpoint of the first brief workflow result, which is the edit's own when a command chained later writes. */
const checkpointOf = (text) => /"checkpoint"\s*:\s*"(\w+)"/u.exec(text)?.[1];

/** A product file: not Harnix state and not documentation (a docs-only edit is Bypass and needs no task or skill). */
export const isProductFile = (path) =>
  path.length > 0 && !/(^|\/)\.harnix\//u.test(path) && !/(^|\/)docs\//u.test(path) && !/\.md$/iu.test(path);

export function compliance(events) {
  let firstEdit = -1;
  let firstPreflight = -1;
  let firstFinish = -1;
  let review = -1;
  let task = false;
  let replanSaves = 0;
  // An obligation edit that leaves the checkpoint at planning is ordinary drafting; a replan reports `replan`.
  const drafting = new Set(
    events
      .filter((event) => event.kind === "result" && checkpointOf(event.text) === "planning")
      .map((event) => event.callId),
  );
  events.forEach((event, at) => {
    // A subagent's events follow the main ones in the session, so they say nothing about the main agent's order.
    if (event.child === true) return;
    if (event.kind === "edit") {
      if (firstEdit < 0 && isProductFile(event.path)) firstEdit = at;
      return;
    }
    if (event.kind === "subagent" && event.isReviewer === true && review < 0) review = at;
    if (event.kind !== "command") return;
    if (firstPreflight < 0 && PREFLIGHT.test(event.command)) firstPreflight = at;
    if (TASK_WRITE.test(event.command)) task = true;
    if (REPLAN_WRITE.test(event.command) && !drafting.has(event.callId)) replanSaves += 1;
    if (firstFinish < 0 && FINISH.test(event.command)) firstFinish = at;
    if (review < 0 && REVIEW_LOAD.test(event.command)) review = at;
  });
  const editing = firstEdit >= 0;
  return {
    sessionsEditing: editing ? 1 : 0,
    editingWithPreflight: editing && firstPreflight >= 0 && firstPreflight < firstEdit ? 1 : 0,
    editingWithTask: editing && task ? 1 : 0,
    sessionsFinished: firstFinish >= 0 ? 1 : 0,
    finishedWithReview: firstFinish >= 0 && review >= 0 && review < firstFinish ? 1 : 0,
    replanSaves,
  };
}
