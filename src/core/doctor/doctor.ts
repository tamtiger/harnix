import { readHooksSeen, type HookSeen } from "src/core/context/hook-seen.js";
import { sortFindings, finding, redact } from "src/core/doctor/findings.js";
import { scoreDoctor, type DoctorScore } from "src/core/doctor/score.js";
import { clearBrokenActivePointer } from "src/core/doctor/active-pointer-fix.js";
import { restoreFullArtifacts } from "src/core/doctor/restore-artifacts.js";
import { diagnoseGlobal, type DiagnoseGlobalDeps } from "src/core/doctor/global.js";
import type {
  DiagnoseGlobalIntegrationsOptions,
  GlobalDoctorPlatform,
  GlobalIntegrationDiagnosis,
} from "src/core/doctor/global-types.js";
import {
  diagnoseProjectSection,
  type DesiredProjectPaths,
  type DoctorProjectSection,
} from "src/core/doctor/project.js";
import { GlobalManagedTransactionError } from "src/core/global/managed-files.js";
import { getPlatform } from "src/core/platform/registry.js";
import { diagnoseRepoMap, refreshRepoMap } from "src/core/repo-map/service.js";
import { isMissingPathError } from "src/utils/errno.js";

export interface DoctorReport {
  schemaVersion: 2;
  generator: "harnix";
  ok: boolean;
  project: DoctorProjectSection;
  globalIntegrations: GlobalIntegrationDiagnosis[];
  summary: { errors: number; warnings: number; fixed: number };
  /** When each platform's context hook last ran in this project; absent with `--global` and outside a project. */
  hooks?: HookSeen[];
  /** Present only with `--score`; a deterministic score over weighted binary checks of the findings above. */
  score?: DoctorScore;
}

export interface DoctorRunOptions extends Omit<DiagnoseGlobalIntegrationsOptions, "platforms" | "roots"> {
  root: string;
  fix?: boolean | undefined;
  /** Adds a `score` to the report; the rest of the report is unchanged. */
  score?: boolean | undefined;
  /** Opt-in safe reconciliation of already-owned user-global integrations. */
  global?: boolean | undefined;
  userRoots?: DiagnoseGlobalIntegrationsOptions["roots"];
}

export type GlobalFix = (options: {
  commandLookup?: DiagnoseGlobalIntegrationsOptions["commandLookup"];
  environment?: DiagnoseGlobalIntegrationsOptions["environment"];
  homeResolver?: DiagnoseGlobalIntegrationsOptions["homeResolver"];
  hookPlatform?: DiagnoseGlobalIntegrationsOptions["hookPlatform"];
  restoreDeleted: true;
}) => Promise<{ platforms: readonly { created: readonly string[]; updated: readonly string[] }[] }>;

export interface DoctorDeps extends DiagnoseGlobalDeps {
  readonly desiredPaths: DesiredProjectPaths;
  /** Reconciles project-owned files; returns how many entries it created, updated or deleted. */
  readonly fixProject: (root: string) => Promise<number>;
  readonly fixGlobal: GlobalFix;
}

/**
 * One doctor for project state and user-global integration state. Project-only --fix never writes
 * user-global configuration; --fix --global reconciles only already-owned global integrations.
 */
export async function runDoctor(options: DoctorRunOptions, deps: DoctorDeps): Promise<DoctorReport> {
  const result = await diagnoseAndFix(options, deps);
  if (options.global === true || result.project.status === "not-initialized") return result;
  return { ...result, hooks: await readHooksSeen(options.root) };
}

async function diagnoseAndFix(options: DoctorRunOptions, deps: DoctorDeps): Promise<DoctorReport> {
  const diagnoseGlobals = () => diagnoseGlobal(globalOptions(options), deps);
  let project = await diagnoseProjectSection(options.root, deps.desiredPaths, deps.generatorVersion);
  let globalIntegrations = await diagnoseGlobals();
  if (!options.fix) return report(project, globalIntegrations, 0, options.score === true);

  let fixed = 0;
  const fixFailures: string[] = [];
  let globalRollbackPartial: string[] = [];
  if (!options.global) {
    // A broken pointer makes the whole project invalid, so it is repaired before the steps that need a ready project.
    if (project.findings.some((item) => item.fixable && POINTER_CODES.has(item.code))) {
      const outcome = await repairActivePointer(options.root);
      fixed += outcome.fixed;
      fixFailures.push(...outcome.failures);
      project = await diagnoseProjectSection(options.root, deps.desiredPaths, deps.generatorVersion);
    }
    if (project.status === "ready") {
      const outcome = await fixProjectState(options.root, deps);
      fixed += outcome.fixed;
      fixFailures.push(...outcome.failures);
    }
  }
  if (options.global) {
    try {
      const reconciliation = await deps.fixGlobal({
        ...(options.commandLookup === undefined ? {} : { commandLookup: options.commandLookup }),
        ...(options.environment === undefined ? {} : { environment: options.environment }),
        ...(options.homeResolver === undefined ? {} : { homeResolver: options.homeResolver }),
        ...(options.hookPlatform === undefined ? {} : { hookPlatform: options.hookPlatform }),
        restoreDeleted: true,
      });
      fixed += reconciliation.platforms.reduce(
        (total, platform) => total + platform.created.length + platform.updated.length,
        0,
      );
    } catch (error: unknown) {
      if (error instanceof GlobalManagedTransactionError) globalRollbackPartial = error.rollback.partial;
      // Global diagnostics below preserve corrupt or modified user content.
    }
  }
  project = await diagnoseProjectSection(options.root, deps.desiredPaths, deps.generatorVersion);
  if (fixFailures.length > 0) {
    const failed = fixFailures.map((message) => finding("fix-step-failed", "warning", undefined, message, false));
    project = { ...project, findings: [...project.findings, ...failed] };
  }
  globalIntegrations = await diagnoseGlobals();
  if (globalRollbackPartial.length > 0) {
    globalIntegrations = addPartialRollbackFindings(globalIntegrations, globalRollbackPartial);
  }
  return report(project, globalIntegrations, fixed, options.score === true);
}

/** `redact` hides the project root; any other absolute path in an error message is hidden too. */
function withoutMachinePaths(message: string): string {
  return message.replace(/(?:[A-Za-z]:[\\/]|\/)[^\s'"`]+/gu, (path) =>
    path.startsWith("[PROJECT]") ? path : "[PATH]",
  );
}

interface ProjectFixOutcome {
  fixed: number;
  /** One redacted line per step that threw, so `doctor --fix` never fails silently. */
  failures: string[];
}

const POINTER_CODES = new Set(["active-pointer-missing-task", "task-invalid-active"]);

type FixStep = (step: string, run: () => Promise<number>, ignoreMissing?: boolean) => Promise<void>;

function fixSteps(root: string): { outcome: ProjectFixOutcome; attempt: FixStep } {
  const outcome: ProjectFixOutcome = { fixed: 0, failures: [] };
  const attempt: FixStep = async (step, run, ignoreMissing = false) => {
    try {
      outcome.fixed += await run();
    } catch (error: unknown) {
      // No tasks directory is normal for a project without tasks; any other failure is reported next to the diagnosis.
      if (ignoreMissing && isMissingPathError(error)) return;
      outcome.failures.push(`${step} failed: ${withoutMachinePaths(redact(error, root))}`);
    }
  };
  return { outcome, attempt };
}

async function repairActivePointer(root: string): Promise<ProjectFixOutcome> {
  const { outcome, attempt } = fixSteps(root);
  await attempt("Clearing the broken active pointer", () => clearBrokenActivePointer(root));
  return outcome;
}

async function fixProjectState(root: string, deps: DoctorDeps): Promise<ProjectFixOutcome> {
  const { outcome, attempt } = fixSteps(root);
  await attempt("Restoring Full task artifacts", () => restoreFullArtifacts(root), true);
  await attempt("Reconciling managed project files", () => deps.fixProject(root));
  await attempt("Refreshing the repository map", async () => {
    if ((await diagnoseRepoMap(root)) === "ready") return 0;
    await refreshRepoMap({ root });
    return 1;
  });
  return outcome;
}

function globalOptions(options: DoctorRunOptions): DiagnoseGlobalIntegrationsOptions {
  return {
    ...(options.capabilityLookup === undefined ? {} : { capabilityLookup: options.capabilityLookup }),
    ...(options.codexTrustLookup === undefined ? {} : { codexTrustLookup: options.codexTrustLookup }),
    ...(options.commandLookup === undefined ? {} : { commandLookup: options.commandLookup }),
    ...(options.environment === undefined ? {} : { environment: options.environment }),
    ...(options.homeResolver === undefined ? {} : { homeResolver: options.homeResolver }),
    ...(options.hookPlatform === undefined ? {} : { hookPlatform: options.hookPlatform }),
    ...(options.userRoots === undefined ? {} : { roots: options.userRoots }),
  };
}

function addPartialRollbackFindings(
  integrations: readonly GlobalIntegrationDiagnosis[],
  partialPaths: readonly string[],
): GlobalIntegrationDiagnosis[] {
  return integrations.map((integration) => {
    const paths = partialPaths.filter((path) => belongsToPlatform(path, integration.platform));
    if (paths.length === 0) return integration;
    return {
      ...integration,
      findings: sortFindings([
        ...integration.findings,
        ...paths.map((path) =>
          finding(
            "global-partial-rollback",
            "warning",
            path,
            "A concurrent edit was preserved during rollback; inspect it before retrying the global operation.",
            false,
          ),
        ),
      ]),
      status: integration.status === "invalid" ? "invalid" : "drifted",
    };
  });
}

/** A display path belongs to a platform when it sits below one of that platform's registered roots. */
function belongsToPlatform(path: string, platform: GlobalDoctorPlatform): boolean {
  return getPlatform(platform).roots.some((root) =>
    [root.logicalPath, ...(root.envOverride === null ? [] : [`$${root.envOverride}`])].some((prefix) =>
      path.startsWith(`${prefix}/`),
    ),
  );
}

function report(
  project: DoctorProjectSection,
  globalIntegrations: GlobalIntegrationDiagnosis[],
  fixed: number,
  withScore: boolean,
): DoctorReport {
  const all = [...project.findings, ...globalIntegrations.flatMap((integration) => integration.findings)];
  const errors = all.filter((item) => item.severity === "error").length;
  const warnings = all.filter((item) => item.severity === "warning").length;
  return {
    generator: "harnix",
    schemaVersion: 2,
    ok: errors === 0 && warnings === 0,
    project: { ...project, findings: sortFindings(project.findings) },
    globalIntegrations,
    summary: { errors, warnings, fixed },
    ...(withScore
      ? {
          score: scoreDoctor({
            projectInspected: project.status === "ready",
            globalInspected: globalIntegrations.some((integration) => integration.status !== "not-installed"),
            projectFindings: project.findings,
            globalFindings: globalIntegrations.flatMap((integration) => integration.findings),
          }),
        }
      : {}),
  };
}
