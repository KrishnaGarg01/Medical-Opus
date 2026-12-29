import type { Profile, State } from "./types";

export const states: Record<State, string> = { present: "Yes", absent: "No", unknown: "Unknown", not_assessed: "Not yet assessed" };
export const categories = { history: "Exposure history", symptom: "Routine symptoms", warning_sign: "Candidate warning signs" };
export const historyFields = {
  chronicConditions: "Long-term medical conditions",
  medications: "Regular medication use",
  allergies: "Known allergies",
  priorAdmissions: "Previous hospital admissions",
};
export const historyKeys = Object.keys(historyFields) as (keyof Profile["medicalHistory"])[];
export const stamp = (value: string) => new Date(value).toLocaleString();

