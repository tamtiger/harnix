import { realpath, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { isAbsolute, join, parse, resolve, win32 } from "node:path";
import { getPlatform, PLATFORM_IDS, type PlatformId, type PlatformRoot } from "src/core/platform/registry.js";
import { isMissingPathError } from "src/utils/errno.js";
import { isContainedPath } from "src/utils/paths.js";
import {
  findRealExistingAncestor,
  realPathIfExists,
  rememberRealPaths,
  type RealPathLookup,
} from "src/utils/real-path.js";
import { PATH_LINK_MESSAGE, ROOT_LINK_MESSAGE } from "./user-path-hints.js";

export class UnsafeUserPathError extends Error {
  override name = "UnsafeUserPathError";
}

export type HomeResolver = () => Promise<string>;

export interface UserPathRoot {
  /** Absolute filesystem path for internal file operations only. */
  readonly path: string;
  /** Safe path for human/JSON output; it never includes the actual home path. */
  readonly logicalPath: string;
  /** Renders a safe descendant without exposing the physical home path. */
  display(relativePath?: string): string;
  /** @internal Real containment boundary captured while resolving the root. */
  readonly containmentAnchor: string;
  /**
   * @internal Set only for a root the user relocated with an environment variable (CLAUDE_CONFIG_DIR, CODEX_HOME,
   * XDG_CONFIG_HOME). A child link of such a root (a profile that shares `skills/` with `~/.claude`) is accepted
   * when its real target stays inside this verified real home; a link leaving it is still rejected.
   */
  readonly linkBoundary?: string | undefined;
}

export interface UserPlatformRoots {
  readonly claude: UserPathRoot;
  readonly kiro: UserPathRoot;
  readonly antigravityDesktop: UserPathRoot;
  readonly antigravityCli: UserPathRoot;
  readonly codex: {
    readonly config: UserPathRoot;
    readonly skills: UserPathRoot;
  };
  readonly opencode: UserPathRoot;
  readonly cursor: UserPathRoot;
}

/** Public integration identities used to resolve only authorized platform roots. */
export type UserGlobalPlatform = PlatformId;

/**
 * A deliberately partial root set. Global lifecycle commands receive only the
 * roots they were explicitly authorized to inspect or mutate; Doctor's
 * all-platform discovery continues to use the complete UserPlatformRoots.
 */
export interface SelectedUserPlatformRoots {
  readonly claude?: UserPathRoot | undefined;
  readonly kiro?: UserPathRoot | undefined;
  readonly antigravityDesktop?: UserPathRoot | undefined;
  readonly antigravityCli?: UserPathRoot | undefined;
  readonly codex?:
    | {
        readonly config: UserPathRoot;
        readonly skills: UserPathRoot;
      }
    | undefined;
  readonly opencode?: UserPathRoot | undefined;
  readonly cursor?: UserPathRoot | undefined;
}

export interface ResolveUserPlatformRootsOptions {
  homeResolver?: HomeResolver | undefined;
  environment?: Readonly<Record<string, string | undefined>> | undefined;
}

// eslint-disable-next-line @typescript-eslint/require-await -- satisfies the async HomeResolver signature
const defaultHomeResolver: HomeResolver = async () => homedir();

/**
 * Resolves the user-global roots for the supported platforms. The returned
 * physical paths are for internal writes; callers should use logicalPath/display
 * in every user-facing result.
 */
export async function resolveUserPlatformRoots(
  options: ResolveUserPlatformRootsOptions = {},
): Promise<UserPlatformRoots> {
  const roots = await resolveSelectedUserPlatformRoots(PLATFORM_IDS, options);
  if (
    roots.kiro === undefined ||
    roots.antigravityDesktop === undefined ||
    roots.antigravityCli === undefined ||
    roots.codex === undefined ||
    roots.claude === undefined ||
    roots.opencode === undefined ||
    roots.cursor === undefined
  ) {
    throw new UnsafeUserPathError("All supported user platform roots could not be resolved.");
  }
  return {
    antigravityCli: roots.antigravityCli,
    antigravityDesktop: roots.antigravityDesktop,
    claude: roots.claude,
    codex: roots.codex,
    cursor: roots.cursor,
    kiro: roots.kiro,
    opencode: roots.opencode,
  };
}

/**
 * Resolves only the requested user-global integration roots. In particular,
 * a malformed CODEX_HOME must not block an explicit Kiro or Antigravity
 * lifecycle operation that never reads the Codex roots.
 */
export async function resolveSelectedUserPlatformRoots(
  platforms: readonly UserGlobalPlatform[],
  options: ResolveUserPlatformRootsOptions = {},
): Promise<SelectedUserPlatformRoots> {
  const selected = new Set(platforms);
  const home = await createVerifiedUserRoot(await (options.homeResolver ?? defaultHomeResolver)(), "~");
  const environment = options.environment ?? process.env;
  const resolved = new Map<string, UserPathRoot>();
  for (const platform of PLATFORM_IDS) {
    if (!selected.has(platform)) continue;
    for (const root of getPlatform(platform).roots) {
      resolved.set(`${platform}:${root.key}`, await overridableRoot(home, platform, root.key, environment));
    }
  }
  return shapeRoots(resolved);
}

/** Places each resolved `<platform>:<root key>` into the named fields the lifecycle code reads. */
function shapeRoots(resolved: ReadonlyMap<string, UserPathRoot>): SelectedUserPlatformRoots {
  const kiro = resolved.get("kiro:config");
  const antigravityDesktop = resolved.get("antigravity:desktop");
  const antigravityCli = resolved.get("antigravity:cli");
  const codexConfig = resolved.get("codex:config");
  const codexSkills = resolved.get("codex:skills");
  const claude = resolved.get("claude:config");
  const opencode = resolved.get("opencode:config");
  const cursor = resolved.get("cursor:config");
  return {
    ...(kiro === undefined ? {} : { kiro }),
    ...(antigravityDesktop === undefined ? {} : { antigravityDesktop }),
    ...(antigravityCli === undefined ? {} : { antigravityCli }),
    ...(codexConfig === undefined || codexSkills === undefined
      ? {}
      : { codex: { config: codexConfig, skills: codexSkills } }),
    ...(claude === undefined ? {} : { claude }),
    ...(opencode === undefined ? {} : { opencode }),
    ...(cursor === undefined ? {} : { cursor }),
  };
}

const ROOT_ACCESSORS: Readonly<Record<string, (roots: SelectedUserPlatformRoots) => UserPathRoot | undefined>> = {
  "kiro:config": (roots) => roots.kiro,
  "antigravity:desktop": (roots) => roots.antigravityDesktop,
  "antigravity:cli": (roots) => roots.antigravityCli,
  "codex:config": (roots) => roots.codex?.config,
  "codex:skills": (roots) => roots.codex?.skills,
  "claude:config": (roots) => roots.claude,
  "opencode:config": (roots) => roots.opencode,
  "cursor:config": (roots) => roots.cursor,
};

/** The resolved root a registry `<platform>:<root key>` names, or undefined when it was not selected. */
export function selectedUserRoot(
  roots: SelectedUserPlatformRoots,
  platform: PlatformId,
  rootKey: string,
): UserPathRoot | undefined {
  return ROOT_ACCESSORS[`${platform}:${rootKey}`]?.(roots);
}

function registryRoot(platform: PlatformId, key: string): PlatformRoot {
  const root = getPlatform(platform).roots.find((candidate) => candidate.key === key);
  if (root === undefined) throw new UnsafeUserPathError("A user root is not declared in the platform registry.");
  return root;
}

function derivedRoot(home: UserPathRoot, platform: PlatformId, key: string): Promise<UserPathRoot> {
  const root = registryRoot(platform, key);
  return createDerivedUserRoot(home, root.relativePath, root.logicalPath);
}

/** A registry root that its `envOverride` variable may relocate to a verified absolute directory. */
async function overridableRoot(
  home: UserPathRoot,
  platform: PlatformId,
  key: string,
  environment: Readonly<Record<string, string | undefined>>,
): Promise<UserPathRoot> {
  const root = registryRoot(platform, key);
  const override = root.envOverride === null ? undefined : environment[root.envOverride];
  if (root.envOverride === null || override === undefined) return derivedRoot(home, platform, key);
  if (root.envOverrideSubpath !== undefined) {
    // An XDG base directory: empty or relative values are invalid by the spec and are ignored, never an error.
    if (override.trim().length === 0 || !isAbsolutePath(override) || override.includes("\0")) {
      return derivedRoot(home, platform, key);
    }
    return createVerifiedUserRoot(
      join(override, root.envOverrideSubpath),
      `$${root.envOverride}/${root.envOverrideSubpath}`,
      home.containmentAnchor,
    );
  }
  return createVerifiedUserRoot(
    assertNamedHome(override, root.envOverride),
    `$${root.envOverride}`,
    home.containmentAnchor,
  );
}

/** Creates a root that can later be used only with resolveSafeUserPath. */
export async function createVerifiedUserRoot(
  path: string,
  logicalPath: string,
  linkBoundary?: string,
): Promise<UserPathRoot> {
  if (path.includes("\0") || !isAbsolute(path) || isFilesystemRoot(path)) {
    throw new UnsafeUserPathError("A user root must be an absolute non-root directory.");
  }
  if (!isSafeLogicalPath(logicalPath)) {
    throw new UnsafeUserPathError("A user root must have a safe logical display path.");
  }

  const root = resolve(path);
  await assertDirectoryIfItExists(root);
  return createUserPathRoot(root, logicalPath, await findRealExistingAncestor(root), linkBoundary);
}

async function createDerivedUserRoot(
  parent: UserPathRoot,
  relativePath: string,
  logicalPath: string,
): Promise<UserPathRoot> {
  const path = await resolveSafeUserPath(parent, relativePath);
  return createUserPathRoot(path, logicalPath, await realpath(parent.path));
}

function createUserPathRoot(
  path: string,
  logicalPath: string,
  containmentAnchor: string,
  linkBoundary?: string,
): UserPathRoot {
  return {
    containmentAnchor,
    linkBoundary,
    display: (relativePath = ".") => displayUserPath(logicalPath, relativePath),
    logicalPath,
    path,
  };
}

/**
 * Resolves many paths of one root, in order, looking up each directory once: a skill tree of 70 files otherwise climbs
 * the same missing directories 70 times. The lookups are shared only inside this call, so a later call (after a write,
 * or when something changed on disk) checks the file system again.
 */
export async function resolveSafeUserPaths(
  root: UserPathRoot,
  userRelativePaths: readonly string[],
  lookup: RealPathLookup = realpath,
): Promise<string[]> {
  const once = rememberRealPaths(lookup);
  return Promise.all(userRelativePaths.map((path) => resolveSafeUserPath(root, path, once)));
}

/** Resolves a POSIX relative path under a previously verified user-global root. */
export async function resolveSafeUserPath(
  root: UserPathRoot,
  userRelativePath: string,
  lookup: RealPathLookup = realpath,
): Promise<string> {
  const normalizedPath = normalizeUserRelativePath(userRelativePath);
  const candidate = resolve(root.path, ...normalizedPath.split("/"));
  if (!isContainedPath(root.path, candidate)) {
    throw new UnsafeUserPathError("The requested path escapes the user root.");
  }

  const realRoot = await realPathIfExists(root.path, lookup);
  if (realRoot !== undefined && !isContainedPath(root.containmentAnchor, realRoot)) {
    throw new UnsafeUserPathError(ROOT_LINK_MESSAGE);
  }
  const realExistingAncestor = await findRealExistingAncestor(candidate, lookup);
  const containmentBoundary = realRoot ?? root.containmentAnchor;
  const linkedInsideHome = root.linkBoundary !== undefined && isContainedPath(root.linkBoundary, realExistingAncestor);
  if (!isContainedPath(containmentBoundary, realExistingAncestor) && !linkedInsideHome) {
    throw new UnsafeUserPathError(PATH_LINK_MESSAGE);
  }

  return candidate;
}

export function displayUserPath(logicalRoot: string, relativePath = "."): string {
  if (!isSafeLogicalPath(logicalRoot)) {
    throw new UnsafeUserPathError("A user root must have a safe logical display path.");
  }
  if (relativePath === "." || relativePath.length === 0) return logicalRoot;
  return `${logicalRoot}/${normalizeUserRelativePath(relativePath)}`;
}

export function normalizeUserRelativePath(value: string): string {
  if (value.length === 0 || value.includes("\0") || isAbsolutePath(value)) {
    throw new UnsafeUserPathError("A user path must be non-empty and relative.");
  }

  const normalized = value.replaceAll("\\", "/").replace(/\/+/gu, "/");
  const segments = normalized.split("/");
  if (
    segments.some(
      (segment) => segment.length === 0 || segment === "." || segment === ".." || hasControlCharacter(segment),
    )
  ) {
    throw new UnsafeUserPathError("User paths must not traverse outside their verified root.");
  }
  return segments.join("/");
}

function hasControlCharacter(value: string): boolean {
  for (const character of value) {
    const codePoint = character.charCodeAt(0);
    if (codePoint <= 0x1f || codePoint === 0x7f) return true;
  }
  return false;
}

function assertNamedHome(value: string, variable: string): string {
  if (value.trim().length === 0 || value.includes("\0")) {
    throw new UnsafeUserPathError(`${variable} must be a non-empty absolute directory when set.`);
  }
  return value;
}

function isSafeLogicalPath(value: string): boolean {
  const roots = ["$CODEX_HOME", "$CLAUDE_CONFIG_DIR", "$XDG_CONFIG_HOME"];
  return (
    value === "~" || value.startsWith("~/") || roots.some((root) => value === root || value.startsWith(`${root}/`))
  );
}

function isAbsolutePath(value: string): boolean {
  return isAbsolute(value) || win32.isAbsolute(value);
}

function isFilesystemRoot(value: string): boolean {
  const native = resolve(value);
  if (native === parse(native).root) return true;
  if (!win32.isAbsolute(value)) return false;
  const normalized = win32.normalize(value);
  return normalized === win32.parse(normalized).root;
}

/**
 * A future platform root may legitimately not exist yet, but an existing
 * regular file cannot safely become a writable user-global root. Reject it
 * before lifecycle code reaches mkdir/write operations that would otherwise
 * fail late with an implementation-specific path error.
 */
async function assertDirectoryIfItExists(path: string): Promise<void> {
  try {
    if (!(await stat(path)).isDirectory()) {
      throw new UnsafeUserPathError("A user root must be a directory when it already exists.");
    }
  } catch (error: unknown) {
    if (isMissingPathError(error)) return;
    throw error;
  }
}
