import { impactRepoMap, impactRepoMapTests, outlineRepoMap } from "src/core/repo-map/service.js";
import type { RepoMapTestReason } from "src/core/repo-map/tests.js";
import type { RepoMapSymbolOutlineV1 } from "src/core/repo-map/types.js";

export interface RepoMapContextOptions {
  readonly root: string;
  /** Repository-relative POSIX path of one file. */
  readonly target: string;
  /** Cap for every part (1-20). */
  readonly limit: number;
  /** Reverse-dependent depth for the impact part (1-3). */
  readonly depth: number;
}

/** The three views an agent asks for before reading a file, in one result. */
export interface RepoMapContextResult {
  readonly generator: "harnix";
  readonly schemaVersion: 1;
  readonly scope: "project";
  /** `not-found` when the outline cannot place the target; the other parts are then empty. */
  readonly status: "ready" | "not-found" | "skipped";
  readonly target: string;
  readonly limit: number;
  readonly depth: number;
  readonly hint?: string | undefined;
  /** Up to three mapped paths that end like a target that was not found. */
  readonly suggestions?: readonly string[] | undefined;
  readonly outline: {
    readonly language?: string | undefined;
    readonly symbols: readonly RepoMapSymbolOutlineV1[];
    readonly truncated: boolean;
    readonly nextOffset?: number | undefined;
  };
  readonly impact: {
    readonly status: string;
    readonly dependencies: readonly string[];
    readonly dependents: readonly { readonly path: string; readonly distance: number }[];
    readonly truncated: { readonly dependencies: boolean; readonly dependents: boolean };
  };
  readonly tests: {
    readonly status: string;
    readonly tests: readonly string[];
    readonly reasons?: Readonly<Record<string, RepoMapTestReason>> | undefined;
    readonly truncated: boolean;
  };
}

/** Outline, impact and tests of one file from the cache, so one call replaces three. */
export async function repoMapContext(options: RepoMapContextOptions): Promise<RepoMapContextResult> {
  const { root, target, limit, depth } = options;
  const [outline, impact, tests] = await Promise.all([
    outlineRepoMap({ root, target, limit }),
    impactRepoMap({ root, target, depth, limit }),
    impactRepoMapTests({ root, target, limit }),
  ]);
  const found = outline.status === "ready";
  return {
    generator: "harnix",
    schemaVersion: 1,
    scope: "project",
    status: outline.status,
    target,
    limit,
    depth,
    ...(outline.hint === undefined ? {} : { hint: outline.hint }),
    ...(found ? {} : { suggestions: outline.suggestions ?? impact.suggestions ?? tests.suggestions }),
    outline: {
      ...(outline.language === undefined ? {} : { language: outline.language }),
      symbols: found ? outline.symbols : [],
      truncated: found && outline.truncated,
      ...(found && outline.nextOffset !== undefined ? { nextOffset: outline.nextOffset } : {}),
    },
    impact: {
      status: impact.status,
      dependencies: found ? impact.dependencies : [],
      dependents: found ? impact.dependents : [],
      truncated: found ? impact.truncated : { dependencies: false, dependents: false },
    },
    tests: {
      status: tests.status,
      tests: found ? tests.tests : [],
      ...(found && tests.reasons !== undefined ? { reasons: tests.reasons } : {}),
      truncated: found && tests.truncated,
    },
  };
}

/** The same result with each entry folded into one short string, as the other `--format compact` modes do. */
export function compactContext(result: RepoMapContextResult): Record<string, unknown> {
  const { reasons, ...tests } = result.tests;
  return {
    ...result,
    format: "compact",
    outline: {
      ...result.outline,
      symbols: result.outline.symbols.map(
        (symbol) =>
          `${symbol.container === undefined ? "" : `${symbol.container}.`}${symbol.name} ${symbol.kind} ${symbol.startLine}-${symbol.endLine}`,
      ),
    },
    impact: { ...result.impact, dependents: result.impact.dependents.map((d) => `${d.path}@${d.distance}`) },
    tests: {
      ...tests,
      tests: result.tests.tests.map((path) => (reasons?.[path] === undefined ? path : `${path} ${reasons[path]}`)),
    },
  };
}
