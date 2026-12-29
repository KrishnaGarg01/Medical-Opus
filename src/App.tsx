
import { PatientIntake } from "@/features/intake/PatientIntake";
import { UserRoundPlus, BookOpen, ClipboardList, FolderOpen, LayoutDashboard, LibraryBig, FlaskConical } from "lucide-react";
import { EncounterIndex } from "@/features/encounter/EncounterIndex";
import { lazy, Suspense, useEffect, useState } from "react";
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

const RuleLab = import.meta.env.DEV ? lazy(() => import("@/features/RuleLab")) : null;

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

        {RuleLab && <a href="#fixtures/lab" className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-clinical-control bg-clinical-paper px-3 text-sm font-semibold text-clinical-action">
          <FlaskConical size={16} /> Rule Validation Laboratory
        </a>}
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

const sections = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["intake", "Patient intake", UserRoundPlus],
  ["workspace", "Synthetic workspace", ClipboardList],
  ["saved", "Saved encounters", FolderOpen],
  ["library", "Clinical Knowledge Library", BookOpen],
  ["fixtures", "Development scenarios", FlaskConical],
] as const;

function App() {
  const [hash, setHash] = useState(location.hash);
  const [page, id] = hash.slice(1).split("/");
  const [section, title] = sections.find(([key]) => key === page) ?? sections[0];
  const [lastId, setLastId] = useState(section === "workspace" ? id : undefined);

  useEffect(() => {
    function navigate() {
      setHash(location.hash);
      const [, encounterId] = location.hash.match(/^#workspace\/([^/]+)/) ?? [];
      if (encounterId) setLastId(encounterId);
      document.getElementById("content")?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);

  useEffect(() => {
    document.title = title + " | Medical Opus";
  }, [title]);

  return (
    <div className="min-h-dvh bg-clinical-sheet text-clinical-ink">
      <a href="#content" onClick={event => {
        event.preventDefault();
        document.getElementById("content")?.focus();
      }} className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip navigation</a>
      <header className="border-b border-clinical-rule bg-clinical-paper">
        <div className="bg-clinical-ink text-white">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-5 gap-y-1 px-5 py-3">
            <a href="#dashboard" className="flex items-center gap-2 font-serif text-2xl font-semibold tracking-tight focus-visible:outline-white">
              <LibraryBig size={23} aria-hidden /> Medical Opus
            </a>
            <p className="text-xs">Local academic prototype &middot; Synthetic data only &middot; Clinical assessment disabled</p>
          </div>
        </div>
        <nav aria-label="Main" className="mx-auto grid max-w-[1600px] grid-cols-2 px-3 sm:flex sm:flex-wrap sm:gap-x-2">
          {sections.map(([key, label, Icon]) => (
            <a key={key} href={"#" + key + (key === "workspace" && lastId ? "/" + lastId : "")}
              aria-current={section === key ? "page" : undefined}
              className="flex min-h-11 items-center gap-2 border-b-2 border-transparent px-2 py-2 text-sm font-medium text-clinical-ink-secondary hover:bg-clinical-sheet aria-[current=page]:border-clinical-action aria-[current=page]:text-clinical-action sm:px-3 sm:py-3">
              <Icon size={16} className="shrink-0" aria-hidden />{label}
            </a>
          ))}
        </nav>
      </header>
      <div id="content" tabIndex={-1} className="outline-none">
        {section === "workspace" ? <LiveEncounter key={id} encounterId={id} />
          : section === "intake" ? <PatientIntake key={id} id={id} />
          : section === "library" ? <KnowledgeLibrary />
          : section === "fixtures" && id === "lab" && RuleLab
            ? <Suspense fallback={<p role="status">Loading laboratory...</p>}><RuleLab /></Suspense>
          : section === "fixtures" ? <FixtureApp />
          : <EncounterIndex key={section} dashboard={section === "dashboard"} />}
      </div>
    </div>
  );
}

export default App;
