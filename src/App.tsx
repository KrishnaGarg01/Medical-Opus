
import { PatientIntake } from "@/features/intake/PatientIntake";
import { EncounterIndex } from "@/features/encounter/EncounterIndex";
import { lazy, Suspense, useEffect, useState } from "react";
import { KnowledgeLibrary } from "@/features/knowledge/KnowledgeLibrary";
import { LiveEncounter } from "@/features/encounter/LiveEncounter";
import { PrototypeNotice } from "@/features/legal/PrototypeNotice";
import { RuleLabSkeleton } from "@/components/clinical/Skeleton";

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
        className="border-b border-clinical-rule bg-clinical-sunken"
      >
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-5 py-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-clinical-ink">
              Development controls
            </p>
            <p className="text-xs text-clinical-ink-secondary">
              {scenarios.length} synthetic assessment scenarios
            </p>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <label
              htmlFor="development-scenario"
              className="text-xs font-semibold uppercase tracking-wide text-clinical-ink-secondary"
            >
              Test scenario
            </label>

            <select
              id="development-scenario"
              value={activeScenario.id}
              onChange={(event) =>
                setScenarioId(event.target.value)
              }
              className="min-h-10 w-full max-w-full rounded-sm border border-clinical-control bg-clinical-paper px-3 py-2 text-sm font-medium text-clinical-ink hover:border-clinical-action sm:w-80"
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

          {RuleLab && (
            <a
              href="#fixtures/lab"
              className="inline-flex min-h-10 items-center rounded-sm border border-clinical-control bg-clinical-paper px-3.5 text-sm font-semibold text-clinical-action hover:border-clinical-action hover:bg-clinical-selected"
            >
              Rule Validation Laboratory
            </a>
          )}
        </div>
      </section>

      <EncounterWorkspace
        key={activeScenario.id}
        snapshot={activeScenario.snapshot}
      />
    </div>
  );
}

const sections = [
  ["dashboard", "Dashboard"],
  ["intake", "Patient intake"],
  ["workspace", "Synthetic workspace"],
  ["saved", "Saved encounters"],
  ["library", "Clinical Knowledge Library"],
  ["fixtures", "Development scenarios"],
] as const;

const legalPages = {
  terms: "Prototype terms",
  privacy: "Privacy and local data",
} as const;

function App() {
  const [hash, setHash] = useState(location.hash);
  const [page, id] = hash.slice(1).split("/");
  const isLegal = page === "terms" || page === "privacy";
  const [section, navTitle] = sections.find(([key]) => key === page) ?? sections[0];
  const title = isLegal ? legalPages[page] : navTitle;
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
    <div className="flex min-h-dvh flex-col bg-clinical-sheet text-clinical-ink">
      <a href="#content" onClick={event => {
        event.preventDefault();
        document.getElementById("content")?.focus();
      }} className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-clinical-paper focus:p-3">Skip navigation</a>
      <header className="sticky top-0 z-30 border-b border-clinical-rule bg-clinical-paper">
        <div className="bg-clinical-ink text-clinical-paper">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-5 gap-y-2 px-5 py-2.5">
            <a href="#dashboard" className="flex items-center gap-2.5 font-serif text-xl font-semibold tracking-tight focus-visible:outline-clinical-paper sm:text-2xl">
              <img src="/opus.svg" alt="" width={26} height={26} className="size-[1.625rem] rounded-sm ring-1 ring-clinical-paper/25" />
              <span>Medical Opus</span>
            </a>
            <p className="rounded-sm border border-clinical-paper/25 px-2.5 py-1 text-[0.6875rem] font-medium uppercase tracking-wider text-clinical-paper/90">
              Local academic prototype &middot; Synthetic data only &middot; Assessment disabled
            </p>
          </div>
        </div>
        <nav aria-label="Main" className="mx-auto grid max-w-[1600px] grid-cols-2 px-3 sm:flex sm:flex-wrap sm:gap-x-1 sm:px-4">
          {sections.map(([key, label]) => (
            <a key={key} href={"#" + key + (key === "workspace" && lastId ? "/" + lastId : "")}
              aria-current={!isLegal && section === key ? "page" : undefined}
              className="flex min-h-11 items-center whitespace-nowrap border-b-2 border-transparent px-2.5 py-2 text-[0.8125rem] font-medium text-clinical-ink-secondary hover:bg-clinical-sheet hover:text-clinical-ink aria-[current=page]:border-clinical-action aria-[current=page]:bg-clinical-selected/50 aria-[current=page]:font-semibold aria-[current=page]:text-clinical-action sm:px-3.5 sm:py-2.5">
              {label}
            </a>
          ))}
        </nav>
      </header>
      <div id="content" tabIndex={-1} className="flex-1 outline-none">
        {isLegal ? <PrototypeNotice kind={page} />
          : section === "workspace" ? <LiveEncounter key={id} encounterId={id} />
          : section === "intake" ? <PatientIntake key={id} id={id} />
          : section === "library" ? <KnowledgeLibrary />
          : section === "fixtures" && id === "lab" && RuleLab
            ? <Suspense fallback={<RuleLabSkeleton />}><RuleLab /></Suspense>
          : section === "fixtures" ? <FixtureApp />
          : <EncounterIndex key={section} dashboard={section === "dashboard"} />}
      </div>
      <footer className="border-t border-clinical-rule bg-clinical-paper">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3 text-xs text-clinical-ink-secondary">
          <p>Medical Opus &middot; B.Tech academic prototype &middot; Local SQLite only, not for clinical use</p>
          <nav aria-label="Prototype notices" className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <a href="#terms" className="font-medium text-clinical-action hover:underline underline-offset-4">Prototype terms</a>
            <a href="#privacy" className="font-medium text-clinical-action hover:underline underline-offset-4">Privacy &amp; local data</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export default App;
