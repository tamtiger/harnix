import { readdir } from "node:fs/promises";

import { LEARNED_SPEC_PATH } from "src/core/journal/learned-blocks.js";
import { countPromotedRules } from "src/core/journal/learned-spec.js";
import { compareCodeUnits } from "src/utils/order.js";
import { resolveSafeHarnixPath } from "src/utils/paths.js";

export const MAX_SPEC_POINTER_CHARACTERS = 600;
const MAX_GUIDES = 8;
const MAX_SKILLS = 4;
/** Only a plain slug is printed: a file name is repository text and the pointer sits outside the untrusted frame. */
const SLUG = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/u;
const MAX_NAME = 40;

const isSlug = (name: string): boolean => name.length <= MAX_NAME && SLUG.test(name);

async function entries(root: string, path: string): Promise<{ name: string; folder: boolean }[]> {
  try {
    const found = await readdir(await resolveSafeHarnixPath(root, path), { withFileTypes: true });
    return found
      .filter((entry) => entry.isFile() || entry.isDirectory())
      .map((entry) => ({ name: entry.name, folder: entry.isDirectory() }))
      .sort((left, right) => compareCodeUnits(left.name, right.name));
  } catch {
    return [];
  }
}

const guideName = (name: string): string | undefined =>
  name.endsWith(".md") && isSlug(name.slice(0, -3)) ? name : undefined;

/** Guide files below `.harnix/spec/guides`, top level first, then one folder down (`languages/typescript.md`). */
async function guides(root: string): Promise<string[]> {
  const top = await entries(root, "spec/guides");
  const files = top.flatMap((entry) => (entry.folder ? [] : (guideName(entry.name) ?? [])));
  for (const folder of top.filter((entry) => entry.folder && isSlug(entry.name)))
    for (const entry of await entries(root, `spec/guides/${folder.name}`))
      if (!entry.folder && guideName(entry.name) !== undefined) files.push(`${folder.name}/${entry.name}`);
  return files;
}

async function skills(root: string): Promise<string[]> {
  const names: string[] = [];
  for (const entry of await entries(root, "spec/skills")) {
    if (!entry.folder || !isSlug(entry.name)) continue;
    if ((await entries(root, `spec/skills/${entry.name}`)).some((file) => !file.folder && file.name === "SKILL.md"))
      names.push(entry.name);
  }
  return names;
}

const listed = (names: readonly string[], limit: number): string =>
  names.length <= limit
    ? names.join(", ")
    : `${names.slice(0, limit).join(", ")} and ${String(names.length - limit)} more`;

/** One line naming the project's own skills, or "" when it has none. Shown with and without an active task. */
export async function projectSkillPointer(root: string): Promise<string> {
  const names = await skills(root);
  if (names.length === 0) return "";
  return `Project skills: ${listed(names, MAX_SKILLS)}. Load one that fits the request with \`harnix skill <name> --raw\`.`;
}

/**
 * Where the project's own rules are, for a prompt with no active task: small work needs no task but still has to follow
 * them. It names files and counts only, reads no guide, and is "" when the project has none of them.
 */
export async function specPointers(root: string): Promise<string> {
  const files = await guides(root);
  const rules = await countPromotedRules(root);
  const parts = [
    ...(files.length === 0 ? [] : [`the guides that apply in \`.harnix/spec/guides/\` (${listed(files, MAX_GUIDES)})`]),
    ...(rules === 0
      ? []
      : [`\`${LEARNED_SPEC_PATH}\` (${String(rules)} rule${rules === 1 ? "" : "s"} the user approved)`]),
  ];
  const lead =
    parts.length === 0
      ? ""
      : `Project rules apply to every edit, with or without a task. Before the first edit read ${parts.join(" and ")}.`;
  const skill = await projectSkillPointer(root);
  const text = [lead, skill].filter((line) => line.length > 0).join("\n");
  // Every list above is bounded; a combination of very long names still keeps the more useful first line.
  return text.length <= MAX_SPEC_POINTER_CHARACTERS ? text : lead.slice(0, MAX_SPEC_POINTER_CHARACTERS);
}
