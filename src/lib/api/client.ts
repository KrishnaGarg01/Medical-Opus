import type { Focus, IntakeReview, Intake, IntakeSummary, Profile, Questionnaire, State } from "@/features/intake/types";
import type { AssessmentSnapshot, EncounterCommand, FindingState, ReviewStatus, SourceReference } from "@/contracts/assessment";

const base = (import.meta.env.VITE_MEDICAL_OPUS_API_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");

export type EncounterPreset = "standard" | "outside_scope";
export interface EncounterSummary {
  encounterId: string;
  revision: number;
  preset: EncounterPreset;
  createdAt: string;
  updatedAt: string;
}
export interface AuditEvent {
  revision: number;
  command: { type: string; [key: string]: unknown };
  createdAt: string;
}
export interface HealthStatus {
  status: "ok";
  mode: "synthetic";
  database: "sqlite";
  knowledgeReleaseId: string;
  engineVersion: string;
}
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(base + path, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
      signal: init?.signal ?? AbortSignal.timeout(12000),
    });
  } catch {
    throw new Error("Cannot reach the local backend. Check that FastAPI is running.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { detail?: unknown } | null;
    throw new Error(typeof body?.detail === "string" ? body.detail : `Request failed (HTTP ${response.status}).`);
  }
  return await response.json() as T;
}
const post = (payload: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(payload) });
interface Citation {
  sourceId: string;
  locator: string;
}

export interface ClinicalLibrary {
  knowledgeReleaseId: string;
  assessmentEnabled: false;
  findingStates: FindingState[];
  packs: {
    conditionId: string;
    label: string;
    packVersion: string;
    reviewStatus: ReviewStatus;
    notes: (Citation & { explanation: string })[];
    findings: {
      findingId: string;
      label: string;
      explanation: string;
      category: "history" | "symptom" | "warning_sign";
      references: Citation[];
    }[];
    questions: { questionId: string; findingId: string; prompt: string }[];
    sources: (SourceReference & { edition: string })[];
  }[];
}

export const api = {
  intakeQuestions: () => request<Questionnaire>("/intakes/questions"),
  intakes: () => request<IntakeSummary[]>("/intakes"),
  intake: (id: string, focus: Focus = "all") =>
    request<Intake>("/intakes/" + encodeURIComponent(id) + "?focus=" + focus),
  review: (id: string) => request<IntakeReview>("/intakes/" + encodeURIComponent(id) + "/review"),
  register: (profile: Profile & { exposures: Record<string, State> }) =>
    request<Intake>("/intakes", post(profile)),
  observe: (id: string, basedOnRevision: number, observationId: string, state: State, focus: Focus) =>
    request<Intake>("/intakes/" + encodeURIComponent(id) + "/observations?focus=" + focus,
      post({ basedOnRevision, observationId, state })),
  knowledge: () => request<ClinicalLibrary>("/clinical-knowledge"),
  health: () => request<HealthStatus>("/health"),
  list: () => request<EncounterSummary[]>("/encounters"),
  create: (preset: EncounterPreset) => request<AssessmentSnapshot>("/encounters", post({ preset })),
  get: (id: string) => request<AssessmentSnapshot>("/encounters/" + encodeURIComponent(id)),
  history: (id: string) => request<AuditEvent[]>("/encounters/" + encodeURIComponent(id) + "/history"),
  command: (command: EncounterCommand) =>
    request<AssessmentSnapshot>("/encounters/" + encodeURIComponent(command.encounterId) + "/commands", post(command)),
};
