
import type {
  ConditionAssessment,
  NotAssessedCondition,
} from "@/contracts/assessment";

type ConditionStatus = ConditionAssessment["status"];

type NotAssessedReason = NotAssessedCondition["reason"];

export const conditionStatusLabels: Record<
  ConditionStatus,
  string
> = {
  supported: "Supported",
  needs_information: "Needs information",
  less_likely: "Less likely on current information",
};

export const conditionStatusClasses: Record<
  ConditionStatus,
  string
> = {
  supported: "text-clinical-ink font-semibold",
  needs_information: "text-clinical-unsure font-medium",
  less_likely: "text-clinical-ink-secondary font-medium",
};

export const notAssessedReasonLabels: Record<
  NotAssessedReason,
  string
> = {
  not_yet_evaluated: "Not yet evaluated",
  rules_not_available: "Rules not available",
  outside_scope: "Outside assessment scope",
};
