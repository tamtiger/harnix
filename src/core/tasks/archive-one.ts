import { epicOf, planArchive, readableTask, SAFE_ID, type ArchivePlan, type SkipReason } from "./archive.js";
import { locateTask } from "./task-location.js";

const SELECT_REFUSALS: Partial<Record<SkipReason, (id: string) => string>> = {
  active: (id) =>
    `Task ${id} is the active task, so it stays.\nGợi ý: harnix pause rồi harnix archive --task ${id} --apply.`,
  "not-terminal": (id) =>
    `Task ${id} is not finished, so it cannot be archived.\nGợi ý: khi người dùng muốn bỏ hẳn: harnix workflow --cancel --task ${id} --reason "<lý do>", rồi harnix archive --task ${id} --apply.`,
  "follow-up-open": (id) =>
    `An unfinished task follows up on ${id}, so it stays until that one ends.\nGợi ý: harnix tasks --status in_progress liệt kê task đang mở.`,
  "archived-copy-exists": (id) =>
    `Task ${id} already has a copy in the archive, so nothing was moved.\nGợi ý: so sánh hai bản trước khi xử lý bằng tay.`,
};

/** Why the epic of a member stays, when `harnix archive --apply` would refuse the epic as well. */
const EPIC_REFUSALS: Partial<Record<SkipReason, (epic: string) => string>> = {
  "legacy-layout": (epic) =>
    `epic ${epic}, which is stored in the older layout and is not archived.\nGợi ý: harnix update chuyển epic sang bố cục theo tháng, rồi chạy lại.`,
  "unreadable-member": (epic) =>
    `epic ${epic}, and another member of it cannot be read, so the epic stays.\nGợi ý: harnix doctor nêu task hỏng.`,
  "archived-copy-exists": (epic) =>
    `epic ${epic}, and a member of it already has a copy in the archive, so the epic stays.\nGợi ý: so sánh hai bản trước khi xử lý bằng tay.`,
  active: (epic) => `epic ${epic}, and a member of it is the active task.\nGợi ý: harnix pause trước.`,
};

/** The plan for one named task, whatever its age; every other rule of `planArchive` still holds. */
export async function planArchiveTask(harnixRoot: string, id: string): Promise<ArchivePlan> {
  // Every finished task counts as old enough here; the user named it.
  const plan = await planArchive(harnixRoot, { days: 0, now: Number.POSITIVE_INFINITY });
  const chosen: ArchivePlan = { days: 0, tasks: [], epics: [], epicMembers: {}, skipped: [], invalid: [] };
  if (plan.tasks.includes(id)) return { ...chosen, tasks: [id] };
  const location = SAFE_ID.test(id) ? await locateTask(harnixRoot, id) : undefined;
  if (location === undefined)
    throw new Error(`Task ${id} was not found.\nGợi ý: harnix tasks --limit 20 liệt kê id của task.`);
  if (location.kind === "archive")
    throw new Error(`Task ${id} is already archived.\nGợi ý: harnix archive --restore ${id} đưa nó về.`);
  const task = await readableTask(harnixRoot, id, false);
  if (task === undefined)
    throw new Error(`Task ${id} cannot be read, so it is not moved.\nGợi ý: harnix doctor nêu lỗi của task.`);
  const epic = epicOf(task);
  const reason = plan.skipped.find((item) => item.kind === "task" && item.id === id)?.reason;
  const refusal = reason === undefined ? undefined : SELECT_REFUSALS[reason];
  if (refusal !== undefined && (epic === undefined || reason === "active" || reason === "not-terminal"))
    throw new Error(refusal(id));
  if (epic === undefined)
    throw new Error(`Task ${id} has no readable end time, so it stays.\nGợi ý: harnix doctor nêu lỗi của task.`);
  const epicReason = plan.skipped.find((item) => item.kind === "epic" && item.id === epic)?.reason;
  const held = epicReason === undefined ? undefined : EPIC_REFUSALS[epicReason];
  if (held !== undefined) throw new Error(`Task ${id} belongs to ${held(epic)}`);
  throw new Error(
    `Task ${id} belongs to epic ${epic}, which is archived as a whole with its members.\nGợi ý: harnix archive --apply cất cả epic khi mọi thành viên đã kết thúc quá số ngày.`,
  );
}
