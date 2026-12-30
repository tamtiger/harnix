import { foldText } from "src/core/workflow/technique-triggers.js";

/**
 * The wording that calls for each packaged tool, one table for `harnix skill --suggest` and the hint of an unknown tool
 * name. Patterns are written for folded text (lower case, no Vietnamese accents). A tool scores one point per pattern,
 * so a request that names two sides of a situation outranks one that names a single side.
 */
const SITUATIONS: Readonly<Record<string, readonly RegExp[]>> = {
  "run-summary": [
    /\b(?:logs?|output|ket qua|test|build)\b.{0,30}\b(?:qua |rat |too |very )?(?:dai|long|huge)\b/u,
    /\b(?:chi|only|just)\b.{0,30}\b(?:test|loi|errors?|fail\w*|do|hong)\b/u,
    /\btests? (?:nao|which|that).{0,20}\b(?:do|fail\w*|hong)\b|\bwhich tests? fail|\b(?:run|chay)\b.{0,20}\btests?\b.{0,30}\b(?:nhieu lan|repeat\w*|times|lan)\b|\bsummar\w+ .{0,20}\b(?:test|build)\b|\btom tat .{0,20}\b(?:test|build|log)\b/u,
  ],
  "office-text": [
    /\b(?:xlsx|docx|pdf|excel|spreadsheets?|file word|tep word|word (?:documents?|files?)|ms word|bang tinh)\b/u,
  ],
  browser: [
    /\b(?:screen ?shots?|chup (?:lai )?(?:man hinh|trang|giao dien|anh trang))\b/u,
    /\b(?:web ?page|the page|this page|home ?page|trang (?:web|chu|nay)|website|giao dien)\b.{0,50}\b(?:mobile|phone|dien thoai|responsive|tran ngang|overflow\w*|render\w*|hien thi|layout|vo|console|khung hinh|kich thuoc|co man hinh)\b/u,
    /\b(?:mobile|phone|dien thoai|responsive)\b.{0,50}\b(?:page|trang|website|giao dien|layout)\b/u,
  ],
  "e2e-all": [
    /\be2e\b.{0,30}\b(?:all|every|suite|scripts?|folder|toan bo|tat ca|thu muc|ca bo)\b|\b(?:all|every|toan bo|tat ca|cac)\b.{0,30}\be2e\b/u,
  ],
  "with-server": [
    /\b(?:start|bat|khoi dong|chay|boot|spin up)\b.{0,25}\b(?:dev )?server\b.{0,60}\b(?:roi|then|xong|sau do|and|tat|stop)\b/u,
    /\b(?:start|bat|khoi dong)\b.{0,25}\bserver\b.{0,80}\b(?:stop|shut|tat|kill)\b/u,
    /\b(?:stop|tat|kill|shut)\b.{0,25}\bserver\b.{0,30}\b(?:xong|after|when|done|afterwards|khi)\b/u,
  ],
  "port-who": [
    /\b(?:port|cong) \d{2,5}\b/u,
    /\b(?:port|cong)\b.{0,40}\b(?:in use|taken|busy|held|listen\w*|dang (?:bi )?(?:dung|chiem|ban)|bi chiem|chiem|tien trinh)\b|\beaddrinuse\b/u,
  ],
  peek: [
    /\b(?:big|large|huge|lon|to|nang|khong lo|gb|mb|\d+ ?[mg]b)\b.{0,40}\b(?:json|jsonl|csv|tsv)\b|\b(?:json|jsonl|csv|tsv)\b.{0,40}\b(?:big|large|huge|lon|nang|khong lo|\d+ ?[mg]b)\b/u,
    /\b(?:shape|structure|cau truc|cac cot|columns|truong|field)\b.{0,30}\b(?:json|jsonl|csv|tsv)\b|\b(?:json|jsonl|csv|tsv)\b.{0,40}\b(?:shape|structure|cau truc|cac cot|columns|truong|field)\b/u,
  ],
  "text-check": [
    /\b(?:mojibake|loi font|sai font|loi (?:ma hoa|encoding|dau)|garbled|encoding (?:problem|issue|error)|u\+fffd|bom|crlf|zero.width|invisible characters?|ky tu (?:la|an|vo hinh))\b/u,
  ],
  "env-check": [
    /\.env\b.{0,60}(?:example|thieu|missing|so sanh|compare|bien|keys?)|(?:thieu|missing|compare|so sanh|bien).{0,40}\.env\b/u,
  ],
  redact: [
    /\b(?:mask|redact|scrub|strip|an|che|xoa|bo)\b.{0,30}\b(?:secrets?|tokens?|passwords?|credentials?|mat khau|thong tin nhay cam|khoa bi mat)\b|\b(?:secrets?|passwords?|tokens?|mat khau)\b.{0,40}\b(?:mask|redact|scrub|che (?:giup|di|lai))\b/u,
  ],
  precommit: [
    /\b(?:before|truoc khi) (?:i |we |toi )?commit\b|\bstaged (?:files?|changes)\b|\bpre-?commit\b|\b(?:merge )?conflict markers?\b/u,
  ],
  "prove-test": [
    /\b(?:chung minh|prove|proof|make sure|bao dam|dam bao|kiem)\b.{0,40}\btests?\b.{0,40}\b(?:bat duoc|catch\w*|fail\w*|detect\w*|do)\b/u,
    /\btests?\b.{0,30}\b(?:really|actually|thuc su|that su|co)\b.{0,10}\b(?:bat duoc|catch\w*|detect\w*)\b|\bmutation test\w*\b|\btests?\b.{0,40}\b(?:without the fix|khi bo ban sua|chua co ban sua)\b/u,
  ],
  "review-page": [
    /\b(?:xem|duyet|review|doc|read|look at|show)\b.{0,40}\b(?:plan|diff|ke hoach|thay doi|changes?)\b.{0,40}\b(?:trinh duyet|browser|html|trang (?:web|html)|web ?page)\b/u,
    /\b(?:gop y|comment|annotat\w*|nhan xet)\b.{0,40}\b(?:tung dong|theo dong|vao (?:plan|diff|ke hoach)|on (?:the )?(?:plan|diff)|inline|line by line)\b/u,
    /\b(?:gop y|comment|annotat\w*|ghim|pin|chi (?:vao|ra)|point)\b.{0,40}\b(?:anh chup|anh man hinh|screenshots?|giao dien)\b/u,
  ],
  "compare-page": [
    /\b(?:so sanh|compare|chon|choose|pick|xem|show)\b.{0,40}\b(?:phuong an|mau|kieu|options?|variants?|mock-?ups?|designs?)\b.{0,30}\b(?:giao dien|thiet ke|ui|layout|man hinh|design|mock-?ups?|canh nhau|side by side)\b/u,
    /\b(?:mock-?ups?|phuong an giao dien|ui (?:options?|variants?))\b.{0,40}\b(?:canh nhau|side by side|so sanh|compare|chon|choose|pick)\b/u,
  ],
  rules: [
    /\b(?:luat|quy tac|rules?|kien truc|architecture|phu thuoc|dependency)\b.{0,60}\b(?:import\w*|duoc goi|vi pham|violat\w*|bi cam|forbid\w*|boundar\w*)\b/u,
    /\b(?:cam|khong (?:duoc|cho)|must not|forbid\w*|prevent)\b.{0,60}\bimport\w*\b/u,
  ],
  "find-polluter": [
    /\b(?:which|find|tim|test nao)\b.{0,40}\b(?:pollut\w*|lam ban|gay rac|de lai file|leaves? .{0,15}files?|lam hong test khac|breaks? (?:other|another) tests?)\b/u,
  ],
  "skill-scan": [
    /\b(?:scan|quet|kiem tra|check|audit)\b.{0,40}\bskills?\b.{0,60}\b(?:an toan|safe\w*|la|malicious|doc hai|third.party|download\w*|tai ve|injection)\b|\b(?:third.party|downloaded) skills?\b/u,
  ],
  guard: [
    /\b(?:is it safe|co an toan|nguy hiem|dangerous|destructive)\b.{0,40}\b(?:command|lenh|sql)\b|\b(?:command|lenh|sql)\b.{0,40}\b(?:safe to run|co an toan|nguy hiem|dangerous|destructive)\b/u,
  ],
  knowledge: [/\b(?:save|luu|remember|ghi lai)\b.{0,40}\b(?:module|kien thuc|knowledge)\b|\bmodule knowledge\b/u],
  "session-report": [
    /\b(?:count|dem|bao nhieu|thong ke|how many)\b.{0,40}\b(?:agent )?(?:sessions?|phien)\b|\btokens?\b.{0,30}\b(?:da dung|used|spent)\b/u,
  ],
};

/** Names of the packaged tools the wording calls for, best first; a tie keeps the order of the table. */
export function matchTools(text: string): string[] {
  const folded = foldText(text);
  return Object.entries(SITUATIONS)
    .map(([name, patterns]) => ({ name, score: patterns.filter((pattern) => pattern.test(folded)).length }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ name }) => name);
}

/** Public commands a request can call for without naming them; `--suggest` lists them before the packaged tools. */
const COMMANDS: readonly { name: string; summary: string; patterns: readonly RegExp[] }[] = [
  {
    name: "leftovers",
    summary:
      "Lists what is still open: unfinished tasks, owed work, unproven checks, uncommitted and unpushed changes.",
    patterns: [
      /\bcon (?:gi|cai gi|viec gi|viec nao|nhung gi) (?:nua|chua|ton|can|phai|khong|ko)\b/u,
      /\bviec (?:con )?(?:ton dong|con no|dang do|bo do)\b/u,
      /\bwhat(?: is|'s|s)? (?:still )?(?:left|remaining|pending|outstanding)\b/u,
      /\banything (?:else )?(?:left|remaining|outstanding)\b|\banything else to do\b/u,
      /\b(?:leftovers?|unfinished work|loose ends)\b/u,
    ],
  },
];

/** The public commands the wording calls for. */
export function matchCommands(text: string): { name: string; summary: string }[] {
  const folded = foldText(text);
  return COMMANDS.filter(({ patterns }) => patterns.some((pattern) => pattern.test(folded))).map(
    ({ name, summary }) => ({ name, summary }),
  );
}

/** What a person calls a tool that does not exist, by the packaged tool that does the job. */
const ALIASES: Readonly<Record<string, readonly string[]>> = {
  browser: ["screenshot", "shot", "playwright", "chrome", "page", "viewport", "responsive"],
  "e2e-all": ["e2e"],
  "env-check": ["env", "dotenv"],
  "find-polluter": ["polluter", "bisect"],
  guard: ["danger", "destructive"],
  "office-text": ["excel", "xlsx", "docx", "word", "spreadsheet", "pdf"],
  peek: ["json", "jsonl", "jq", "csv", "tsv", "head", "log"],
  "port-who": ["port", "netstat", "lsof"],
  precommit: ["commit", "staged", "secrets"],
  "prove-test": ["mutation", "mutate", "prove"],
  redact: ["mask", "sanitize", "scrub"],
  "compare-page": ["compare", "mockup", "mockups", "variants"],
  "review-page": ["review", "annotate", "diff-page", "plan-page"],
  rules: ["rule", "boundaries", "archgate", "dependency-rules"],
  "run-summary": ["test", "tests", "build", "run", "summary", "vitest", "jest"],
  "session-report": ["sessions", "transcripts", "usage"],
  "skill-scan": ["scan", "skills"],
  "text-check": ["encoding", "mojibake", "bom", "unicode"],
  "with-server": ["server", "serve", "dev-server"],
};

/** The packaged tool that does what an unknown name asks for, by a whole word of that name. */
export function toolForAlias(name: string): string | undefined {
  const words = new Set([name.toLowerCase(), ...name.toLowerCase().split(/[^a-z0-9]+/u)]);
  return Object.entries(ALIASES).find(([, aliases]) => aliases.some((alias) => words.has(alias)))?.[0];
}

/** For the tests: the tools that have a situation. */
export const SITUATION_TOOLS: readonly string[] = Object.keys(SITUATIONS);
