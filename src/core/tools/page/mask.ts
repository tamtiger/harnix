import { LOG_RULES } from "src/core/workflow/output-redaction.js";
import { redactSecrets } from "src/core/workflow/secret-scan.js";

/**
 * What a page hides: credentials and the home directory of this machine. The masking of logs would also hide a changed
 * route (`"/api/orders/1"`), a web link or a type (`token: string`), and a reviewer must see those.
 */
export interface PageMask {
  /** `settings` also hides an unquoted `NAME=value` whose name says it is a credential, as in an `.env` or YAML file. */
  (text: string, kind: "code" | "settings"): { text: string; masked: number };
}

const SECRET = "<redacted>";
const HOME = "<home>";
const [, BEARER, ASSIGNMENT] = LOG_RULES;
const WINDOWS_HOME = /\b[A-Za-z]:(?:\\{1,2}|\/)Users(?:\\{1,2}|\/)[^\s\\/"'<>|:]+/gu;
/** The rule for the header line leaves the key itself; every line down to the footer goes, its diff sign stays. */
const KEY_BODY = /(<redacted>)([^<]{1,20000}?)(-----END (?:[A-Z0-9]+ )*PRIVATE KEY-----)/gu;

const count = (text: string, token: string): number => text.split(token).length - 1;

/** `home` is the home directory of the user; it is hidden wherever it stands, with either separator. */
export function createPageMask(home: string): PageMask {
  const parts = home.split(/[\\/]+/u).filter((part) => part !== "");
  const literal = parts.map((part) => part.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")).join("[\\\\/]{1,2}");
  // A root as home (a container) would match everywhere, so it is left out.
  const own =
    parts.length < 2 ? undefined : new RegExp(`${home.startsWith("/") ? "/" : ""}${literal}(?![\\w-])`, "giu");
  return (text, kind) => {
    let result = redactSecrets(text, { code: true });
    result = result.replace(KEY_BODY, (_whole, head: string, body: string) => {
      return head + body.replace(/^([+\- ]?)\S.*$/gmu, `$1${SECRET}`);
    });
    for (const rule of kind === "settings" ? [BEARER!, ASSIGNMENT!] : [BEARER!])
      result = result.replace(rule, (_whole, prefix: string) => `${prefix}${SECRET}`);
    if (own !== undefined) result = result.replace(own, HOME);
    result = result.replace(WINDOWS_HOME, HOME);
    const masked = [SECRET, HOME].reduce(
      (sum, token) => sum + Math.max(0, count(result, token) - count(text, token)),
      0,
    );
    return { text: result, masked };
  };
}
