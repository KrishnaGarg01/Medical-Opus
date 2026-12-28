
import type {
  AssessmentSnapshot,
  InterviewQuestion,
  NotAssessedCondition,
} from "@/contracts/assessment";

import { notScreened } from "./notScreened";
import { inProgress } from "./inProgress";
import { dangerSign } from "./dangerSign";

const remainingScreeningQuestion: InterviewQuestion = {
  questionId: "sample-variant-q-2",
  findingId: "sample.sign-2",
  purpose: "danger_sign",
  prompt: "Sample question about danger sign 2?",
  rationale: "SAMPLE: remaining danger-sign screening",
  skippable: false,
  input: {
    type: "choice",
    options: [
      { optionId: "yes", label: "Yes" },
      { optionId: "no", label: "No" },
    ],
  },
};

function pendingConditions(
  detail: string,
): NotAssessedCondition[] {
  return notScreened.notAssessed.map((condition) =>
    condition.reason === "rules_not_available"
      ? { ...condition }
      : {
          ...condition,
          reason: "not_yet_evaluated",
          detail,
        },
  );
}

function outsideScopeConditions(): NotAssessedCondition[] {
  return notScreened.notAssessed.map((condition) => ({
    ...condition,
    reason: "outside_scope",
    detail: "SAMPLE: patient outside module scope",
  }));
}

function getSampleSigns() {
  if (notScreened.screening.applicability !== "applied") {
    throw new Error(
      "Expected an applied screening sample.",
    );
  }

  return notScreened.screening.signs;
}

// 1. Incomplete screening without a present danger sign

export const screeningIncomplete = {
  ...notScreened,

  revision: 2,
  generatedAt: "2027-01-01T09:01:00Z",

  screening: {
    applicability: "applied",
    ruleSetId: "sample-screen-adult",
    progress: "incomplete",
    outcome: "undetermined",
    message:
      "SAMPLE: danger-sign screening is incomplete",

    signs: getSampleSigns().map((sign) => ({
      ...sign,
      state:
        sign.findingId === "sample.sign-1"
          ? "absent"
          : "not_assessed",
    })),
  },

  differentialGate: {
    state: "not_paused",
  },

  interview: {
    state: "question_pending",
    question: remainingScreeningQuestion,
  },

  conditions: [],

  notAssessed: pendingConditions(
    "SAMPLE: screening is incomplete",
  ),
} satisfies AssessmentSnapshot;

// 2. Completed screening with unresolved information

export const screeningUndetermined = {
  ...notScreened,

  revision: 3,
  generatedAt: "2027-01-01T09:02:00Z",

  screening: {
    applicability: "applied",
    ruleSetId: "sample-screen-adult",
    progress: "complete",
    outcome: "undetermined",
    message:
      "SAMPLE: screening completed with unresolved information",

    signs: getSampleSigns().map((sign) => ({
      ...sign,
      state:
        sign.findingId === "sample.sign-1"
          ? "unknown"
          : "absent",
    })),
  },

  differentialGate: {
    state: "not_paused",
  },

  interview: {
    state: "unavailable",
    question: null,
    reason:
      "SAMPLE: this fixture does not simulate subsequent questions",
  },

  conditions: [],

  notAssessed: pendingConditions(
    "SAMPLE: assessment not yet evaluated",
  ),
} satisfies AssessmentSnapshot;

// 3. Patient outside screening population

export const screeningOutsidePopulation = {
  ...notScreened,

  patient: {
    ...notScreened.patient,
    ageYears: 16,
  },

  scope: {
    status: "outside_scope",
    reasons: [
      "SAMPLE: patient outside adult module population",
    ],
  },

  screening: {
    applicability: "not_applied",
    reason: "outside_population",
    ruleSetId: "sample-screen-adult",
    message:
      "SAMPLE: adult screening rule set not applied",
  },

  differentialGate: {
    state: "not_paused",
  },

  interview: {
    state: "unavailable",
    question: null,
    reason:
      "SAMPLE: patient outside module scope",
  },

  conditions: [],
  notAssessed: outsideScopeConditions(),
} satisfies AssessmentSnapshot;

// 4. Screening population eligibility undetermined

export const screeningPopulationUndetermined = {
  ...notScreened,

  scope: {
    status: "undetermined",
    reasons: [
      "SAMPLE: population eligibility unresolved",
    ],
  },

  screening: {
    applicability: "not_applied",
    reason: "population_undetermined",
    ruleSetId: "sample-screen-adult",
    message:
      "SAMPLE: screening eligibility has not been established",
  },

  differentialGate: {
    state: "not_paused",
  },

  interview: {
    state: "unavailable",
    question: null,
    reason:
      "SAMPLE: eligibility assessment is not simulated",
  },

  conditions: [],

  notAssessed: pendingConditions(
    "SAMPLE: population eligibility unresolved",
  ),
} satisfies AssessmentSnapshot;

// 5. No applicable screening rule set available

export const screeningNoRuleSet = {
  ...notScreened,

  screening: {
    applicability: "not_applied",
    reason: "no_rule_set_available",
    ruleSetId: null,
    message:
      "SAMPLE: screening rule set unavailable",
  },

  differentialGate: {
    state: "not_paused",
  },

  interview: {
    state: "unavailable",
    question: null,
    reason:
      "SAMPLE: no screening rule set available",
  },

  conditions: [],

  notAssessed: pendingConditions(
    "SAMPLE: assessment not performed",
  ),
} satisfies AssessmentSnapshot;

// 6. Doctor resumed assessment after completed screening
// The recorded danger sign remains present.

export const screeningDoctorResumed = {
  ...dangerSign,

  revision: 9,
  generatedAt: "2027-01-01T09:06:00Z",

  patient: {
    ...inProgress.patient,
  },

  vitals: inProgress.vitals,

  scope: {
    status: "within_scope",
    reasons: [],
  },

  screening: {
    applicability: "applied",
    ruleSetId: "sample-screen-adult",
    progress: "complete",
    outcome: "danger_sign_present",
    message:
      "SAMPLE: a recorded danger sign remains present",

    signs: getSampleSigns().map((sign) => ({
      ...sign,
      state:
        sign.findingId === "sample.sign-1"
          ? "present"
          : "absent",
    })),
  },

  differentialGate: {
    state: "resumed_by_doctor",
    acknowledgedSignIds: ["sample.sign-1"],
    resumedAt: "2027-01-01T09:06:00Z",
  },

  interview: inProgress.interview,

  conditions: [],

  notAssessed: pendingConditions(
    "SAMPLE: differential evaluation not yet performed",
  ),
} satisfies AssessmentSnapshot;

