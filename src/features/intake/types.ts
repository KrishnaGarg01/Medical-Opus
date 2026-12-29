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
  profile: Profile;
  observations: Record<string, State>;
  createdAt: string;
  history: { revision: number; changes: Record<string, State>; recordedAt: string }[];
}
