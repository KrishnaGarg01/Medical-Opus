
import { useState } from "react";
import { KnowledgeLibrary } from "@/features/knowledge/KnowledgeLibrary";
import { LiveEncounter } from "@/features/encounter/LiveEncounter";

import type { AssessmentSnapshot } from "@/contracts/assessment";

import { EncounterWorkspace } from "@/features/encounter/EncounterWorkspace";

import { notScreened } from "@/fixtures/notScreened";
import { inProgress } from "@/fixtures/inProgress";
import { dangerSign } from "@/fixtures/dangerSign";

import {
  screeningIncomplete,
  screeningUndetermined,
  screeningOutsidePopulation,
  screeningPopulationUndetermined,
  screeningNoRuleSet,
  screeningDoctorResumed,
} from "@/fixtures/screeningVariants";

import {
  interviewNumericQuestion,
  interviewPaused,
  interviewCompleted,
  interviewUnavailable,
  interviewBlockedDifferential,
} from "@/fixtures/interviewVariants";

import {
  differentialNeedsInformation,
  differentialMixedEvidence,
  differentialEvidenceOverflow,
  differentialMissingSources,
  differentialBlockedResults,
  differentialOutsideScopeResults,
} from "@/fixtures/differentialVariants";

interface DevelopmentScenario {
  id: string;
  label: string;
  snapshot: AssessmentSnapshot;
}

interface ScenarioGroup {
  label: string;
  scenarios: DevelopmentScenario[];
}

const scenarioGroups: ScenarioGroup[] = [
  {
    label: "Core assessment scenarios",
    scenarios: [
      {
        id: "not-screened",
        label: "Not screened",
        snapshot: notScreened,
      },
      {
        id: "in-progress",
        label: "Interview in progress",
        snapshot: inProgress,
      },
      {
        id: "danger-sign",
        label: "Danger sign identified",
        snapshot: dangerSign,
      },
    ],
  },
  {
    label: "Screening safety scenarios",
    scenarios: [
      {
        id: "screening-incomplete",
        label: "Screening incomplete",
        snapshot: screeningIncomplete,
      },
      {
        id: "screening-undetermined",
        label: "Screening outcome undetermined",
        snapshot: screeningUndetermined,
      },
      {
        id: "outside-population",
        label: "Outside screening population",
        snapshot: screeningOutsidePopulation,
      },
      {
        id: "population-undetermined",
        label: "Screening population undetermined",
        snapshot: screeningPopulationUndetermined,
      },
      {
        id: "no-rule-set",
        label: "No screening rule set available",
        snapshot: screeningNoRuleSet,
      },
      {
        id: "doctor-resumed",
        label: "Doctor resumed assessment",
        snapshot: screeningDoctorResumed,
      },
    ],
  },
  {
    label: "Interview interaction scenarios",
    scenarios: [
      {
        id: "interview-numeric",
        label: "Numeric question",
        snapshot: interviewNumericQuestion,
      },
      {
        id: "interview-paused",
        label: "Interview paused",
        snapshot: interviewPaused,
      },
      {
        id: "interview-completed",
        label: "No further questions",
        snapshot: interviewCompleted,
      },
      {
        id: "interview-unavailable",
        label: "Interview unavailable",
        snapshot: interviewUnavailable,
      },
      {
        id: "interview-blocked",
        label: "Blocked differential question (defensive test)",
        snapshot: interviewBlockedDifferential,
      },
    ],
  },
  {
    label: "Differential assessment scenarios",
    scenarios: [
      {
        id: "differential-needs-information",
        label: "Needs information",
        snapshot: differentialNeedsInformation,
      },
      {
        id: "differential-mixed-evidence",
        label: "Mixed evidence",
        snapshot: differentialMixedEvidence,
      },
      {
        id: "differential-evidence-overflow",
        label: "Evidence overflow",
        snapshot: differentialEvidenceOverflow,
      },
      {
        id: "differential-missing-sources",
        label: "Missing source references",
        snapshot: differentialMissingSources,
      },
      {
        id: "differential-blocked-results",
        label: "Blocked assessment results (defensive test)",
        snapshot: differentialBlockedResults,
      },
      {
        id: "differential-outside-scope",
        label: "Outside-scope results (defensive test)",
        snapshot: differentialOutsideScopeResults,
      },
    ],
  },
];

const scenarios = scenarioGroups.flatMap(
  (group) => group.scenarios,
);

function FixtureApp() {
  const [scenarioId, setScenarioId] =
    useState("not-screened");

  const activeScenario =
    scenarios.find(
      (scenario) => scenario.id === scenarioId,
    ) ?? scenarios[0]!;

  return (
    <div className="min-h-screen bg-clinical-sheet">
      {/* Development-only scenario controls */}

      <section
        aria-label="Development scenario controls"
        className="flex flex-wrap items-center justify-between gap-4 border-b border-clinical-rule bg-clinical-sunken px-5 py-3"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider">
            Development controls
          </p>

          <p className="text-xs text-clinical-ink-secondary">
            Synthetic assessment scenarios
          </p>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <label
            htmlFor="development-scenario"
            className="text-sm font-medium"
          >
            Test scenario
          </label>

          <select
            id="development-scenario"
            value={activeScenario.id}
            onChange={(event) =>
              setScenarioId(event.target.value)
            }
            className="min-h-11 w-full max-w-full rounded-sm border border-clinical-control bg-clinical-paper px-3 py-2 text-sm font-medium text-clinical-ink sm:w-80"
          >
            {scenarioGroups.map((group) => (
              <optgroup
                key={group.label}
                label={group.label}
              >
                {group.scenarios.map((scenario) => (
                  <option
                    key={scenario.id}
                    value={scenario.id}
                  >
                    {scenario.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <p className="text-xs text-clinical-ink-secondary">
          {scenarios.length} synthetic scenarios available
        </p>
      </section>

      <EncounterWorkspace
        key={activeScenario.id}
        snapshot={activeScenario.snapshot}
      />
    </div>
  );
}

function App() {
  const [mode, setMode] = useState<"connected" | "fixtures" | "library">("connected");
  const modeClass = (selected: boolean) =>
    `min-h-10 rounded-sm px-4 py-2 text-sm font-medium ${selected
      ? "bg-clinical-action text-white"
      : "border border-clinical-control bg-clinical-paper text-clinical-ink"}`;
  return (
    <div>
      <nav aria-label="Prototype mode" className="flex flex-wrap items-center gap-2 border-b border-clinical-rule bg-clinical-sunken px-5 py-2">
        <button type="button" aria-pressed={mode === "connected"} className={modeClass(mode === "connected")} onClick={() => setMode("connected")}>Connected demo</button>
        <button type="button" aria-pressed={mode === "fixtures"} className={modeClass(mode === "fixtures")} onClick={() => setMode("fixtures")}>UI test scenarios (20)</button>
        <button type="button" aria-pressed={mode === "library"} className={modeClass(mode === "library")} onClick={() => setMode("library")}>Clinical Knowledge Library</button>
        <span className="ml-auto text-xs text-clinical-ink-secondary">Synthetic data only · Not for clinical use</span>
      </nav>
      {mode === "connected" ? <LiveEncounter /> : mode === "library" ? <KnowledgeLibrary /> : <FixtureApp />}
    </div>
  );
}

export default App;
