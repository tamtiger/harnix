// Process compliance of one session: did it preflight before editing, work under a task, review before finishing.
const PREFLIGHT = /harnix\s+workflow\b[^|\n]*--preflight/u;
const TASK_WRITE =
  /harnix\s+workflow\b[^|\n]*--(?:init|init-epic|save|transition|set-check|run-check|run-checks|finish)\b/u;
const FINISH = /harnix\s+workflow\b[^|\n]*--finish\b/u;
const REVIEW_LOAD = /harnix\s+skill\s+harnix-review\b/u;

export const isProductFile = (path) => path.length > 0 && !/(^|\/)\.harnix\//u.test(path);

export function compliance(events) {
  let firstEdit = -1;
  let firstPreflight = -1;
  let firstFinish = -1;
  let review = -1;
  let task = false;
  events.forEach((event, at) => {
    if (event.kind === "edit") {
      if (firstEdit < 0 && isProductFile(event.path)) firstEdit = at;
      return;
    }
    if (event.kind !== "command") return;
    if (firstPreflight < 0 && PREFLIGHT.test(event.command)) firstPreflight = at;
    if (TASK_WRITE.test(event.command)) task = true;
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
  };
}
