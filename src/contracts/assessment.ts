
/**
 * Medical Opus
 * Assessment Snapshot Contract v1.3
 *
 * Frontend data contract.
 * Clinical reasoning belongs exclusively to the backend.
 * Prototype use with synthetic data only.
 */

// ─── Finding States ──────────────────────────────

export type FindingState =
  | "present"
  | "absent"
  | "unknown"
  | "not_assessed"
  | "not_applicable";

export type Measurement =
  | {
      state: "measured";
      value: number;
      unit: string;
      recordedAt: string;
    }
  | {
      state: "unknown" | "not_assessed" | "not_applicable";
      value: null;
      unit: string;
    };

// ─── Knowledge Release and Provenance ────────────

export type ReviewStatus =
  | "draft"
  | "source_checked"
  | "clinically_reviewed"
  | "approved";

export type ReleaseReview =
  | {
      reviewStatus: "approved";
      approval: {
        reviewerRef: string;
        approvedAt: string;
      };
    }
  | {
      reviewStatus: Exclude<ReviewStatus, "approved">;
      approval: null;
    };

export type Provenance = ReleaseReview & {
  knowledgeReleaseId: string;
  engineVersion: string;
};

// ─── Assessment Snapshot ─────────────────────────

export interface AssessmentSnapshot {
  contractVersion: "1.3";
  dataOrigin: "sample" | "engine";
  moduleId: string;
  encounterId: string;
  revision: number;
  generatedAt: string;

  provenance: Provenance;
  patient: PatientContext;
  vitals: VitalSign[];

  scope: Scope;
  screening: Screening;
  differentialGate: DifferentialGate;
  interview: Interview;

  recordedFindings: RecordedFinding[];

  // Every condition ID in catalogue order.
  catalogueConditionIds: string[];

  conditionOrder: ConditionOrder;
  conditions: ConditionAssessment[];
  notAssessed: NotAssessedCondition[];

  otherCausesNotice: string;
  sources: SourceReference[];
}

// ─── Patient Context ─────────────────────────────

export interface PatientContext {
  patientRef: string;
  ageYears: number;
  sex: "female" | "male" | "other" | "not_recorded";
  pregnancy: FindingState;
  immunocompromise: FindingState;
  feverDuration: Measurement;
}

export type VitalSign = {
  vitalId: string;
  label: string;
} & Measurement;

// ─── Clinical Scope ──────────────────────────────

export interface Scope {
  status: "within_scope" | "outside_scope" | "undetermined";
  reasons: string[];
}

// ─── Danger-Sign Screening ───────────────────────

export type Screening =
  | {
      applicability: "applied";
      ruleSetId: string;
      progress: "not_started" | "incomplete" | "complete";

      // none_identified covers only signs recorded as absent.
      // It does not exclude other danger signs or emergencies.
      outcome:
        | "danger_sign_present"
        | "none_identified"
        | "undetermined";

      message: string;
      signs: DangerSign[];
    }
  | ScreeningNotApplied;

// No screening check took place.
export type ScreeningNotApplied = {
  applicability: "not_applied";
  message: string;
} & (
  | {
      reason: "outside_population" | "population_undetermined";
      ruleSetId: string;
    }
  | {
      reason: "no_rule_set_available";
      ruleSetId: null;
    }
);

export interface DangerSign {
  findingId: string;
  label: string;
  state: FindingState;
  relatedConditionIds: string[];
  sourceIds: string[];
}

// ─── Differential Safety Gate ────────────────────

export type DifferentialGate =
  | {
      state: "not_paused";
    }
  | {
      state: "paused";
      message: string;
      signIds: string[];
    }
  | {
      state: "resumed_by_doctor";
      acknowledgedSignIds: string[];
      resumedAt: string;
    };

// ─── Adaptive Clinical Interview ─────────────────

export type Interview =
  | {
      state: "question_pending";
      question: InterviewQuestion;
    }
  | {
      state: "paused" | "no_further_questions" | "unavailable";
      question: null;
      reason: string;
    };

export interface InterviewQuestion {
  questionId: string;
  findingId: string;
  purpose: "scope" | "danger_sign" | "differential";
  prompt: string;
  rationale: string;
  skippable: boolean;

  input:
    | {
        type: "choice";
        options: {
          optionId: string;
          label: string;
        }[];
      }
    | {
        type: "number";
        unit: string;

        // Technical input limits, not clinical thresholds.
        min: number;
        max: number;
      };
}

// ─── Recorded Findings ───────────────────────────

export type RecordedFinding = {
  findingId: string;
  label: string;

  // Engine-generated display text. Never parsed.
  displayValue: string;
  recordedAt: string;
} & (
  | {
      state: "measured";
      value: number;
      unit: string;
    }
  | {
      state: "present" | "absent" | "unknown" | "not_applicable";
      value: null;
      unit: null;
    }
);

// ─── Differential Assessment ─────────────────────

export interface ConditionOrder {
  // None of these bases represents diagnostic probability.
  basis: "catalogue" | "grouped_by_status" | "review_priority";
  note: string;
}

export interface ConditionAssessment {
  conditionId: string;
  label: string;
  status: "supported" | "needs_information" | "less_likely";
  statusReason: string;

  supporting: Evidence[];
  contradicting: Evidence[];
  missing: MissingInformation[];
}

export interface NotAssessedCondition {
  conditionId: string;
  label: string;
  reason:
    | "not_yet_evaluated"
    | "rules_not_available"
    | "outside_scope";
  detail: string;
}

// ─── Clinical Evidence and Explainability ─────────

export interface Evidence {
  findingId: string;
  label: string;
  state: "present" | "absent" | "measured";
  explanation: string;
  ruleId: string;
  ruleVersion: string;
  sourceIds: string[];
}

export interface MissingInformation {
  findingId: string;
  label: string;
  state: "unknown" | "not_assessed";
}

export interface SourceReference {
  sourceId: string;
  title: string;
  publisher: string;
  year: number | null;
  locator: string | null;
  url: string | null;
}

// ─── Frontend-to-Backend Commands ─────────────────

export type EncounterCommand = {
  encounterId: string;
  basedOnRevision: number;
} & (
  | {
      type: "answer_question";
      questionId: string;
      answer:
        | {
            type: "option";
            optionId: string;
          }
        | {
            type: "number";
            value: number;
          }
        | {
            type: "unknown";
          }
        | {
            type: "skip";
          };
    }
  | {
      type: "record_finding";
      findingId: string;
      state: "present" | "absent" | "unknown";
    }
  | {
      type: "withdraw_finding";
      findingId: string;
    }
  | {
      type: "resume_differential";
      acknowledgedSignIds: string[];
    }
);
