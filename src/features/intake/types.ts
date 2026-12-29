export type State = "present" | "absent" | "unknown" | "not_assessed";

export interface IntakeQuestion {
  id: string;
  label: string;
  prompt: string;
  rationale: string;
  category: "history" | "symptom" | "warning_sign";
  origins: {
    questionId: string;
    findingId: string;
    references: { sourceId: string; publisher: string; title: string; locator: string; url: string }[];
  }[];
}

export interface Questionnaire {
  questions: IntakeQuestion[];
  assessmentEnabled: false;
  releaseId: string;
}

export interface Profile {
  displayName: string;
  age: number;
  sex: "female" | "male" | "other" | "not_recorded";
  complaint: string;
  feverDays: number | null;
  medicalHistory: Record<"chronicConditions" | "medications" | "allergies" | "priorAdmissions", State>;
  fictional: boolean;
}

export interface IntakeSummary {
  intakeId: string;
  patientRef: string;
  displayName: string;
  revision: number;
  updatedAt: string;
}

export interface Intake extends Questionnaire, Omit<IntakeSummary, "displayName"> {
  selection: { focus: Focus; observationId: string | null; reason: string; pendingIds: string[] };
  profile: Profile;
  observations: Record<string, State>;
  createdAt: string;
  history: { revision: number; changes: Record<string, State>; recordedAt: string }[];
}

export type Focus = "all" | IntakeQuestion["category"];
export type Citation = IntakeQuestion["origins"][number]["references"][number];

export interface IntakeReview {
  intakeId: string;
  revision: number;
  releaseId: string;
  assessmentEnabled: false;
  unavailableOrigins: number;
  packs: {
    conditionId: string;
    label: string;
    packVersion: string;
    reviewStatus: string;
    assessment: "not_assessed";
    context: { explanation: string; reference: Citation }[];
    observations: {
      observationId: string;
      findingId: string;
      questionId: string;
      label: string;
      state: State;
      references: Citation[];
    }[];
  }[];
}
