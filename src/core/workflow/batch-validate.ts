import { assertTextIntegrity } from "./text-integrity.js";

export interface BatchCriterionItem {
  id: string;
  text?: string;
  checks?: readonly string[];
  status?: "pending" | "met" | "waived";
  waiverReason?: string;
}

export interface BatchCheckItem {
  id: string;
  description?: string;
  command?: string;
  cwd?: string;
  scope?: "focused" | "full";
  required?: boolean;
  criteria?: readonly string[];
  inputs?: readonly string[];
}

export interface BatchDecisionItem {
  id: string;
  text: string;
  rationale: string;
}

export interface BatchRiskItem {
  id: string;
  text: string;
  severity?: "low" | "medium" | "high";
}

export interface BatchPathsItem {
  paths?: readonly string[];
  specs?: readonly string[];
}

export interface WorkflowBatchEnvelope {
  criteria?: readonly BatchCriterionItem[];
  checks?: readonly BatchCheckItem[];
  decisions?: readonly BatchDecisionItem[];
  risks?: readonly BatchRiskItem[];
  paths?: BatchPathsItem;
  reason?: string;
}

const SEVERITIES = new Set(["low", "medium", "high"]);
const ALLOWED_FIELDS = new Set(["criteria", "checks", "decisions", "risks", "paths", "reason"]);

/** The fields each kind of item takes; `satisfies` keeps the lists equal to the interfaces above. */
const ITEM_FIELDS = {
  criteria: { id: 1, text: 1, checks: 1, status: 1, waiverReason: 1 } satisfies Record<keyof BatchCriterionItem, 1>,
  checks: {
    id: 1,
    description: 1,
    command: 1,
    cwd: 1,
    scope: 1,
    required: 1,
    criteria: 1,
    inputs: 1,
  } satisfies Record<keyof BatchCheckItem, 1>,
  decisions: { id: 1, text: 1, rationale: 1 } satisfies Record<keyof BatchDecisionItem, 1>,
  risks: { id: 1, text: 1, severity: 1 } satisfies Record<keyof BatchRiskItem, 1>,
};
const PATH_FIELDS = { paths: 1, specs: 1 } satisfies Record<keyof BatchPathsItem, 1>;

/** A field this version does not know was dropped in silence: the item was saved without what the caller meant. */
function assertKnownFields(value: object, fields: object, place: string): void {
  const unknown = Object.keys(value).filter((key) => !Object.hasOwn(fields, key));
  if (unknown.length > 0)
    throw new Error(
      `Unknown field in batch ${place}: ${unknown.join(", ")}\nGợi ý: field hợp lệ: ${Object.keys(fields).join(", ")}.`,
    );
}

/** A single string would otherwise be spread into its letters and saved as a list of them. */
function assertStringLists(value: object, fields: readonly string[], place: string): void {
  for (const field of fields) {
    const list = (value as Record<string, unknown>)[field];
    if (list !== undefined && !(Array.isArray(list) && list.every((entry) => typeof entry === "string")))
      throw new Error(`Batch ${place}: ${field} must be an array of strings.`);
  }
}

const LIST_FIELDS = { criteria: ["checks"], checks: ["criteria", "inputs"], decisions: [], risks: [] };

function assertItemFields(envelope: WorkflowBatchEnvelope): void {
  for (const [kind, fields] of Object.entries(ITEM_FIELDS)) {
    for (const item of (envelope[kind as keyof typeof ITEM_FIELDS] ?? []) as unknown[]) {
      if (typeof item !== "object" || item === null) throw new Error(`Batch ${kind} items must be objects.`);
      const { id } = item as { id?: unknown };
      const place = `${kind} item${typeof id === "string" ? ` ${id}` : ""}`;
      assertKnownFields(item, fields, place);
      assertStringLists(item, LIST_FIELDS[kind as keyof typeof LIST_FIELDS], place);
    }
  }
  if (typeof envelope.paths === "object" && envelope.paths !== null) {
    assertKnownFields(envelope.paths, PATH_FIELDS, "paths");
    assertStringLists(envelope.paths, Object.keys(PATH_FIELDS), "paths");
  }
}

function hasString(item: unknown, field: string): boolean {
  return typeof item === "object" && item !== null && typeof (item as Record<string, unknown>)[field] === "string";
}

function assertArray(value: unknown, message: string): void {
  if (value !== undefined && !Array.isArray(value)) throw new Error(message);
}

function assertItems(value: unknown, fields: readonly string[], message: string): void {
  if (value === undefined) return;
  for (const item of value as unknown[]) {
    if (!fields.every((field) => hasString(item, field))) throw new Error(message);
  }
}

function assertSeverities(risks: unknown): void {
  if (risks === undefined) return;
  for (const risk of risks as { severity?: unknown }[]) {
    if (risk.severity !== undefined && !(typeof risk.severity === "string" && SEVERITIES.has(risk.severity))) {
      throw new Error("Batch risk severity must be low, medium or high.");
    }
  }
}

export function validateWorkflowBatchEnvelope(input: unknown): WorkflowBatchEnvelope {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new Error("Workflow batch mutation requires a valid JSON object envelope.");
  }
  const envelope = input as WorkflowBatchEnvelope & Record<string, unknown>;
  for (const key of Object.keys(envelope)) {
    if (!ALLOWED_FIELDS.has(key))
      throw new Error(
        `Unknown field in batch envelope: ${key}\nGợi ý: field hợp lệ của --batch: ${[...ALLOWED_FIELDS].join(", ")}.`,
      );
  }
  assertArray(envelope.criteria, "Batch criteria must be an array.");
  assertArray(envelope.checks, "Batch checks must be an array.");
  assertArray(envelope.decisions, "Batch decisions must be an array.");
  assertItems(
    envelope.decisions,
    ["id", "text", "rationale"],
    "Batch decision items require id, text, and rationale strings.",
  );
  assertArray(envelope.risks, "Batch risks must be an array.");
  assertItems(envelope.risks, ["id", "text"], "Batch risk items require id and text strings.");
  assertSeverities(envelope.risks);
  assertItemFields(envelope);
  assertTextIntegrity(envelope);
  return envelope;
}
