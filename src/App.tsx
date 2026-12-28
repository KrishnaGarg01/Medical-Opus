
import {
  FindingStateMark,
  type ClinicalMarkState,
} from "@/components/clinical/FindingStateMark";

const states: ClinicalMarkState[] = [
  "present",
  "absent",
  "unknown",
  "not_assessed",
  "not_applicable",
  "measured",
];

function App() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="mb-8 border-b border-clinical-rule pb-6">
        <p className="mb-2 text-xs font-medium uppercase tracking-widest text-clinical-ink-muted">
          Medical Opus / Design system
        </p>

        <h1 className="text-3xl font-semibold">
          Clinical state markers
        </h1>

        <p className="mt-3 clinical-note">
          A consistent visual vocabulary for recorded clinical
          findings, measurements and missing information.
        </p>

        <p className="mt-4 text-xs text-clinical-ink-secondary">
          Development preview — synthetic data only.
          Not for clinical use.
        </p>
      </header>

      <section className="border border-clinical-rule bg-clinical-paper">
        <div className="border-b border-clinical-rule px-5 py-4">
          <h2 className="text-base font-semibold">
            Finding states
          </h2>
        </div>

        {states.map((state) => (
          <div
            key={state}
            className="grid grid-cols-2 items-center gap-4 border-b border-clinical-rule px-5 py-4 last:border-b-0 sm:grid-cols-4"
          >
            <FindingStateMark state={state} />

            <FindingStateMark state={state} size="sm" />

            <FindingStateMark state={state} size="lg" />

            <FindingStateMark
              state={state}
              showLabel={false}
            />
          </div>
        ))}
      </section>

      <footer className="mt-6 text-xs text-clinical-ink-muted">
        Assessment contract v1.3 · Component preview
      </footer>
    </main>
  );
}

export default App;
