
import type { AssessmentSnapshot } from "@/contracts/assessment";
import { inProgress } from "./inProgress";
import { dangerSign } from "./dangerSign";

// 1. Numeric question
export const interviewNumericQuestion = {
  ...inProgress,

  revision: 9,

  interview: {
    state: "question_pending",

    question: {
      questionId: "q-numeric-1",
      findingId: "sample.numeric-finding",
      purpose: "differential",

      prompt: "Enter the sample measurement.",

      rationale:
        "SAMPLE: tests numeric input and technical validation.",

      skippable: true,

      input: {
        type: "number",
        unit: "units",
        min: 0,
        max: 100,
      },
    },
  },
} satisfies AssessmentSnapshot;

// 2. Paused interview
export const interviewPaused = {
  ...dangerSign,

  revision: 10,

  screening: {
    ...dangerSign.screening,

    progress: "complete",

    signs: dangerSign.screening.signs.map((sign) =>
      sign.state === "not_assessed"
        ? { ...sign, state: "absent" as const }
        : sign,
    ),
  },

  interview: {
    state: "paused",
    question: null,

    reason:
      "SAMPLE: danger-sign screening is complete. Differential assessment remains paused.",
  },
} satisfies AssessmentSnapshot;

// 3. No further questions
export const interviewCompleted = {
  ...inProgress,

  revision: 11,

  interview: {
    state: "no_further_questions",
    question: null,

    reason:
      "SAMPLE: no additional questions are currently available. Recorded findings and unresolved information remain available for review.",
  },
} satisfies AssessmentSnapshot;

// 4. Interview unavailable
export const interviewUnavailable = {
  ...inProgress,

  revision: 12,

  interview: {
    state: "unavailable",
    question: null,

    reason:
      "SAMPLE: the interview service is unavailable. No new answers can be recorded.",
  },
} satisfies AssessmentSnapshot;

// 5. Intentionally inconsistent defensive test
// A differential question must not be answerable
// while the differential gate is paused.
export const interviewBlockedDifferential = {
  ...dangerSign,

  revision: 13,

  interview: {
    ...inProgress.interview,
  },
} satisfies AssessmentSnapshot;
