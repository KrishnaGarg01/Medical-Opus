
import type {
  AssessmentSnapshot,
  Scope,
} from "@/contracts/assessment";

import { ConditionRow } from "./ConditionRow";

import {
  notAssessedReasonLabels,
} from "./statusLabels";

interface DifferentialListProps {
  snapshot: AssessmentSnapshot;
}

const scopeLabels: Record<
  Scope["status"],
  string
> = {
  within_scope: "Within assessment scope",
  outside_scope: "Outside assessment scope",
  undetermined: "Assessment scope undetermined",
};

export function DifferentialList({
  snapshot,
}: DifferentialListProps) {
  const {
    scope,
    differentialGate,
    conditions,
    notAssessed,
    conditionOrder,
    sources,
  } = snapshot;

  const isPaused =
    differentialGate.state === "paused";

  const canDisplayAssessment =
    scope.status === "within_scope" && !isPaused;

  return (
    <div className="min-w-0 space-y-5">

      {/* Assessment scope */}

      <section
        aria-labelledby="assessment-scope-heading"
        className="space-y-2 border-b border-clinical-rule pb-4"
      >
        <h3
          id="assessment-scope-heading"
          className="text-xs font-semibold uppercase tracking-wider text-clinical-ink-secondary"
        >
          Assessment scope
        </h3>

        <p
          className={`text-sm font-medium ${
            scope.status === "undetermined"
              ? "text-clinical-unsure"
              : "text-clinical-ink"
          }`}
        >
          {scopeLabels[scope.status]}
        </p>

        {scope.reasons.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-sm text-clinical-ink-secondary">
            {scope.reasons.map((reason, index) => (
              <li
                key={index}
                className="break-words"
              >
                {reason}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Differential safety restrictions */}

      {isPaused && (
        <section className="space-y-2 rounded-sm border border-clinical-alarm bg-clinical-alarm-tint px-4 py-3">
          <h3 className="text-sm font-semibold text-clinical-alarm-deep">
            Differential assessment paused
          </h3>

          <p className="text-sm text-clinical-ink">
            {differentialGate.message}
          </p>

          <p className="text-xs text-clinical-ink-secondary">
            Condition assessments are not displayed
            while the differential assessment is paused.
          </p>
        </section>
      )}

      {differentialGate.state ===
        "resumed_by_doctor" && (
        <section className="space-y-2 rounded-sm border border-clinical-control bg-clinical-sheet px-4 py-3">
          <h3 className="text-sm font-medium">
            Assessment resumed by doctor
          </h3>

          <p className="text-xs leading-relaxed text-clinical-ink-secondary">
            Resumption does not clear recorded
            danger signs or establish clinical safety.
          </p>
        </section>
      )}

      {/* Assessed conditions */}

      <section
        aria-labelledby="assessed-conditions-heading"
        className="space-y-3"
      >
        <h3
          id="assessed-conditions-heading"
          className="text-xs font-semibold uppercase tracking-wider text-clinical-ink-secondary"
        >
          Assessed conditions
        </h3>

        {!canDisplayAssessment ? (
          <div className="space-y-2 border border-clinical-rule bg-clinical-sheet p-4">
            <p className="text-sm font-medium">
              Assessment results unavailable
            </p>

            <p className="text-sm text-clinical-ink-secondary">
              {isPaused
                ? "Differential assessment is currently paused."
                : "The patient is outside the assessment scope or eligibility has not been established."}
            </p>
          </div>
        ) : conditions.length === 0 ? (
          <div className="space-y-2 border border-clinical-rule bg-clinical-sheet p-4">
            <p className="text-sm font-medium">
              No condition assessments available
            </p>

            <p className="text-sm text-clinical-ink-secondary">
              No evaluated conditions have been
              supplied in this assessment snapshot.
            </p>
          </div>
        ) : (
          <>
            <p className="text-xs leading-relaxed text-clinical-ink-secondary">
              {conditionOrder.note}
            </p>

            <div className="overflow-hidden rounded border border-clinical-rule">
              {conditions.map((condition) => (
                <ConditionRow
                  key={`${snapshot.encounterId}:${snapshot.revision}:${condition.conditionId}`}
                  condition={condition}
                  sources={sources}
                />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Conditions not assessed */}

      <section
        aria-labelledby="not-assessed-heading"
        className="space-y-3"
      >
        <h3
          id="not-assessed-heading"
          className="text-xs font-semibold uppercase tracking-wider text-clinical-ink-secondary"
        >
          Not assessed
        </h3>

        {notAssessed.length === 0 ? (
          <p className="text-sm text-clinical-ink-muted">
            No unassessed conditions listed in
            this snapshot.
          </p>
        ) : (
          <ul className="divide-y divide-clinical-rule border-y border-clinical-rule">
            {notAssessed.map((condition) => (
              <li
                key={condition.conditionId}
                className="space-y-2 py-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="break-words text-sm font-medium">
                    {condition.label}
                  </span>

                  <span className="text-xs font-medium text-clinical-ink-muted">
                    {
                      notAssessedReasonLabels[
                        condition.reason
                      ]
                    }
                  </span>
                </div>

                <p className="clinical-note break-words">
                  {condition.detail}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Assessment interpretation limitation */}

      <p className="border-t border-clinical-rule pt-3 text-xs leading-relaxed text-clinical-ink-muted">
        Assessment statuses reflect the supplied
        information. Supported does not mean confirmed,
        and less likely does not mean ruled out.
        Conditions not assessed remain unevaluated.
      </p>
    </div>
  );
}
