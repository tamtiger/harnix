import debugSource from "./harnix-debug/SKILL.md";
import feedbackLoopReference from "./harnix-debug/references/feedback-loop.md";
import rivalHypothesesReference from "./harnix-debug/references/rival-hypotheses.md";
import rootCauseGateReference from "./harnix-debug/references/root-cause-gate.md";
import implementSource from "./harnix-implement/SKILL.md";
import brownfieldReference from "./harnix-implement/references/brownfield.md";
import commitHygieneReference from "./harnix-implement/references/commit-hygiene.md";
import dotnetMicroservicesReference from "./harnix-implement/references/dotnet-microservices.md";
import discoveriesReference from "./harnix-implement/references/discoveries.md";
import feedbackReference from "./harnix-implement/references/feedback.md";
import decisionDisciplineReference from "./harnix-plan/references/decision-discipline.md";
import delegationReference from "./harnix-plan/references/delegation.md";
import epicReference from "./harnix-plan/references/epic.md";
import epicGitReference from "./harnix-plan/references/epic-git.md";
import grillingReference from "./harnix-plan/references/grilling.md";
import migrationReference from "./harnix-plan/references/migration.md";
import multiRepoReference from "./harnix-plan/references/multi-repo.md";
import planCritiqueReference from "./harnix-plan/references/plan-critique.md";
import preReadyRiskReference from "./harnix-plan/references/pre-ready-risk.md";
import readyReviewReference from "./harnix-plan/references/ready-review.md";
import replanReference from "./harnix-plan/references/replan.md";
import workflowRoutingRef from "./harnix-verify/references/workflow-routing.md";
import taskStateRef from "./harnix-verify/references/task-state.md";
import gatesRef from "./harnix-verify/references/gates.md";
import agentTransportRef from "./harnix-verify/references/agent-transport.md";
import cookbookNotesRef from "./harnix-verify/references/cookbook-notes.md";
import cookbookCommandsRef from "./harnix-verify/references/cookbook-commands.md";
import planSource from "./harnix-plan/SKILL.md";
import researchSource from "./harnix-research/SKILL.md";
import broadSurveyReference from "./harnix-research/references/broad-survey.md";
import scoutingIsolationReference from "./harnix-research/references/scouting-isolation.md";
import sourceVerificationReference from "./harnix-research/references/source-verification.md";
import antiSlopReference from "./harnix-review/references/anti-slop.md";
import disclosureReference from "./harnix-review/references/disclosure.md";
import findingTriageReference from "./harnix-review/references/finding-triage.md";
import multiLensReference from "./harnix-review/references/multi-lens.md";
import blastRadiusReference from "./harnix-review/references/blast-radius.md";
import reviewSource from "./harnix-review/SKILL.md";
import evidenceReference from "./harnix-verify/references/evidence.md";
import finishCancelReference from "./harnix-verify/references/finish-cancel.md";
import performanceReference from "./harnix-verify/references/performance.md";
import rationalizationsReference from "./harnix-verify/references/rationalizations.md";
import soWhatReference from "./harnix-verify/references/so-what.md";
import technicalRecapReference from "./harnix-verify/references/technical-recap.md";
import toolsReference from "./harnix-verify/references/tools.md";
import verifySource from "./harnix-verify/SKILL.md";
import { parseSkill, techniqueSkills } from "./technique-skills.js";

import type { SkillTemplate } from "src/core/spec/project-skills.js";

export type { SkillTemplate };
export { parseSkill, techniqueSkills };

const canonicalSources: readonly [string, Record<string, string>][] = [
  [
    planSource,
    {
      replan: replanReference,
      migration: migrationReference,
      epic: epicReference,
      "epic-git": epicGitReference,
      "multi-repo": multiRepoReference,
      "ready-review": readyReviewReference,
      grilling: grillingReference,
      "decision-discipline": decisionDisciplineReference,
      "plan-critique": planCritiqueReference,
      "pre-ready-risk": preReadyRiskReference,
      delegation: delegationReference,
    },
  ],
  [
    implementSource,
    {
      feedback: feedbackReference,
      brownfield: brownfieldReference,
      "commit-hygiene": commitHygieneReference,
      "dotnet-microservices": dotnetMicroservicesReference,
      discoveries: discoveriesReference,
    },
  ],
  [
    verifySource,
    {
      evidence: evidenceReference,
      "finish-cancel": finishCancelReference,
      rationalizations: rationalizationsReference,
      "so-what": soWhatReference,
      "technical-recap": technicalRecapReference,
      tools: toolsReference,
      performance: performanceReference,
      "workflow-routing": workflowRoutingRef,
      "task-state": taskStateRef,
      gates: gatesRef,
      "agent-transport": agentTransportRef,
      "cookbook-notes": cookbookNotesRef,
      "cookbook-commands": cookbookCommandsRef,
    },
  ],
  [
    reviewSource,
    {
      "multi-lens": multiLensReference,
      "blast-radius": blastRadiusReference,
      "finding-triage": findingTriageReference,
      disclosure: disclosureReference,
      "anti-slop": antiSlopReference,
    },
  ],
  [
    researchSource,
    {
      "broad-survey": broadSurveyReference,
      "scouting-isolation": scoutingIsolationReference,
      "source-verification": sourceVerificationReference,
    },
  ],
  [
    debugSource,
    {
      "feedback-loop": feedbackLoopReference,
      "rival-hypotheses": rivalHypothesesReference,
      "root-cause-gate": rootCauseGateReference,
    },
  ],
];

/**
 * Names of skills that existed before the instruction slimming, with the skill
 * that replaced each one. `harnix skill <old>` resolves through this table.
 */
export const legacySkillAliases: Readonly<Record<string, { name: string; note?: string }>> = {
  "harnix-brainstorm": { name: "harnix-plan" },
  "harnix-check": { name: "harnix-verify" },
  "harnix-finish-work": { name: "harnix-verify" },
  "harnix-continue": {
    name: "harnix-plan",
    note: "harnix-continue was removed: run `harnix workflow --preflight` and load the skill named by nextStage.",
  },
};

export const workflowSkills: readonly SkillTemplate[] = validateWorkflowSkillSet(
  canonicalSources.map(([source, references]) => parseSkill(source, references)),
);

export const canonicalSkills: readonly SkillTemplate[] = [...workflowSkills, ...techniqueSkills];

export function renderSkill(skill: SkillTemplate): string {
  return skill.content;
}

function validateWorkflowSkillSet(skills: SkillTemplate[]): readonly SkillTemplate[] {
  const names = new Set<string>();
  for (const skill of skills) {
    if (names.has(skill.name)) {
      throw new Error(`Duplicate Harnix skill: ${skill.name}`);
    }
    names.add(skill.name);
  }
  if (skills.length !== 6) {
    throw new Error(`Expected six Harnix workflow skills, received ${skills.length}.`);
  }
  return skills;
}
