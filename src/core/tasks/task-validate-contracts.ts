import { compareCodeUnits } from "src/utils/order.js";
import {
  createTaskV2MigrationEvidence,
  createTaskV3MigrationEvidence,
  TASK_V2_MIGRATION_EVIDENCE_ID,
  TASK_V3_MIGRATION_EVIDENCE_ID,
} from "./task-migration.js";
import type {
  AcceptanceCriterion,
  EvidenceV2,
  EvidenceV3,
  ValidationCheck,
  ValidationCheckV2,
  ValidationCheckV3,
} from "./task-schema.js";
import { TaskValidationError, isInputDigest, isSortedUnique, validId } from "./task-validate-common.js";

type SchemaLabel = "v2" | "v3";

function isSafeVerificationInput(value: unknown): value is string {
  if (value === "@task-contract") return true;
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.startsWith("!") ||
    value.includes("\\") ||
    value.startsWith("/") ||
    /^[A-Za-z]:/u.test(value) ||
    value.includes("\0")
  )
    return false;
  const segments = value.split("/");
  return segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..");
}
/** A v3 input is a repository glob; the `@task-contract` token belongs to v2 only. */
function isSafeInputGlob(value: unknown): value is string {
  return value !== "@task-contract" && isSafeVerificationInput(value);
}
function isBehavioralCheck(check: ValidationCheckV2): boolean {
  return /(?:^|[^a-z])(repository|source|file|build|test|lint|typecheck|package|runtime|code|compile|smoke|acceptance)(?:$|[^a-z])/iu.test(
    `${check.id} ${check.description} ${check.command ?? ""}`,
  );
}

function assertCriterionIds(criteria: AcceptanceCriterion[], label: SchemaLabel): void {
  if (criteria.some((criterion) => !validId(criterion.id)))
    throw new TaskValidationError(`TaskRecord ${label} acceptance criterion ID is invalid.`);
}

function assertCheckCriteria(check: ValidationCheckV2, criterionIds: ReadonlySet<string>, label: SchemaLabel): void {
  if (
    !Array.isArray(check.criterionIds) ||
    !check.criterionIds.every(validId) ||
    !isSortedUnique(check.criterionIds) ||
    (check.required && check.criterionIds.length === 0)
  ) {
    let detail = "";
    if (!Array.isArray(check.criterionIds)) detail = ": criterionIds must be an array";
    else if (check.required && check.criterionIds.length === 0)
      detail = ": required check must cover at least one criterion";
    else if (!check.criterionIds.every(validId)) detail = ": contains invalid criterion ID format";
    else if (!isSortedUnique(check.criterionIds))
      detail = `: criterionIds must be sorted and unique without duplicates (received: [${check.criterionIds.join(", ")}])`;
    throw new TaskValidationError(
      `TaskRecord ${label} validation criterion coverage is invalid for check "${check.id}"${detail}.`,
    );
  }
  const missing = check.criterionIds.filter((id) => !criterionIds.has(id));
  if (missing.length > 0) {
    const valid = Array.from(criterionIds).sort().join(", ");
    throw new TaskValidationError(
      `TaskRecord ${label} validation criterion reference is invalid: unknown criterion ${missing.join(", ")} in check "${check.id}" (valid: ${valid || "none"}). Add the criterion and its new check together: harnix workflow --add-criterion ${missing[0]} --text "<text>" --with-check "id=${check.id};command=<cmd>;input=<glob>" (for a check that is already declared: --check ${check.id}).`,
    );
  }
}

function assertCriterionCoverage(
  criteria: AcceptanceCriterion[],
  validationPlan: ValidationCheckV2[],
  label: SchemaLabel,
): void {
  const covered = new Set(validationPlan.filter((check) => check.required).flatMap((check) => check.criterionIds));
  const missing = criteria.filter((criterion) => criterion.status !== "waived" && !covered.has(criterion.id));
  if (missing.length > 0) {
    const missingDesc = missing.map((c) => `"${c.id}" (${c.text || "no text"})`).join(", ");
    const suggestion = `Gợi ý: Thêm check bắt buộc phủ tiêu chí: --with-check "id=chk-${missing[0]?.id};command=<cmd>;criteria=${missing.map((c) => c.id).join("+")};input=<glob>" hoặc dùng: harnix workflow --set-check "id=...;criteria=..."`;
    throw new TaskValidationError(
      `TaskRecord ${label} criterion coverage is incomplete: criterion ${missingDesc} is not covered by any required validation check. ${suggestion}`,
    );
  }
}

/** Returns the index of the schema-migration evidence (or -1) after checking it is byte-exact. */
function locateMigrationEvidence(
  evidenceList: EvidenceV2[],
  migrationId: string,
  expected: (recordedAt: string) => EvidenceV2,
  label: SchemaLabel,
): number {
  const migrationIndex = evidenceList.findIndex((evidence) => evidence.id === migrationId);
  if (
    migrationIndex >= 0 &&
    JSON.stringify(evidenceList[migrationIndex]) !== JSON.stringify(expected(evidenceList[migrationIndex]!.recordedAt))
  ) {
    throw new TaskValidationError(`TaskRecord ${label} migration evidence is invalid.`);
  }
  return migrationIndex;
}

function assertV2CheckInputs(check: ValidationCheckV2): void {
  if (
    !Array.isArray(check.inputs) ||
    check.inputs.length === 0 ||
    !check.inputs.every(isSafeVerificationInput) ||
    !isSortedUnique(check.inputs) ||
    !check.inputs.includes("@task-contract")
  ) {
    throw new TaskValidationError("TaskRecord v2 validation inputs are invalid.");
  }
  if (isBehavioralCheck(check) && check.inputs.every((input) => input === "@task-contract")) {
    throw new TaskValidationError("Behavioral TaskRecord v2 validation requires a repository input.");
  }
}

function assertV2Evidence(
  evidenceList: EvidenceV2[],
  checks: Map<string, ValidationCheck>,
  migrationIndex: number,
): void {
  for (const [index, evidence] of evidenceList.entries()) {
    const check = evidence.checkId === undefined ? undefined : checks.get(evidence.checkId);
    const preservedLegacyPass = migrationIndex > index;
    if (
      evidence.result === "pass" &&
      check?.required === true &&
      !isInputDigest(evidence.inputDigest) &&
      !preservedLegacyPass
    ) {
      throw new TaskValidationError("Required passing TaskRecord v2 evidence requires a valid input digest.");
    }
    if (evidence.inputDigest !== undefined && !isInputDigest(evidence.inputDigest)) {
      throw new TaskValidationError("TaskRecord v2 evidence input digest is invalid.");
    }
  }
}

export function validateV2Contracts(value: Record<string, unknown>, checks: Map<string, ValidationCheck>): void {
  const criteria = value.acceptanceCriteria as AcceptanceCriterion[];
  assertCriterionIds(criteria, "v2");
  const criterionIds = new Set(criteria.map((criterion) => criterion.id));
  const validationPlan = value.validationPlan as ValidationCheckV2[];
  for (const check of validationPlan) {
    assertCheckCriteria(check, criterionIds, "v2");
    assertV2CheckInputs(check);
  }
  assertCriterionCoverage(criteria, validationPlan, "v2");
  const evidenceList = value.evidence as EvidenceV2[];
  const migrationIndex = locateMigrationEvidence(
    evidenceList,
    TASK_V2_MIGRATION_EVIDENCE_ID,
    (recordedAt) => createTaskV2MigrationEvidence(String(value.id), recordedAt),
    "v2",
  );
  assertV2Evidence(evidenceList, checks, migrationIndex);
}

function assertV3CheckInputs(check: ValidationCheckV3): void {
  if (!Array.isArray(check.inputs)) {
    throw new TaskValidationError(
      `TaskRecord v3 validation inputs are invalid for check "${check.id}": inputs must be an array.`,
    );
  }
  if (check.required && check.inputs.length === 0) {
    throw new TaskValidationError(
      `TaskRecord v3 validation inputs are invalid for check "${check.id}": required check must declare at least one input glob.`,
    );
  }
  const unsafe = check.inputs.find((input) => !isSafeInputGlob(input));
  if (unsafe !== undefined) {
    if (unsafe === "@task-contract") {
      throw new TaskValidationError(
        `TaskRecord v3 validation inputs for check "${check.id}" contains "@task-contract": token is retired and forbidden in v3 because each digest binds the check's own contract. Omit "@task-contract" and declare only repository glob patterns.`,
      );
    }
    throw new TaskValidationError(
      `TaskRecord v3 validation inputs are invalid for check "${check.id}": unsafe or invalid glob pattern ${JSON.stringify(unsafe)}.`,
    );
  }
  if (!isSortedUnique(check.inputs)) {
    const sorted = [...new Set(check.inputs)].sort(compareCodeUnits);
    throw new TaskValidationError(
      `TaskRecord v3 validation inputs are invalid for check "${check.id}": inputs must be sorted and unique without duplicates. Gợi ý thứ tự chuẩn: [${sorted.map((s) => JSON.stringify(s)).join(", ")}].`,
    );
  }
}

function assertV3Evidence(
  evidenceList: EvidenceV3[],
  checks: Map<string, ValidationCheck>,
  migrationIndex: number,
): void {
  for (const [index, evidence] of evidenceList.entries()) {
    if (evidence.inputDigest !== undefined && !isInputDigest(evidence.inputDigest))
      throw new TaskValidationError("TaskRecord v3 evidence input digest is invalid.");
    const check = evidence.checkId === undefined ? undefined : checks.get(evidence.checkId);
    if (check === undefined || migrationIndex > index) continue; // evidence carried over from a migrated schema keeps its original shape
    if (evidence.result === "pass" && check.required && !isInputDigest(evidence.inputDigest)) {
      throw new TaskValidationError("Required passing TaskRecord v3 evidence requires a valid input digest.");
    }
    if (check.command !== undefined && evidence.result === "pass" && evidence.exitCode !== 0)
      throw new TaskValidationError("Passing command evidence requires exit code 0.");
    if (check.command !== undefined && evidence.result === "fail" && evidence.exitCode === 0)
      throw new TaskValidationError("Failing command evidence requires a non-zero exit code.");
  }
}

export function validateV3Contracts(value: Record<string, unknown>, checks: Map<string, ValidationCheck>): void {
  const criteria = value.acceptanceCriteria as AcceptanceCriterion[];
  assertCriterionIds(criteria, "v3");
  const criterionIds = new Set(criteria.map((criterion) => criterion.id));
  const validationPlan = value.validationPlan as ValidationCheckV3[];
  for (const check of validationPlan) {
    assertCheckCriteria(check, criterionIds, "v3");
    assertV3CheckInputs(check);
  }
  assertCriterionCoverage(criteria, validationPlan, "v3");
  const evidenceList = value.evidence as EvidenceV3[];
  const migrationIndex = locateMigrationEvidence(
    evidenceList,
    TASK_V3_MIGRATION_EVIDENCE_ID,
    (recordedAt) => createTaskV3MigrationEvidence(String(value.id), recordedAt),
    "v3",
  );
  assertV3Evidence(evidenceList, checks, migrationIndex);
}
