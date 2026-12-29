
import type {
  ConditionAssessment,
  Evidence,
  SourceReference,
} from "@/contracts/assessment";

import {
  FindingStateMark,
} from "@/components/clinical/FindingStateMark";

interface EvidencePanelProps {
  condition: ConditionAssessment;
  sources: SourceReference[];
}

interface EvidenceSectionProps {
  title: string;
  evidence: Evidence[];
  sources: SourceReference[];
  emptyMessage: string;
}

function EvidenceSection({
  title,
  evidence,
  sources,
  emptyMessage,
}: EvidenceSectionProps) {
  return (
    <section className="space-y-3">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-clinical-ink-secondary">
        {title}
      </h4>

      {evidence.length === 0 ? (
        <p className="text-sm text-clinical-ink-muted">
          {emptyMessage}
        </p>
      ) : (
        <ul className="divide-y divide-clinical-rule">
          {evidence.map((item, index) => (
            <li
              key={`${item.findingId}-${item.ruleId}-${index}`}
              className="space-y-2 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">
                  {item.label}
                </span>

                <FindingStateMark state={item.state} />
              </div>

              <p className="clinical-note">
                {item.explanation}
              </p>

              <p className="break-words text-xs text-clinical-ink-muted">
                Rule: {item.ruleId} · Version:{" "}
                {item.ruleVersion}
              </p>

              <div className="flex flex-wrap gap-2">
                {item.sourceIds.length === 0 ? (
                  <span className="text-xs text-clinical-ink-muted">
                    No source reference supplied
                  </span>
                ) : (
                  item.sourceIds.map((sourceId, index) => {
                    const sourceIndex = sources.findIndex(
                      (source) => source.sourceId === sourceId,
                    );

                    return (
                      <span
                        key={`${sourceId}-${index}`}
                        className="break-all rounded border border-clinical-rule bg-clinical-paper px-2 py-0.5 font-mono text-[0.7rem] text-clinical-ink-secondary"
                      >
                        {sourceIndex >= 0
                          ? `Source [${sourceIndex + 1}]`
                          : `Unresolved source: ${sourceId}`}
                      </span>
                    );
                  })
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function safeSourceUrl(url: string | null): string | null {
  if (!url) return null;

  try {
    const parsed = new URL(url);

    return parsed.protocol === "https:" ||
      parsed.protocol === "http:"
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

export function EvidencePanel({
  condition,
  sources,
}: EvidencePanelProps) {
  const referencedSourceIds = new Set(
    [...condition.supporting, ...condition.contradicting]
      .flatMap((item) => item.sourceIds),
  );

  const referencedSources = sources
    .map((source, index) => ({
      source,
      number: index + 1,
    }))
    .filter(({ source }) =>
      referencedSourceIds.has(source.sourceId),
    );

  return (
    <div className="min-w-0 space-y-5 border-t border-clinical-rule bg-clinical-sheet/80 p-5">

      {/* Assessment explanation */}

      <section className="space-y-2 rounded border border-clinical-rule bg-clinical-paper p-3.5">
        <h4 className="text-[0.7rem] font-semibold uppercase tracking-wider text-clinical-action">
          Assessment rationale
        </h4>

        <p className="clinical-note break-words">
          {condition.statusReason}
        </p>
      </section>

      {/* Supporting evidence */}

      <EvidenceSection
        title="Supporting evidence"
        evidence={condition.supporting}
        sources={sources}
        emptyMessage="No supporting evidence supplied in this assessment."
      />

      <div className="border-t border-clinical-rule" />

      {/* Contradicting evidence */}

      <EvidenceSection
        title="Contradicting evidence"
        evidence={condition.contradicting}
        sources={sources}
        emptyMessage="No contradicting evidence supplied in this assessment."
      />

      <div className="border-t border-clinical-rule" />

      {/* Missing information */}

      <section className="space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-clinical-ink-secondary">
          Missing information
        </h4>

        {condition.missing.length === 0 ? (
          <p className="text-sm text-clinical-ink-muted">
            No missing information listed in this assessment.
          </p>
        ) : (
          <ul className="divide-y divide-clinical-rule">
            {condition.missing.map((item, index) => (
              <li
                key={`${item.findingId}-${index}`}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <span className="font-medium">
                  {item.label}
                </span>

                <FindingStateMark state={item.state} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="border-t border-clinical-rule" />

      {/* Source references */}

      <section className="space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-clinical-ink-secondary">
          Source references
        </h4>

        {referencedSources.length === 0 ? (
          <p className="text-sm text-clinical-ink-muted">
            No resolved source references are available.
          </p>
        ) : (
          <ul className="space-y-4">
            {referencedSources.map(({ source, number }) => {
              const url = safeSourceUrl(source.url);

              return (
                <li
                  key={source.sourceId}
                  className="space-y-1 rounded-sm border border-clinical-rule bg-clinical-paper px-3.5 py-2.5"
                >
                  <p className="clinical-note break-words">
                    [{number}] {source.title}
                  </p>

                  <p className="text-xs text-clinical-ink-secondary">
                    {source.publisher} ·{" "}
                    {source.year ?? "Year not supplied"}
                  </p>

                  <p className="text-xs text-clinical-ink-muted">
                    {source.locator ??
                      "Section or page not supplied"}
                  </p>

                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-6 items-center text-sm font-medium text-clinical-action underline underline-offset-4"
                    >
                      Open source
                    </a>
                  ) : (
                    <p className="text-xs text-clinical-ink-muted">
                      Source link unavailable
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="border-t border-clinical-rule pt-3 text-xs leading-relaxed text-clinical-ink-muted">
        Evidence reflects the supplied assessment snapshot.
        It does not establish a confirmed diagnosis or
        exclude other conditions.
      </p>
    </div>
  );
}
