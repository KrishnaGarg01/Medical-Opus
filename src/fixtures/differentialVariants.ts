
import type {
  AssessmentSnapshot,
  ConditionAssessment,
  Evidence,
} from "@/contracts/assessment";

import { inProgress } from "./inProgress";
import { dangerSign } from "./dangerSign";
import {
  screeningOutsidePopulation,
} from "./screeningVariants";

const conditionA = inProgress.conditions.find(
  (condition) => condition.conditionId === "sample.a",
)!;

const conditionB = inProgress.conditions.find(
  (condition) => condition.conditionId === "sample.b",
)!;

// 1. Needs information

export const differentialNeedsInformation = {
  ...inProgress,
  revision: 20,

  conditions: [
    {
      ...conditionA,
      status: "needs_information",
      statusReason:
        "SAMPLE: additional information is required before further assessment.",
    },
    conditionB,
  ],
} satisfies AssessmentSnapshot;

// 2. Mixed supporting and contradicting evidence

const mixedCondition: ConditionAssessment = {
  ...conditionA,
  status: "needs_information",
  statusReason:
    "SAMPLE: supporting and contradicting findings are both present.",

  supporting: [
    ...conditionA.supporting,
    {
      findingId: "sample.finding-4",
      label: "Sample finding 4",
      state: "absent",
      explanation:
        "SAMPLE: an absent finding can support a condition when specified by a rule.",
      ruleId: "sample-rule-mixed-1",
      ruleVersion: "1",
      sourceIds: ["sample-src-a"],
    },
  ],

  contradicting: [
    {
      findingId: "sample.finding-5",
      label: "Sample measured finding 5",
      state: "measured",
      explanation:
        "SAMPLE: a measured finding contributes contradicting evidence.",
      ruleId: "sample-rule-mixed-2",
      ruleVersion: "1",
      sourceIds: ["sample-src-a"],
    },
  ],
};

export const differentialMixedEvidence = {
  ...inProgress,
  revision: 21,
  conditions: [mixedCondition, conditionB],
} satisfies AssessmentSnapshot;

// 3. Evidence marker overflow

const overflowEvidence: Evidence[] = Array.from(
  { length: 7 },
  (_, index) => ({
    findingId: `sample.overflow-${index + 1}`,
    label: `Sample overflow finding ${index + 1}`,
    state: "present",
    explanation:
      "SAMPLE: evidence entry for testing marker overflow.",
    ruleId: `sample-rule-overflow-${index + 1}`,
    ruleVersion: "1",
    sourceIds: ["sample-src-a"],
  }),
);

export const differentialEvidenceOverflow = {
  ...inProgress,
  revision: 22,

  recordedFindings: [
    ...inProgress.recordedFindings,
    ...overflowEvidence.map((item) => ({
      findingId: item.findingId,
      label: item.label,
      state: "present" as const,
      displayValue: "Yes",
      value: null,
      unit: null,
      recordedAt: inProgress.generatedAt,
    })),
  ],

  conditions: [
    {
      ...conditionA,
      statusReason:
        "SAMPLE: multiple evidence entries for testing the compact ledger.",
      supporting: overflowEvidence,
    },
    conditionB,
  ],
} satisfies AssessmentSnapshot;

// 4. Missing and unresolved source references

export const differentialMissingSources = {
  ...inProgress,
  revision: 23,

  conditions: [
    {
      ...conditionA,
      statusReason:
        "SAMPLE TEST ONLY: incomplete source references.",

      supporting: [
        {
          findingId: "sample.finding-1",
          label: "Sample finding 1",
          state: "present",
          explanation:
            "SAMPLE: this evidence references an unavailable source.",
          ruleId: "sample-rule-unresolved",
          ruleVersion: "1",
          sourceIds: ["sample-source-missing"],
        },
        {
          findingId: "sample.finding-4",
          label: "Sample finding 4",
          state: "absent",
          explanation:
            "SAMPLE: this evidence has no source reference supplied.",
          ruleId: "sample-rule-no-source",
          ruleVersion: "1",
          sourceIds: [],
        },
      ],
    },
    conditionB,
  ],
} satisfies AssessmentSnapshot;

// 5. Deliberately inconsistent paused assessment
// DEVELOPMENT TEST ONLY — not a valid engine response.

export const differentialBlockedResults = {
  ...dangerSign,
  revision: 24,

  patient: inProgress.patient,
  vitals: inProgress.vitals,
  scope: inProgress.scope,

  recordedFindings: inProgress.recordedFindings,

  conditions: inProgress.conditions,
  notAssessed: inProgress.notAssessed,

  otherCausesNotice:
    "SAMPLE DEFENSIVE TEST: condition results supplied during a safety pause.",
} satisfies AssessmentSnapshot;

// 6. Deliberately inconsistent outside-scope assessment
// DEVELOPMENT TEST ONLY — not a valid engine response.

export const differentialOutsideScopeResults = {
  ...screeningOutsidePopulation,
  revision: 25,

  conditions: inProgress.conditions,
  notAssessed: inProgress.notAssessed,

  otherCausesNotice:
    "SAMPLE DEFENSIVE TEST: condition results supplied outside assessment scope.",
} satisfies AssessmentSnapshot;
