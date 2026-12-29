import type { AssessmentSnapshot, EncounterCommand } from "@/contracts/assessment";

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
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(base + path, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
      signal: init?.signal ?? AbortSignal.timeout(12000),
    });
  } catch {
    throw new Error("Cannot reach the local backend. Start FastAPI on port 8000 and retry.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { detail?: unknown } | null;
    throw new Error(typeof body?.detail === "string" ? body.detail : `Request failed (HTTP ${response.status}).`);
  }
  return await response.json() as T;
}
const post = (payload: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(payload) });
export const api = {
  health: () => request<HealthStatus>("/health"),
  list: () => request<EncounterSummary[]>("/encounters"),
  create: (preset: EncounterPreset) => request<AssessmentSnapshot>("/encounters", post({ preset })),
  get: (id: string) => request<AssessmentSnapshot>("/encounters/" + encodeURIComponent(id)),
  history: (id: string) => request<AuditEvent[]>("/encounters/" + encodeURIComponent(id) + "/history"),
  command: (command: EncounterCommand) =>
    request<AssessmentSnapshot>("/encounters/" + encodeURIComponent(command.encounterId) + "/commands", post(command)),
};
