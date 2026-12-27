/** A signal a line of text carries; the name is the only thing ever reported, never the matched value. */
export interface LineRule {
  name: string;
  pattern: RegExp;
}

/** Vendor-prefix formats are specific enough to need no type exclusion; the generic rules need a quoted value or a whole line. */
export const SECRET_RULES: readonly LineRule[] = [
  { name: "aws-access-key", pattern: /AKIA[0-9A-Z]{16}/u },
  { name: "github-token", pattern: /gh[pousr]_[A-Za-z0-9_]{36,255}|github_pat_[A-Za-z0-9_]{22,}/u },
  { name: "stripe-live-key", pattern: /(?:sk|rk)_live_[0-9a-zA-Z]{24,}/u },
  { name: "slack-token", pattern: /xox[baprs]-[0-9a-zA-Z-]{10,}/u },
  { name: "google-api-key", pattern: /AIza[0-9A-Za-z_-]{35}/u },
  { name: "anthropic-api-key", pattern: /sk-ant-[A-Za-z0-9_-]{40,}/u },
  { name: "private-key", pattern: /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/u },
  { name: "jwt", pattern: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/u },
  {
    name: "connection-string-password",
    pattern: /\b[a-z][a-z0-9+.-]{0,31}:\/\/[^\s'"/@:]+:[^\s'"/@]+@/iu,
  },
  {
    name: "credential-assignment",
    pattern: /(?:api[_-]?key|password|passwd|secret|token)["']?\s*[:=]\s*["'](?!<|\$\{|\{\{)[^"'\s]{8,}["']/iu,
  },
  {
    // The whole line of an .env or YAML file, and a value with a digit: anything looser reports ordinary code.
    name: "unquoted-credential",
    pattern:
      /^\s*(?:export\s+|-\s+)?[\w.-]{0,60}(?:api[_-]?key|access[_-]?key|password|passwd|secret|token)[\w-]{0,20}(?:=|:\s+)(?=[^\s]{0,1999}\d)[^\s,;(){}[\]$<"'`]{8,}\s*(?:#.*)?$/iu,
  },
];

export const PLACEHOLDER_VALUE = /(?:change[-_ ]?me|x{4,}|your[-_ ]|example|dummy|sample|placeholder|fake|redacted)/iu;

/** Lines that start a merge conflict; a lone `=======` alone is a Markdown rule and is not reported. */
export const CONFLICT_START = /^(?:<{7}|>{7})(?: |$)/u;
