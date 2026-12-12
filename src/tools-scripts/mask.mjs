// Masks sensitive values before a tool prints a page or a result: by key name inside JSON, by pattern in free text.
// Heuristic: a clean result proves nothing, so pass --raw only for local viewing and never paste raw output elsewhere.
const KEYS = [
  "password", "passwd", "pwd", "secret", "secretKey", "token", "accessToken", "refreshToken", "idToken", "authorization",
  "apiKey", "api_key", "api-key", "cookie", "setCookie", "session", "sessionId", "signature", "privateKey", "clientSecret",
  "email", "phone", "phoneNumber", "mobile", "address", "fullName", "cardNumber", "cvv", "iban", "ssn",
];
const SENSITIVE_KEY = new RegExp(`^(?:${KEYS.map((key) => key.replace(/[-_]/gu, "[-_]?")).join("|")})$`, "iu");
const PATTERNS = [
  [/\b(Bearer|Basic)\s+[A-Za-z0-9._\-+/=]{12,}/gu, "$1 <masked>"],
  [/https?:\/\/[^\s"']*(?:X-Amz-Signature|Signature=|sig=)[^\s"']*/giu, "<signed-url>"],
  [/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/gu, "<jwt>"],
  [/\b(password|passwd|pwd|secret\w*|token|api[-_]?key|authorization)(["']?\s*[:=]\s*["']?)(?!<masked>)[^\s"',;&]{1,}/giu, "$1$2<masked>"],
  [/[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63}){1,8}/gu, "<email>"],
  [/(?<![0-9])(?:\+?84|0)[0-9]{9,10}(?![0-9])/gu, "<phone>"],
];

function maskText(text) {
  return PATTERNS.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), String(text));
}

function maskValue(value, key) {
  if (key !== undefined && SENSITIVE_KEY.test(key) && (value === null || typeof value !== "object")) return "<masked>";
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        return JSON.stringify(maskValue(JSON.parse(trimmed)));
      } catch {
        /* not JSON: treat as text */
      }
    }
    return maskText(value);
  }
  if (Array.isArray(value)) return value.map((item) => maskValue(item));
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, maskValue(item, name)]));
  }
  return value;
}

/** Masks a JSON-compatible value (by key and by pattern) and returns a new value. */
export function maskSensitive(value) {
  return maskValue(value);
}

/** Masks free text by pattern only. */
export function maskTextOnly(text) {
  return maskText(text);
}
