type Trigger = readonly [skill: string, pattern: RegExp];

/**
 * One keyword table for `harnix skill --suggest`, `--init`, `--preflight` and the advisory at ready. Patterns are written
 * for folded text (see `foldText`): lower case, without Vietnamese accents, so an unaccented prompt matches as well.
 */
export const TECHNIQUE_TRIGGERS: readonly Trigger[] = [
  ["harnix-arch-review", /\benterprise\b|\bwbs\b|\bbff\b|architecture|kien truc/u],
  [
    "harnix-bugfix-preserve",
    /(?:sua loi|sua bug|\bfix(?:ing)?\b).*(?:khong (?:lam )?(?:hong|vo|anh huong)|without breaking)|khong lam hong|giu nguyen hanh vi/u,
  ],
  ["harnix-exercise", /chay that|chay thu that|\be2e\b|\bprove\b.*\b(?:works?|running)\b/u],
  [
    "harnix-flaky-test",
    /\bflaky\b|intermittent|chap chon|\btiming\b|race condition|luc (?:xanh|pass|duoc|chay duoc),? luc (?:do|fail|khong|loi)|test\b.*khong on dinh/u,
  ],
  [
    "harnix-migration-safety",
    /\bmigrations?\b|migrations\/|breaking change|contract break|chuyen doi schema|di tru|doi (?:dinh dang|cau truc|kieu|schema) .{0,20}(?:du lieu|luu|bang|cot)|(?:chang|convert|renam)\w* .{0,20}(?:stored|existing) data|\bold records?\b/u,
  ],
  [
    "harnix-security-lens",
    /security|traversal|injection|\bsecrets?\b|bao mat|\bauth\b|authenticat|authoriz|\bupload|tai (?:file|tep|anh) (?:len|theo ten)|user.?supplied|untrusted|\bxss\b|\bcsrf\b|phan quyen|mat khau|\bpasswords?\b/u,
  ],
  ["harnix-sequential-thinking", /refactor|tai cau truc|danh doi|trade-?offs?\b/u],
  [
    "harnix-verification-gap",
    /\bgaps?\b|blind ?spots?\b|\bcoverage\b|\btest\b.{0,20}\bthieu\b|\bthieu\b.{0,20}\b(?:test|truong hop)\b|missing (?:tests?|cases?)/u,
  ],
];

/** Workflow skills a request can name directly; only the search suggests them, since the workflow routes to them itself. */
const WORKFLOW_TRIGGERS: readonly Trigger[] = [
  [
    "harnix-debug",
    /tim nguyen nhan|nguyen nhan goc|root cause|\bbug\b|(?:ra|bi|tinh) sai|bi loi|stack ?trace|\bcrash/u,
  ],
  [
    "harnix-research",
    /nghien cuu|(?:nen dung|so sanh) (?:\S+ )?(?:thu vien|cong cu|framework)|which (?:library|framework)/u,
  ],
  [
    "harnix-review",
    /\breview\b.*(?:\bdiff\b|\bcode\b|\bcommit|\bpr\b|nhanh)|(?:ra soat|xem lai) (?:\S+ )?(?:diff|code|ma nguon|thay doi)/u,
  ],
];

/** Lower case without accents, so `đỏ`, `đo` and a prompt typed without accents read the same. */
export function foldText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/đ/gu, "d");
}

const matching = (triggers: readonly Trigger[], text: string): string[] => {
  const folded = foldText(text);
  return triggers.filter(([, pattern]) => pattern.test(folded)).map(([skill]) => skill);
};

/** Technique skills the wording calls for, in table order. */
export const matchTechniques = (text: string): string[] => matching(TECHNIQUE_TRIGGERS, text);

/** Technique and workflow skills the wording calls for. */
export const matchSkills = (text: string): string[] => [...matchTechniques(text), ...matching(WORKFLOW_TRIGGERS, text)];
