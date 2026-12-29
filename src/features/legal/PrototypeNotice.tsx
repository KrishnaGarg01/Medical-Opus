import { GlyphArrowLeft } from "@/components/clinical/ClinicalIcons";

export function PrototypeNotice({ kind }: { kind: "terms" | "privacy" }) {
  const isTerms = kind === "terms";

  return (
    <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-10">
      <a
        href="#dashboard"
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-clinical-action hover:underline underline-offset-4"
      >
        <GlyphArrowLeft size={15} /> Back to dashboard
      </a>

      <article className="clinical-surface mt-4 p-6 text-sm leading-relaxed sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-clinical-action">
          Local academic prototype
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-clinical-ink">
          {isTerms ? "Prototype terms and intended use" : "Privacy and local data handling"}
        </h1>
        <p className="mt-2 text-clinical-ink-secondary">
          This document describes the actual runtime behavior of the Medical Opus local demonstration repository. It is not commercial legal advice.
        </p>

        {isTerms ? (
          <div className="mt-6 space-y-6 border-t border-clinical-rule pt-6">
            <section className="space-y-2">
              <h2 className="font-serif text-xl font-semibold">1. Educational and research scope only</h2>
              <p className="text-clinical-ink-secondary">
                Medical Opus is a B.Tech academic prototype exploring explainable decision-support interfaces for adult acute febrile illness. It is not a medical device, has not undergone clinical validation, and must not be used for diagnosis, triage, treatment decisions, or patient care.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-serif text-xl font-semibold">2. Synthetic data requirement</h2>
              <p className="text-clinical-ink-secondary">
                Only invented, fictional inputs may be entered. Do not enter real patient names, contact details, government identifiers, medical record numbers, or protected health information.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-serif text-xl font-semibold">3. Draft knowledge and fictional simulator</h2>
              <p className="text-clinical-ink-secondary">
                The Clinical Knowledge Library is read-only draft reference material with clinical assessment disabled. The synthetic encounter engine evaluates fictional placeholder rules only, and the Rule Validation Laboratory runs bundled software fixtures only.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-serif text-xl font-semibold">4. Local execution and no warranty</h2>
              <p className="text-clinical-ink-secondary">
                The prototype runs locally without user authentication or network access controls. Do not expose the local FastAPI or Vite servers over a public network. The software is provided as an academic demonstration without warranty of accuracy, availability, or clinical fitness.
              </p>
            </section>
          </div>
        ) : (
          <div className="mt-6 space-y-6 border-t border-clinical-rule pt-6">
            <section className="space-y-2">
              <h2 className="font-serif text-xl font-semibold">1. Where data is stored</h2>
              <p className="text-clinical-ink-secondary">
                Synthetic encounters, assessment revisions, command audits, and educational intake records are stored locally on your machine in SQLite at{" "}
                <code className="rounded-sm bg-clinical-sunken px-1.5 py-0.5 font-mono text-xs text-clinical-ink">
                  backend/data/medical_opus.sqlite3
                </code>{" "}
                (or at the path set in{" "}
                <code className="rounded-sm bg-clinical-sunken px-1.5 py-0.5 font-mono text-xs text-clinical-ink">
                  MEDICAL_OPUS_DB_PATH
                </code>
                ). The Rule Validation Laboratory and development UI scenarios do not persist data.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-serif text-xl font-semibold">2. No accounts, cookies, or telemetry</h2>
              <p className="text-clinical-ink-secondary">
                This application does not include user accounts, login credentials, advertising cookies, analytics scripts, or automatic external reporting. Requests go solely between the local frontend and the local FastAPI loopback API.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-serif text-xl font-semibold">3. External source links</h2>
              <p className="text-clinical-ink-secondary">
                Reference links in the Clinical Knowledge Library, intake review, and evidence panels point to third-party public health publishers. Opening an external link leaves this local app and is subject to that publisher&apos;s own privacy policy.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-serif text-xl font-semibold">4. Deleting saved local data</h2>
              <p className="text-clinical-ink-secondary">
                Stop the local servers and delete the SQLite database file (and any matching <code className="font-mono text-xs">-wal</code> or <code className="font-mono text-xs">-shm</code> journal files) to remove all stored synthetic records. Startup creates a fresh empty database automatically.
              </p>
            </section>
          </div>
        )}
      </article>
    </main>
  );
}
