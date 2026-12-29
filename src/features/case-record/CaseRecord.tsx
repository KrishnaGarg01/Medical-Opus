
import type { AssessmentSnapshot } from "@/contracts/assessment";
import { FindingStateMark } from "@/components/clinical/FindingStateMark";

interface CaseRecordProps {
  snapshot: AssessmentSnapshot;
}

function formatRecordedTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Recording time unavailable";
  }

  return (
    new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: "UTC",
    }).format(date) + " UTC"
  );
}

export function CaseRecord({ snapshot }: CaseRecordProps) {
  const { screening, recordedFindings } = snapshot;

  return (
    <div className="min-w-0">
      {/* Danger-sign screening record */}
      <section aria-labelledby="case-screening-heading" className="overflow-hidden rounded border border-clinical-rule bg-clinical-paper">
        <h3
          id="case-screening-heading"
          className="flex items-center justify-between border-b border-clinical-rule bg-clinical-sheet px-4 py-2.5 text-[0.7rem] font-semibold uppercase tracking-wider text-clinical-ink-secondary"
        >
          <span>Danger-sign screening</span>
          {screening.applicability === "applied" && (
            <span className="clinical-numeric font-mono text-[0.6875rem] text-clinical-ink-muted">
              {screening.signs.length}
            </span>
          )}
        </h3>

        {screening.applicability === "not_applied" ? (
          <div className="space-y-2 px-4 py-4">
            <p className="font-medium">
              Screening not performed
            </p>

            <p className="text-sm text-clinical-ink-secondary">
              {screening.message}
            </p>
          </div>
        ) : screening.signs.length === 0 ? (
          <p className="px-4 py-4 text-sm text-clinical-ink-secondary">
            No screening items available.
          </p>
        ) : (
          <ul>
            {screening.signs.map((sign) => (
              <li
                key={sign.findingId}
                className={`px-4 py-3 ${
                  sign.state === "present"
                    ? "m-2 rounded-sm border border-clinical-alarm bg-clinical-alarm-tint"
                    : "border-b border-clinical-rule last:border-b-0"
                }`}
              >
                <p
                  className={`mb-2 break-words text-sm font-medium ${
                    sign.state === "present"
                      ? "text-clinical-alarm-deep"
                      : "text-clinical-ink"
                  }`}
                >
                  {sign.label}
                </p>

                <FindingStateMark state={sign.state} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Recorded clinical findings */}
      <section
        aria-labelledby="case-findings-heading"
        className="mt-5 overflow-hidden rounded border border-clinical-rule bg-clinical-paper"
      >
        <h3
          id="case-findings-heading"
          className="flex items-center justify-between border-b border-clinical-rule bg-clinical-sheet px-4 py-2.5 text-[0.7rem] font-semibold uppercase tracking-wider text-clinical-ink-secondary"
        >
          <span>Recorded findings</span>
          <span className="clinical-numeric font-mono text-[0.6875rem] text-clinical-ink-muted">
            {recordedFindings.length}
          </span>
        </h3>

        {recordedFindings.length === 0 ? (
          <div className="px-4 py-5">
            <p className="text-sm font-medium">
              No additional findings recorded
            </p>

            <p className="mt-2 text-xs leading-relaxed text-clinical-ink-secondary">
              Findings will appear here as information is
              collected during the assessment.
            </p>
          </div>
        ) : (
          <ul>
            {recordedFindings.map((finding) => (
              <li
                key={finding.findingId}
                className="border-b border-clinical-rule px-4 py-3"
              >
                <p className="mb-2 break-words text-sm font-medium text-clinical-ink">
                  {finding.label}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <FindingStateMark state={finding.state} />

                  {finding.state === "measured" && (
                    <span className="clinical-numeric text-sm font-medium">
                      {finding.value} {finding.unit}
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs text-clinical-ink-muted">
                  Recorded{" "}
                  <time dateTime={finding.recordedAt}>
                    {formatRecordedTime(finding.recordedAt)}
                  </time>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Prototype limitation */}
      <div className="mt-5 border-t border-clinical-rule px-4 py-3">
        <p className="text-xs leading-relaxed text-clinical-ink-muted">
          Read-only case record. Findings cannot be edited or withdrawn in this panel.
        </p>
      </div>
    </div>
  );
}
