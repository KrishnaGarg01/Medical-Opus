
import type { ReactNode } from "react";
import type { AssessmentSnapshot } from "@/contracts/assessment";

interface EncounterWorkspaceProps {
  snapshot: AssessmentSnapshot;
}

interface WorkspaceColumnProps {
  id: string;
  title: string;
  children: ReactNode;
}

function WorkspaceColumn({
  id,
  title,
  children,
}: WorkspaceColumnProps) {
  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="min-w-0 bg-clinical-paper"
    >
      <header className="border-b border-clinical-rule px-5 py-4">
        <h2
          id={`${id}-heading`}
          className="text-[0.9375rem] font-semibold"
        >
          {title}
        </h2>
      </header>

      <div className="p-5">{children}</div>
    </section>
  );
}

function ComponentPlaceholder({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <p className="text-sm leading-relaxed text-clinical-ink-muted">
      {children}
    </p>
  );
}

export function EncounterWorkspace({
  snapshot,
}: EncounterWorkspaceProps) {
  const {
    patient,
    provenance,
    screening,
    differentialGate,
    revision,
    encounterId,
  } = snapshot;

  const dangerPresent =
    screening.applicability === "applied" &&
    screening.outcome === "danger_sign_present";

  const presentSigns =
    screening.applicability === "applied"
      ? screening.signs.filter(
          (sign) => sign.state === "present",
        )
      : [];

  const screeningTitle =
    screening.applicability === "not_applied"
      ? "Danger-sign screening not performed"
      : dangerPresent
        ? "Danger sign identified"
        : "Danger-sign screening";

  return (
    <div className="flex min-h-dvh flex-col bg-clinical-sheet text-clinical-ink">
      {/* Application identity */}

      <header className="flex flex-wrap items-center justify-between gap-3 bg-clinical-ink px-5 py-3 text-white">
        <div className="flex items-baseline gap-3">
          <h1 className="text-lg font-semibold tracking-tight">
            Medical Opus
          </h1>

          <span className="text-xs">
            Encounter workspace
          </span>
        </div>

        <span className="text-xs font-medium">
          Development prototype
        </span>
      </header>

      {/* Persistent prototype notice */}

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-clinical-rule bg-clinical-sunken px-5 py-2 text-xs font-medium">
        <span>
          {snapshot.dataOrigin === "sample"
            ? "Synthetic data only"
            : "Engine-generated data"}
          {" · "}Not for clinical use
        </span>

        <span>
          Knowledge review:{" "}
          {provenance.reviewStatus.replaceAll("_", " ")}
        </span>
      </div>

      {/* Temporary patient context */}

      <section
        aria-labelledby="patient-context-heading"
        className="border-b border-clinical-rule bg-clinical-paper px-5 py-4"
      >
        <h2
          id="patient-context-heading"
          className="mb-3 text-xs font-medium uppercase tracking-wider text-clinical-ink-muted"
        >
          Patient context
        </h2>

        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          <div>
            <dt className="text-xs text-clinical-ink-muted">
              Patient reference
            </dt>
            <dd className="font-semibold">
              {patient.patientRef}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-clinical-ink-muted">
              Age
            </dt>
            <dd className="clinical-numeric font-medium">
              {patient.ageYears} years
            </dd>
          </div>

          <div>
            <dt className="text-xs text-clinical-ink-muted">
              Sex
            </dt>
            <dd className="font-medium">
              {patient.sex.replaceAll("_", " ")}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-clinical-ink-muted">
              Encounter
            </dt>
            <dd className="font-medium">
              {encounterId}
            </dd>
          </div>
        </dl>
      </section>

      {/* Temporary safety band */}

      <section
        aria-labelledby="screening-heading"
        className={
          dangerPresent
            ? "border-b border-clinical-alarm-deep bg-clinical-alarm px-5 py-4 text-white"
            : "border-b border-clinical-rule bg-clinical-sunken px-5 py-4"
        }
      >
        <h2
          id="screening-heading"
          className="font-semibold"
        >
          {screeningTitle}
        </h2>

        <p className="mt-1 text-sm">
          {screening.message}
        </p>

        {dangerPresent && (
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {presentSigns.map((sign) => (
              <li key={sign.findingId}>
                {sign.label}
              </li>
            ))}
          </ul>
        )}

        {screening.applicability === "applied" &&
          screening.outcome === "none_identified" && (
            <p className="mt-1 text-sm">
              This does not exclude other danger signs
              or emergencies.
            </p>
          )}

        {differentialGate.state === "paused" && (
          <p className="mt-2 text-sm font-semibold">
            {differentialGate.message}
          </p>
        )}
      </section>

      {/* Three-column encounter workspace */}

      <main
        className="
          grid flex-1 grid-cols-1 gap-px
          bg-clinical-rule
          min-[1280px]:grid-cols-[minmax(0,21fr)_minmax(0,32fr)_minmax(0,47fr)]
        "
      >
        <WorkspaceColumn
          id="case-record"
          title="Case record"
        >
          <ComponentPlaceholder>
            Recorded clinical findings and observations
            will appear here.
          </ComponentPlaceholder>
        </WorkspaceColumn>

        <WorkspaceColumn
          id="current-question"
          title="Current question"
        >
          <ComponentPlaceholder>
            The adaptive clinical interview will be
            implemented here.
          </ComponentPlaceholder>
        </WorkspaceColumn>

        <WorkspaceColumn
          id="clinical-assessment"
          title="Clinical assessment"
        >
          <ComponentPlaceholder>
            Conditions, supporting evidence,
            contradicting evidence and missing
            information will appear here.
          </ComponentPlaceholder>

          <p className="mt-6 border-t border-clinical-rule pt-4 text-xs text-clinical-ink-secondary">
            {snapshot.otherCausesNotice}
          </p>
        </WorkspaceColumn>
      </main>

      {/* Assessment provenance */}

      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-clinical-rule bg-clinical-sunken px-5 py-3 text-xs text-clinical-ink-secondary">
        <span>
          Knowledge release: {provenance.knowledgeReleaseId}
        </span>

        <span>
          Engine: {provenance.engineVersion}
        </span>

        <span>
          Contract: {snapshot.contractVersion}
        </span>

        <span className="clinical-numeric">
          Revision: {revision}
        </span>
      </footer>
    </div>
  );
}
