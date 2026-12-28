
import type { AssessmentSnapshot } from "../contracts/assessment";

/**
 * Medical Opus — Synthetic Assessment Fixture
 *
 * Scenario: Assessment in progress.
 * Danger-sign screening is complete.
 * Differential assessment is active.
 *
 * All values are fictional. Not for clinical use.
 */

export const inProgress = {
  contractVersion: "1.3",
  dataOrigin: "sample",
  moduleId: "sample-module",
  encounterId: "SAMPLE-ENC-1",
  revision: 8,
  generatedAt: "2027-01-01T09:05:00Z",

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
    pregnancy: "absent",
    immunocompromise: "absent",

    feverDuration: {
      state: "measured",
      value: 4,
      unit: "days",
      recordedAt: "2027-01-01T09:01:00Z",
    },
  },

  vitals: [
    {
      vitalId: "temperature",
      label: "Temperature",
      state: "measured",
      value: 38.2,
      unit: "°C",
      recordedAt: "2027-01-01T09:01:00Z",
    },
  ],

  scope: {
    status: "within_scope",
    reasons: [],
  },

  screening: {
    applicability: "applied",
    ruleSetId: "sample-screen-adult",
    progress: "complete",
    outcome: "none_identified",
    message: "SAMPLE: no danger signs identified among those screened",

    signs: [
      {
        findingId: "sample.sign-1",
        label: "Sample danger sign 1",
        state: "absent",
        relatedConditionIds: [],
        sourceIds: ["sample-src-a"],
      },
      {
        findingId: "sample.sign-2",
        label: "Sample danger sign 2",
        state: "absent",
        relatedConditionIds: [],
        sourceIds: ["sample-src-a"],
      },
    ],
  },

  differentialGate: {
    state: "not_paused",
  },

  interview: {
    state: "question_pending",

    question: {
      questionId: "q-7",
      findingId: "sample.finding-3",
      purpose: "differential",
      prompt: "Sample question about finding 3?",
      rationale: "SAMPLE: still missing for Condition A",
      skippable: true,

      input: {
        type: "choice",
        options: [
          { optionId: "yes", label: "Yes" },
          { optionId: "no", label: "No" },
        ],
      },
    },
  },

  recordedFindings: [
    {
      findingId: "sample.finding-1",
      label: "Sample finding 1",
      state: "present",
      value: null,
      unit: null,
      displayValue: "Yes",
      recordedAt: "2027-01-01T09:02:00Z",
    },
    {
      findingId: "sample.finding-2",
      label: "Sample finding 2",
      state: "unknown",
      value: null,
      unit: null,
      displayValue: "Unknown",
      recordedAt: "2027-01-01T09:03:00Z",
    },
    {
      findingId: "sample.finding-4",
      label: "Sample finding 4",
      state: "absent",
      value: null,
      unit: null,
      displayValue: "No",
      recordedAt: "2027-01-01T09:04:00Z",
    },
    {
      findingId: "sample.finding-5",
      label: "Sample measured finding 5",
      state: "measured",
      value: 12,
      unit: "units",
      displayValue: "12 units",
      recordedAt: "2027-01-01T09:05:00Z",
    },
  ],

  catalogueConditionIds: [
    "sample.a",
    "sample.b",
    "sample.c",
  ],

  conditionOrder: {
    basis: "catalogue",
    note: "SAMPLE: fixed list order, not a probability ranking",
  },

  conditions: [
    {
      conditionId: "sample.a",
      label: "Condition A",
      status: "supported",
      statusReason: "SAMPLE reason",

      supporting: [
        {
          findingId: "sample.finding-1",
          label: "Sample finding 1",
          state: "present",
          explanation: "SAMPLE explanation",
          ruleId: "sample-rule-1",
          ruleVersion: "1",
          sourceIds: ["sample-src-a"],
        },
      ],

      contradicting: [],

      missing: [
        {
          findingId: "sample.finding-3",
          label: "Sample finding 3",
          state: "not_assessed",
        },
      ],
    },
    {
      conditionId: "sample.b",
      label: "Condition B",
      status: "less_likely",
      statusReason: "SAMPLE reason",

      supporting: [],

      contradicting: [
        {
          findingId: "sample.finding-4",
          label: "Sample finding 4",
          state: "absent",
          explanation: "SAMPLE explanation",
          ruleId: "sample-rule-2",
          ruleVersion: "1",
          sourceIds: ["sample-src-a"],
        },
      ],

      missing: [
        {
          findingId: "sample.finding-2",
          label: "Sample finding 2",
          state: "unknown",
        },
      ],
    },
  ],

  notAssessed: [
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
