/** The wording that makes a technique skill worth loading, for the advisory at ready (title, goal, criteria, paths). */
export const TECHNIQUE_TRIGGERS: readonly (readonly [skill: string, pattern: RegExp])[] = [
  ["harnix-arch-review", /\benterprise\b|\bwbs\b|\bbff\b|architecture|kiến trúc/u],
  ["harnix-migration-safety", /\bmigration\b|migrations\/|breaking change|contract break|chuyển đổi schema|di trú/u],
  ["harnix-security-lens", /security|traversal|injection|\bsecrets?\b|bảo mật|\bauth\b|authenticat|authoriz/u],
];
