
import type { ReactNode } from "react";
import { DifferentialList } from "@/features/differential/DifferentialList";
import { CaseRecord } from "@/features/case-record/CaseRecord";
import { PatientHeader } from "./PatientHeader";
import { NextQuestion } from "@/features/interview/NextQuestion";
import { DangerSignStrip } from "@/features/danger-signs/DangerSignStrip";
import type { AssessmentSnapshot, EncounterCommand } from "@/contracts/assessment";

interface EncounterWorkspaceProps {
  snapshot: AssessmentSnapshot;
  onCommand?: (command: EncounterCommand) => Promise<void>;
  commandBusy?: boolean;
}

interface WorkspaceColumnProps {
  id: string;
  title: string;
  badge?: string;
  children: ReactNode;
}

function WorkspaceColumn({
  id,
  title,
  badge,
  children,
}: WorkspaceColumnProps) {
  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="flex min-w-0 flex-col bg-clinical-paper"
    >
      <header className="flex items-center justify-between gap-2 border-b border-clinical-rule bg-clinical-sunken/40 px-5 py-3.5">
        <h2
          id={`${id}-heading`}
          className="text-xs font-semibold uppercase tracking-wider text-clinical-ink"
        >
          {title}
        </h2>
        {badge && (
          <span className="clinical-numeric rounded-sm border border-clinical-rule bg-clinical-paper px-2 py-0.5 text-[0.6875rem] font-semibold text-clinical-ink-secondary">
            {badge}
          </span>
        )}
      </header>

      <div className="flex-1 p-5">{children}</div>
    </section>
  );
}


export function EncounterWorkspace({
  snapshot,
  onCommand,
  commandBusy,
}: EncounterWorkspaceProps) {
  const {
  patient,
  vitals,
  provenance,
  screening,
  differentialGate,
  interview,
  revision,
  encounterId,
} = snapshot;


  return (
    <div className="flex flex-1 flex-col bg-clinical-sheet text-clinical-ink">
      <h1 className="sr-only">{onCommand ? "Synthetic encounter workspace" : "Development scenarios"}</h1>
      {/* Persistent prototype notice */}

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-clinical-rule bg-clinical-sunken px-5 py-2 text-xs font-medium text-clinical-ink-secondary">
        <span>
          {snapshot.dataOrigin === "sample"
            ? "Synthetic data only"
            : "Engine-generated data"}
          {" · "}Not for clinical use
        </span>

        <span className="capitalize">
          Knowledge review:{" "}
          <strong className="font-semibold text-clinical-ink">
            {provenance.reviewStatus.replaceAll("_", " ")}
          </strong>
        </span>
      </div>

      {/* Patient context and vital signs */}

<PatientHeader
  patient={patient}
  vitals={vitals}
  encounterId={encounterId}
/>

      {/* Danger-sign screening */}

<DangerSignStrip
  screening={screening}
  differentialGate={differentialGate}
  interview={interview}
/>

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
          badge={`${snapshot.recordedFindings.length} recorded`}
        >
          <CaseRecord snapshot={snapshot} />
        </WorkspaceColumn>

        <WorkspaceColumn
          id="current-question"
          title="Current question"
          badge={interview.state === "question_pending" ? "Pending" : undefined}
        >
          <NextQuestion snapshot={snapshot} onCommand={onCommand} commandBusy={commandBusy} />
        </WorkspaceColumn>

        <WorkspaceColumn
          id="clinical-assessment"
          title="Synthetic assessment"
          badge={`${snapshot.conditions.length} evaluated · ${snapshot.notAssessed.length} unassessed`}
        >
          <DifferentialList snapshot={snapshot} />

          <p className="mt-6 border-t border-clinical-rule pt-4 text-xs text-clinical-ink-secondary">
            {snapshot.otherCausesNotice}
          </p>
        </WorkspaceColumn>
      </main>

      {/* Assessment provenance */}

      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-clinical-rule bg-clinical-sunken px-5 py-3 text-xs text-clinical-ink-secondary">
        <span className="font-mono">
          Knowledge release: {provenance.knowledgeReleaseId}
        </span>

        <span className="font-mono">
          Engine: {provenance.engineVersion}
        </span>

        <span className="font-mono">
          Contract: {snapshot.contractVersion}
        </span>

        <span className="clinical-numeric rounded bg-clinical-paper px-2 py-0.5 font-mono font-medium text-clinical-ink border border-clinical-rule">
          Revision: {revision}
        </span>
      </footer>
    </div>
  );
}
