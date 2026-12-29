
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
        >
          <CaseRecord snapshot={snapshot} />
        </WorkspaceColumn>

        <WorkspaceColumn
          id="current-question"
          title="Current question"
        >
          <NextQuestion snapshot={snapshot} onCommand={onCommand} commandBusy={commandBusy} />
        </WorkspaceColumn>

        <WorkspaceColumn
          id="clinical-assessment"
          title="Clinical assessment"
        >
          <DifferentialList snapshot={snapshot} />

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
