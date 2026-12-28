
import type { AssessmentSnapshot } from "../contracts/assessment";

/**
 * Medical Opus — Synthetic Assessment Fixture
 *
 * Scenario: Danger sign identified.
 * Danger-sign screening remains incomplete.
 * Differential assessment is paused.
 *
 * All values are fictional. Not for clinical use.
 */

export const dangerSign = {
  contractVersion: "1.3",
  dataOrigin: "sample",
  moduleId: "sample-module",
  encounterId: "SAMPLE-ENC-1",
  revision: 2,
  generatedAt: "2027-01-01T09:01:00Z",

  provenance: {
    knowledgeReleaseId: "sample-kb-0",
    engineVersion: "sample-0",
    reviewStatus: "draft",
    approval: null,
  },

  patient: {
    patientRef: "SAMPLE-PATIENT-1",
    ageYears: 30,
    sex: "female",
    pregnancy: "not_assessed",
    immunocompromise: "not_assessed",

    feverDuration: {
      state: "not_assessed",
      value: null,
      unit: "days",
    },
  },

  vitals: [
    {
      vitalId: "temperature",
      label: "Temperature",
      state: "not_assessed",
      value: null,
      unit: "°C",
    },
  ],

  scope: {
    status: "undetermined",
    reasons: [
      "SAMPLE: required patient facts not yet recorded",
    ],
  },

  screening: {
    applicability: "applied",
    ruleSetId: "sample-screen-adult",
    progress: "incomplete",
    outcome: "danger_sign_present",
    message: "SAMPLE: danger sign identified",

    signs: [
      {
        findingId: "sample.sign-1",
        label: "Sample danger sign 1",
        state: "present",
        relatedConditionIds: [],
        sourceIds: ["sample-src-a"],
      },
      {
        findingId: "sample.sign-2",
        label: "Sample danger sign 2",
        state: "not_assessed",
        relatedConditionIds: [],
        sourceIds: ["sample-src-a"],
      },
    ],
  },

  differentialGate: {
    state: "paused",
    message:
      "SAMPLE: differential assessment paused because a danger sign is present",
    signIds: ["sample.sign-1"],
  },

  interview: {
    state: "question_pending",

    question: {
      questionId: "q-2",
      findingId: "sample.sign-2",
      purpose: "danger_sign",
      prompt: "Sample question about danger sign 2?",
      rationale: "SAMPLE: remaining danger-sign screening",
      skippable: false,

      input: {
        type: "choice",
        options: [
          {
            optionId: "yes",
            label: "Yes",
          },
          {
            optionId: "no",
            label: "No",
          },
        ],
      },
    },
  },

  recordedFindings: [],

  catalogueConditionIds: [
    "sample.a",
    "sample.b",
    "sample.c",
  ],

  conditionOrder: {
    basis: "catalogue",
    note: "SAMPLE: fixed list order, not a probability ranking",
  },

  conditions: [],

  notAssessed: [
    {
      conditionId: "sample.a",
      label: "Condition A",
      reason: "not_yet_evaluated",
      detail: "SAMPLE: differential assessment paused",
    },
    {
      conditionId: "sample.b",
      label: "Condition B",
      reason: "not_yet_evaluated",
      detail: "SAMPLE: differential assessment paused",
    },
    {
      conditionId: "sample.c",
      label: "Condition C",
      reason: "rules_not_available",
      detail: "SAMPLE: rules not written",
    },
  ],

  otherCausesNotice:
    "SAMPLE: causes outside this module are not assessed.",

  sources: [
    {
      sourceId: "sample-src-a",
      title: "SAMPLE SOURCE A (not a real document)",
      publisher: "Sample",
      year: null,
      locator: null,
      url: null,
    },
  ],
} satisfies AssessmentSnapshot;
