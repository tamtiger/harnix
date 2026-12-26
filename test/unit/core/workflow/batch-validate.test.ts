import { describe, expect, it } from "vitest";

import { validateWorkflowBatchEnvelope } from "src/core/workflow/batch-validate.js";

describe("validateWorkflowBatchEnvelope", () => {
  it("accepts a complete envelope and returns it unchanged", () => {
    const envelope = {
      criteria: [{ id: "c1", text: "criterion" }],
      checks: [{ id: "k1" }],
      decisions: [{ id: "d1", text: "decision", rationale: "why" }],
      risks: [{ id: "r1", text: "risk" }],
      paths: { paths: ["src/a.ts"] },
      reason: "a reason that is long enough",
    };

    expect(validateWorkflowBatchEnvelope(envelope)).toBe(envelope);
  });

  it.each([null, undefined, "text", 3, ["list"]])("rejects the non-object envelope %j", (input) => {
    expect(() => validateWorkflowBatchEnvelope(input)).toThrow("valid JSON object envelope");
  });

  it("rejects unknown top-level fields, including the old top-level specs", () => {
    expect(() => validateWorkflowBatchEnvelope({ specs: [] })).toThrow(
      /Unknown field in batch envelope: specs[^]*Gợi ý: field hợp lệ[^]*criteria, checks, decisions, risks, paths, reason/u,
    );
  });

  it.each([
    [
      { checks: [{ id: "k1", criterionIds: ["c1"] }] },
      "Unknown field in batch checks item k1: criterionIds",
      "criteria",
    ],
    [{ criteria: [{ id: "c1", title: "t" }] }, "Unknown field in batch criteria item c1: title", "text"],
    [{ decisions: [{ id: "d1", text: "t", rationale: "r", why: "x" }] }, "decisions item d1: why", "rationale"],
    [{ risks: [{ id: "r1", text: "t", mitigation: "m" }] }, "risks item r1: mitigation", "severity"],
    [{ paths: { relevantPaths: ["src"] } }, "Unknown field in batch paths: relevantPaths", "specs"],
  ])("names a field of an item it would otherwise drop, and the fields it takes: %j", (envelope, message, valid) => {
    expect(() => validateWorkflowBatchEnvelope(envelope)).toThrow(message);
    expect(() => validateWorkflowBatchEnvelope(envelope)).toThrow(new RegExp(`Gợi ý:[^]*${valid}`, "u"));
  });

  it("takes cwd on a check, and refuses an item that is not an object", () => {
    expect(() => validateWorkflowBatchEnvelope({ checks: [{ id: "k1", cwd: "packages/a" }] })).not.toThrow();
    expect(() => validateWorkflowBatchEnvelope({ checks: ["k1"] })).toThrow("Batch checks items must be objects");
  });

  it.each([
    ["criteria", "Batch criteria must be an array."],
    ["checks", "Batch checks must be an array."],
    ["decisions", "Batch decisions must be an array."],
    ["risks", "Batch risks must be an array."],
  ])("rejects a non-array %s", (field, message) => {
    expect(() => validateWorkflowBatchEnvelope({ [field]: "nope" })).toThrow(message);
  });

  it.each([
    [{ checks: [{ id: "k1", inputs: "test" }] }, "Batch checks item k1: inputs must be an array of strings."],
    [{ checks: [{ id: "k1", criteria: "ac-1" }] }, "Batch checks item k1: criteria must be an array of strings."],
    [{ criteria: [{ id: "c1", checks: [1] }] }, "Batch criteria item c1: checks must be an array of strings."],
    [{ paths: { paths: "docs" } }, "Batch paths: paths must be an array of strings."],
    [{ paths: { specs: "docs" } }, "Batch paths: specs must be an array of strings."],
  ])("rejects a single string where a list is meant instead of saving its letters: %j", (envelope, message) => {
    expect(() => validateWorkflowBatchEnvelope(envelope)).toThrow(message);
  });

  it("requires id, text and rationale strings on every decision", () => {
    expect(() => validateWorkflowBatchEnvelope({ decisions: [{ id: "d1", text: "t" }] })).toThrow(
      "Batch decision items require id, text, and rationale strings.",
    );
    expect(() => validateWorkflowBatchEnvelope({ decisions: [null] })).toThrow("Batch decision items require");
  });

  it("accepts only low, medium or high as a risk severity", () => {
    expect(() => validateWorkflowBatchEnvelope({ risks: [{ id: "r1", text: "t", severity: "high" }] })).not.toThrow();
    expect(() => validateWorkflowBatchEnvelope({ risks: [{ id: "r1", text: "t", severity: "severe" }] })).toThrow(
      "Batch risk severity must be low, medium or high.",
    );
  });

  it("requires id and text strings on every risk", () => {
    expect(() => validateWorkflowBatchEnvelope({ risks: [{ id: "r1" }] })).toThrow(
      "Batch risk items require id and text strings.",
    );
    expect(() => validateWorkflowBatchEnvelope({ risks: [{ id: 1, text: "t" }] })).toThrow("Batch risk items require");
  });

  it("rejects text containing the Unicode replacement character", () => {
    expect(() => validateWorkflowBatchEnvelope({ decisions: [{ id: "d1", text: "bad �", rationale: "r" }] })).toThrow();
  });
});
