const DEPENDENCY_FIELDS = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"] as const;
const NPM_REGISTRY = "https://registry.npmjs.org";

export interface SourceFinding {
  line: number;
  rule: string;
}

/** A dependency must come from the npm registry by version or range: no URL, git, file or credentials. */
export function lockfileFindings(lockfile: string): SourceFinding[] {
  const findings: SourceFinding[] = [];
  lockfile.split(/\r?\n/u).forEach((line, index) => {
    if (/^\s*deprecated:/u.test(line)) return;
    const at = index + 1;
    const add = (rule: string): void => void findings.push({ line: at, rule });
    if (/\btarball:/u.test(line)) add("lockfile-tarball");
    if (/\btype:\s*git\b|\brepo:|git\+|git:\/\/|github:/u.test(line)) add("lockfile-git-source");
    if (/\bhttp:\/\//u.test(line)) add("lockfile-http-url");
    if (/:\/\/[^/\s@]{1,256}(?::[^/\s@]{0,256})?@/u.test(line)) add("lockfile-credentials");
    if (/\bresolution:/u.test(line) && !/\bintegrity:\s*sha(?:256|384|512)-/u.test(line)) add("lockfile-no-integrity");
    if (/\bregistry:/u.test(line) && !line.includes(NPM_REGISTRY)) add("lockfile-foreign-registry");
  });
  return findings;
}

const REGISTRY_TARBALL = /^https:\/\/registry\.(?:npmjs\.org|yarnpkg\.com)\//u;
/** The source of one entry: npm (`"resolved"`, old `"version"`), classic yarn (`resolved`) and yarn 2+ (`resolution`). */
const RESOLVED = /^\s*(?:"(?:resolved|version)":\s*"|resolved\s+"|resolution:\s*"@?[^@"]{1,256}@)([^"]{1,2000})"/u;

function resolvedRule(source: string): string | undefined {
  if (/^(?:git(?:\+|:|@)|github:|gitlab:|bitbucket:)|\.git(?:#|$)/u.test(source)) return "lockfile-git-source";
  if (source.startsWith("http://")) return "lockfile-http-url";
  if (!source.startsWith("https://") || REGISTRY_TARBALL.test(source)) return undefined;
  return /^https:\/\/[^/\s]{1,256}@/u.test(source) ? "lockfile-credentials" : "lockfile-tarball";
}

/** `package-lock.json`, `npm-shrinkwrap.json` and `yarn.lock`: every package must come from the public registry. */
export function resolvedFindings(lockfile: string): SourceFinding[] {
  const findings: SourceFinding[] = [];
  lockfile.split(/\r?\n/u).forEach((line, index) => {
    const rule = resolvedRule(RESOLVED.exec(line)?.[1] ?? "");
    if (rule !== undefined) findings.push({ line: index + 1, rule });
  });
  return findings;
}

const READERS: Readonly<Record<string, (text: string) => SourceFinding[]>> = {
  "pnpm-lock.yaml": lockfileFindings,
  "package-lock.json": resolvedFindings,
  "npm-shrinkwrap.json": resolvedFindings,
  "yarn.lock": resolvedFindings,
  "package.json": manifestFindings,
};

/** What the reader for this file name finds; a file that is no lockfile or manifest has no sources. */
export function sourceFindings(name: string, text: string): SourceFinding[] {
  const base = name.split("/").pop() ?? "";
  return Object.hasOwn(READERS, base) ? READERS[base]!(text) : [];
}

/** `package.json` dependency specs that are not a plain registry range, by field and name. */
export function manifestFindings(manifestText: string): SourceFinding[] {
  let manifest: Record<string, unknown>;
  try {
    manifest = JSON.parse(manifestText) as Record<string, unknown>;
  } catch {
    return [];
  }
  const findings: SourceFinding[] = [];
  for (const field of DEPENDENCY_FIELDS) {
    const group = manifest[field];
    if (typeof group !== "object" || group === null) continue;
    for (const [name, spec] of Object.entries(group)) {
      if (typeof spec !== "string" || !/:\/\/|^(?:git|github|file|link|workspace):|@/u.test(spec)) continue;
      const line = manifestText.split(/\r?\n/u).findIndex((text) => text.includes(`"${name}"`)) + 1;
      findings.push({ line: Math.max(line, 1), rule: "manifest-non-registry-dependency" });
    }
  }
  return findings;
}
