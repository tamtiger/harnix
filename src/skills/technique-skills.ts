import { parse } from "yaml";

import bugfixPreserveSource from "./harnix-bugfix-preserve/SKILL.md";
import exerciseSource from "./harnix-exercise/SKILL.md";
import flakyTestSource from "./harnix-flaky-test/SKILL.md";
import migrationSafetySource from "./harnix-migration-safety/SKILL.md";
import securityLensSource from "./harnix-security-lens/SKILL.md";
import sequentialThinkingSource from "./harnix-sequential-thinking/SKILL.md";
import verificationGapSource from "./harnix-verification-gap/SKILL.md";
import archReviewSource from "./harnix-arch-review/SKILL.md";
import domainBriefsReference from "./harnix-arch-review/references/domain-briefs.md";
import domainBriefsOperationsReference from "./harnix-arch-review/references/domain-briefs-operations.md";
import wbsConsolidationReference from "./harnix-arch-review/references/wbs-consolidation.md";
import invariantDebuggingReference from "./harnix-bugfix-preserve/references/invariant-debugging.md";
import exerciseApiReference from "./harnix-exercise/references/api.md";
import exerciseCliReference from "./harnix-exercise/references/cli.md";
import exerciseDetectionReference from "./harnix-exercise/references/detection.md";
import exerciseEvidenceReference from "./harnix-exercise/references/evidence.md";
import exerciseRunbookReference from "./harnix-exercise/references/runbook.md";
import exerciseSafetyReference from "./harnix-exercise/references/safety.md";
import exerciseWebReference from "./harnix-exercise/references/web.md";
import concurrencyIsolationReference from "./harnix-flaky-test/references/concurrency-isolation.md";
import zeroDowntimeEvolutionReference from "./harnix-migration-safety/references/zero-downtime-evolution.md";
import injectionTraversalReference from "./harnix-security-lens/references/injection-traversal-guardrails.md";
import multiStepTreeSearchReference from "./harnix-sequential-thinking/references/multi-step-tree-search.md";
import verificationBlindspotsReference from "./harnix-verification-gap/references/verification-blindspots.md";
import scenarioDimensionsReference from "./harnix-verification-gap/references/scenario-dimensions.md";
import testAuditReference from "./harnix-verification-gap/references/test-audit.md";

import type { SkillTemplate } from "src/core/spec/project-skills.js";

const REFERENCE_TOPIC = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export function parseSkill(rawSource: string, references: Record<string, string>): SkillTemplate {
  const content = rawSource.replaceAll("\r\n", "\n").trimEnd() + "\n";
  const match = /^---\n([\s\S]*?)\n---\n\n([\s\S]+)\n$/u.exec(content);
  if (match === null) {
    throw new Error("Harnix skill source must contain YAML frontmatter followed by a non-empty body.");
  }

  const frontmatter: unknown = parse(match[1]!);
  if (!isRecord(frontmatter) || Object.keys(frontmatter).sort().join(",") !== "description,metadata,name") {
    throw new Error("Harnix skill frontmatter must contain name, description, and metadata.version.");
  }
  if (typeof frontmatter.name !== "string" || !/^harnix-[a-z0-9-]+$/u.test(frontmatter.name)) {
    throw new Error("Harnix skill name is invalid.");
  }
  if (typeof frontmatter.description !== "string" || !frontmatter.description.startsWith("Use when ")) {
    throw new Error("Harnix skill description must start with 'Use when '.");
  }
  if (
    !isRecord(frontmatter.metadata) ||
    Object.keys(frontmatter.metadata).join(",") !== "version" ||
    typeof frontmatter.metadata.version !== "string" ||
    !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u.test(frontmatter.metadata.version)
  ) {
    throw new Error("Harnix skill metadata.version must be a semantic version string.");
  }

  return {
    body: match[2]!,
    content,
    description: frontmatter.description,
    name: frontmatter.name,
    references: normalizeReferences(references),
    version: frontmatter.metadata.version,
  };
}

function normalizeReferences(references: Record<string, string>): Readonly<Record<string, string>> {
  const normalized: Record<string, string> = {};
  for (const [topic, text] of Object.entries(references)) {
    if (!REFERENCE_TOPIC.test(topic)) throw new Error(`Harnix skill reference topic is invalid: ${topic}`);
    const content = text.replaceAll("\r\n", "\n").trimEnd() + "\n";
    if (content.trim() === "") throw new Error(`Harnix skill reference ${topic} is empty.`);
    normalized[topic] = content;
  }
  return normalized;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const canonicalTechniqueSources: readonly [string, Record<string, string>][] = [
  [
    verificationGapSource,
    {
      "verification-blindspots": verificationBlindspotsReference,
      "scenario-dimensions": scenarioDimensionsReference,
      "test-audit": testAuditReference,
    },
  ],
  [
    bugfixPreserveSource,
    {
      "invariant-debugging": invariantDebuggingReference,
    },
  ],
  [
    exerciseSource,
    {
      api: exerciseApiReference,
      cli: exerciseCliReference,
      detection: exerciseDetectionReference,
      evidence: exerciseEvidenceReference,
      runbook: exerciseRunbookReference,
      safety: exerciseSafetyReference,
      web: exerciseWebReference,
    },
  ],
  [
    flakyTestSource,
    {
      "concurrency-isolation": concurrencyIsolationReference,
    },
  ],
  [
    migrationSafetySource,
    {
      "zero-downtime-evolution": zeroDowntimeEvolutionReference,
    },
  ],
  [
    securityLensSource,
    {
      "injection-traversal-guardrails": injectionTraversalReference,
    },
  ],
  [
    sequentialThinkingSource,
    {
      "multi-step-tree-search": multiStepTreeSearchReference,
    },
  ],
  [
    archReviewSource,
    {
      "domain-briefs": domainBriefsReference,
      "domain-briefs-operations": domainBriefsOperationsReference,
      "wbs-consolidation": wbsConsolidationReference,
    },
  ],
];

function validateTechniqueSkillSet(
  skills: SkillTemplate[],
  existingWorkflowNames: readonly string[],
): readonly SkillTemplate[] {
  const names = new Set<string>(existingWorkflowNames);
  for (const skill of skills) {
    if (names.has(skill.name)) {
      throw new Error(`Duplicate or colliding Harnix technique skill: ${skill.name}`);
    }
    names.add(skill.name);
  }
  if (skills.length < 5 || skills.length > 10) {
    throw new Error(`Expected between 5 and 10 Harnix technique skills, received ${skills.length}.`);
  }
  return skills;
}

const workflowStageOwnerNames = [
  "harnix-plan",
  "harnix-implement",
  "harnix-verify",
  "harnix-review",
  "harnix-research",
  "harnix-debug",
];

export const techniqueSkills: readonly SkillTemplate[] = Object.freeze(
  validateTechniqueSkillSet(
    canonicalTechniqueSources.map(([source, references]) => parseSkill(source, references)),
    workflowStageOwnerNames,
  ),
);
