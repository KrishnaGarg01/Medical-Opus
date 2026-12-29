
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
  supported: "inline-flex w-fit items-center rounded border border-clinical-action/30 bg-clinical-selected px-2 py-0.5 text-xs font-semibold text-clinical-action",
  needs_information: "inline-flex w-fit items-center rounded border border-clinical-unsure/30 bg-clinical-unsure-tint px-2 py-0.5 text-xs font-medium text-clinical-unsure",
  less_likely: "inline-flex w-fit items-center rounded border border-clinical-rule bg-clinical-sunken px-2 py-0.5 text-xs font-medium text-clinical-ink-secondary",
};

export const notAssessedReasonLabels: Record<
  NotAssessedReason,
  string
> = {
  not_yet_evaluated: "Not yet evaluated",
  rules_not_available: "Rules not available",
  outside_scope: "Outside assessment scope",
};
