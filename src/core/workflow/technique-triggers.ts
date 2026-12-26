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
    /\bflaky\b|intermittent|chap chon|\b(?:tests?|ci|failures?)\b.{0,30}\btiming\b|\btiming\b.{0,30}\b(?:tests?|fail\w*|ci)\b|race condition|luc (?:xanh|pass|duoc|chay duoc),? luc (?:do|fail|khong|loi)|test\b.*khong on dinh/u,
  ],
  [
    "harnix-migration-safety",
    /\bmigrations?\b|migrations\/|breaking change|contract break|chuyen doi schema|di tru|\bdoi (?:dinh dang|cau truc|schema) .{0,20}\b(?:du lieu|luu)\b|\bdoi (?:cau truc|schema) .{0,10}\bbang\b|\bdoi kieu (?:du lieu|cot)\b|\b(?:cot|truong)\b.{0,15}\bschema\b|(?:chang|convert|renam)\w* .{0,20}(?:stored|existing) data|\bold records?\b/u,
  ],
  [
    "harnix-security-lens",
    /security|traversal|injection|\bsecrets?\b|bao mat|\bauth\b|authenticat|authoriz|\bupload|tai (?:file|tep|anh) (?:len|theo ten)|user.?supplied|untrusted|\bxss\b|\bcsrf\b|phan quyen|mat khau|\bpasswords?\b/u,
  ],
  ["harnix-sequential-thinking", /refactor|tai cau truc|danh doi|trade-?offs?\b/u],
  [
    "harnix-verification-gap",
    /\b(?:tests?|coverage|verification)\b.{0,20}\bgaps?\b|\bgaps?\b.{0,20}\b(?:tests?|coverage|verification)\b|blind ?spots?\b|\bcoverage\b|\btest\b.{0,20}\bthieu\b|\bthieu\b.{0,20}\b(?:test|truong hop)\b|missing (?:tests?|cases?)/u,
  ],
];

/** Workflow skills a request can name directly; only the search suggests them, since the workflow routes to them itself. */
const WORKFLOW_TRIGGERS: readonly Trigger[] = [
  [
    "harnix-debug",
    /tim nguyen nhan|nguyen nhan goc|root cause|\bbug\b|\b(?:ra|bi|tinh) sai\b|\bbi loi\b|stack ?trace|\bcrash/u,
  ],
  [
    "harnix-research",
    /nghien cuu|khao sat|\btra (?:cuu|xem)\b|(?:nen dung|so sanh) (?:\S+ )?(?:thu vien|cong cu|framework|giai phap|dich vu)|which (?:library|framework)|(?:tim|tra|kiem tra|xem|doc) (?:\S+ ){0,3}(?:tren (?:mang|web|internet)|online)|\btim hieu\b.{0,60}\b(?:cong nghe|thu vien|giai phap|cach (?:lam|cac)|thi truong|doi thu|hien nay|moi nhat|nen)\b|\bso sanh\b.{0,60}\b(?:nen (?:chon|dung)|cai nao|hien nay|uu nhuoc)\b|\b(?:con|het) (?:duoc )?ho tro (?:toi|den)\b|\bban moi nhat (?:cua|la)\b/u,
  ],
  [
    "harnix-review",
    /\breview\b.*(?:\bdiff\b|\bcode\b|\bcommit|\bpr\b|\bnhanh (?:nay|hien tai|git)\b)|(?:ra soat|xem lai) (?:\S+ )?(?:diff|code|ma nguon|thay doi)/u,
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
