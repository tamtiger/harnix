/** What a mock-up holds that its frame will not show: no script runs there and nothing is loaded, not even a local file. */

export interface BlockedItem {
  kind: "script" | "resource";
  what: string;
}

const MAX_WHAT = 160;

/** Without its comments, found by position: a lazy pattern would be slow on text made of comment openings. */
function withoutComments(html: string): string {
  let result = "";
  let cursor = 0;
  while (true) {
    const start = html.indexOf("<!--", cursor);
    if (start < 0) return result + html.slice(cursor);
    result += html.slice(cursor, start);
    const end = html.indexOf("-->", start + 4);
    if (end < 0) return result;
    cursor = end + 3;
  }
}

const SCRIPT = /<script\b[^>]{0,2000}/giu;
const HANDLER = /\s(on[a-z]{3,24})\s{0,4}=\s{0,4}["']/giu;
const SCRIPT_LINK = /=\s{0,4}["']?\s{0,4}(javascript:)/giu;
const LINK = /<link\b[^>]{0,2000}/giu;
const SOURCE =
  /\s(?:src|srcset|poster|data|background)\s{0,4}=\s{0,4}(?:"([^"]{1,2000})"|'([^']{1,2000})'|([^\s"'>]{1,2000}))/iu;
const SOURCES = new RegExp(SOURCE.source, "giu");
const HREF = /\shref\s{0,4}=\s{0,4}["']?([^\s"'>]{1,2000})/iu;
const SVG_REFERENCE = /<(?:image|use)\b[^>]{0,2000}/giu;
const CSS_URL = /\burl\(\s{0,4}["']?([^"')]{1,2000})/giu;
const CSS_IMPORT = /@import\s{1,4}(?:url\()?\s{0,4}["']?([^"');]{1,2000})/giu;

const isInline = (address: string): boolean => /^\s*(?:data:|#|about:)/iu.test(address);
const sourceOf = (match: RegExpMatchArray): string => match[1] ?? match[2] ?? match[3] ?? "";
const firstGroups = (html: string, pattern: RegExp): string[] => [...html.matchAll(pattern)].map((match) => match[1]!);

function scripts(html: string): string[] {
  const tags = [...html.matchAll(SCRIPT)].map(([tag]) => {
    const from = SOURCE.exec(tag);
    return from === null ? "<script>" : sourceOf(from);
  });
  const body = html.replace(SCRIPT, "");
  return [
    ...tags,
    ...[...firstGroups(body, HANDLER), ...firstGroups(body, SCRIPT_LINK)].map((name) => name.toLowerCase()),
  ];
}

function resources(html: string): string[] {
  const body = html.replace(SCRIPT, "");
  const links = [...body.matchAll(LINK)].map(([tag]) => HREF.exec(tag)?.[1] ?? "<link>");
  const references = [...body.matchAll(SVG_REFERENCE)].map(([tag]) => HREF.exec(tag)?.[1] ?? "#");
  const addresses = [...[...body.matchAll(SOURCES)].map(sourceOf), ...references, ...firstGroups(body, CSS_URL)];
  return [...links, ...firstGroups(body, CSS_IMPORT), ...addresses.filter((address) => !isInline(address))];
}

export function findBlocked(source: string): BlockedItem[] {
  const html = withoutComments(source);
  const unique = (items: readonly string[]): string[] => [
    ...new Set(items.map((item) => item.trim().slice(0, MAX_WHAT))),
  ];
  return [
    ...unique(scripts(html)).map((what) => ({ kind: "script" as const, what })),
    ...unique(resources(html)).map((what) => ({ kind: "resource" as const, what })),
  ];
}

/** A link that is clicked would replace the mock-up in its frame by an error page. */
const NO_LINKS = "<style>a,area{pointer-events:none!important}</style>";

/**
 * The mock-up as it goes into its frame. The page policy blocks what these tags load, but the browser may still open a
 * connection for them first (`preconnect`, an inner frame), so each becomes an inert tag of the same shape: a void one
 * for a void one, a container for a container.
 */
export function inertMockup(html: string): string {
  const inert = html
    .replace(/<(link|embed|frame)(?=[\s/>])/giu, "<meta data-$1")
    .replace(/<(iframe|object)(?=[\s/>])/giu, "<div data-$1")
    .replace(/<\/(?:iframe|object)(?=[\s/>])/giu, "</div");
  return inert + NO_LINKS;
}
