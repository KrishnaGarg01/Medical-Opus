
import { useState } from "react";

import { EncounterWorkspace } from "@/features/encounter/EncounterWorkspace";

import { notScreened } from "@/fixtures/notScreened";
import { inProgress } from "@/fixtures/inProgress";
import { dangerSign } from "@/fixtures/dangerSign";

import type { AssessmentSnapshot } from "@/contracts/assessment";

const scenarios = {
  notScreened: {
    label: "Not screened",
    snapshot: notScreened,
  },
  inProgress: {
    label: "Interview in progress",
    snapshot: inProgress,
  },
  dangerSign: {
    label: "Danger sign identified",
    snapshot: dangerSign,
  },
} satisfies Record<
  string,
  {
    label: string;
    snapshot: AssessmentSnapshot;
  }
>;

type ScenarioId = keyof typeof scenarios;

const scenarioIds = Object.keys(scenarios) as ScenarioId[];

function App() {
  const [activeScenario, setActiveScenario] =
    useState<ScenarioId>("notScreened");

  const snapshot = scenarios[activeScenario].snapshot;

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Prototype-only fixture controls */}

      <section
        aria-label="Development scenario controls"
        className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-clinical-rule bg-clinical-sunken px-5 py-3"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider">
            Development controls
          </p>

          <p className="text-xs text-clinical-ink-secondary">
            Synthetic assessment scenarios
          </p>
        </div>

        <div
          role="group"
          aria-label="Select assessment scenario"
          className="flex flex-wrap gap-2"
        >
          {scenarioIds.map((scenarioId) => {
            const isActive =
              activeScenario === scenarioId;

            return (
              <button
                key={scenarioId}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  setActiveScenario(scenarioId)
                }
                className={
                  isActive
                    ? "min-h-10 rounded-sm border border-clinical-action bg-clinical-action px-3 py-2 text-xs font-medium text-white"
                    : "min-h-10 rounded-sm border border-clinical-control bg-clinical-paper px-3 py-2 text-xs font-medium text-clinical-ink hover:bg-clinical-selected"
                }
              >
                {scenarios[scenarioId].label}
              </button>
            );
          })}
        </div>

        <span
          aria-live="polite"
          className="ml-auto text-xs text-clinical-ink-secondary"
        >
          Active scenario:{" "}
          {scenarios[activeScenario].label}
        </span>
      </section>

      {/* Assessment workspace */}

      <EncounterWorkspace
        key={activeScenario}
        snapshot={snapshot}
      />
    </div>
  );
}

export default App;
