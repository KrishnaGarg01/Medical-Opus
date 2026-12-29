import { useEffect, useRef, useState } from "react";
import { GlyphArrowLeft, GlyphPrint } from "@/components/clinical/ClinicalIcons";
import type { Citation, Intake, IntakeReview, State } from "./types";
import { categories, historyFields, historyKeys, stamp, states } from "./display";

const title = "mb-3 font-serif text-xl font-semibold tracking-tight";
const section = "mt-6 border-t border-clinical-rule pt-5";
const button = "inline-flex min-h-10 items-center gap-2 rounded-sm border border-clinical-control bg-clinical-paper px-3.5 text-sm font-semibold text-clinical-action hover:border-clinical-action hover:bg-clinical-selected";

function Answer({ value }: { value: State }) {
  const tone = value === "unknown"
    ? "border-clinical-unsure/30 bg-clinical-unsure-tint text-clinical-unsure"
    : value === "not_assessed"
      ? "border-dashed border-clinical-control/60 bg-clinical-sheet text-clinical-ink-muted"
      : "border-clinical-action/25 bg-clinical-selected text-clinical-action";
  return <span className={"inline-flex rounded-sm border px-2 py-0.5 text-xs font-semibold print:border-0 print:bg-transparent print:p-0 print:text-black " + tone}>{states[value]}</span>;
}

export function IntakeSummaryView({ record, review, back }: {
  record: Intake; review: IntakeReview; back: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  const [active, setActive] = useState(review.packs[0]?.conditionId);
  const { profile, observations, questions } = record;
  const pending = record.selection.pendingIds.length;
  const unknown = Object.values(observations).filter(answer => answer === "unknown").length;
  const sources = new Map<string, Citation>();
  for (const pack of review.packs) {
    for (const note of pack.context ?? []) sources.set(note.reference.sourceId, note.reference);
    for (const item of pack.observations) {
      for (const ref of item.references) sources.set(ref.sourceId, ref);
    }
  }
  const ids = [...sources.keys()];

  return <article className="intake-report clinical-surface p-5 text-sm leading-relaxed sm:p-8">
    <div className="mb-5 flex flex-wrap justify-between gap-2 print:hidden">
      <button className={button} onClick={back}><GlyphArrowLeft size={15} /> Back to intake</button>
      <button className="inline-flex min-h-10 items-center gap-2 rounded-sm bg-clinical-action px-4 text-sm font-semibold text-clinical-paper hover:bg-clinical-action-hover" onClick={() => window.print()}><GlyphPrint size={15} /> Print summary</button>
    </div>
    <h2 className="font-serif text-3xl font-semibold tracking-tight" tabIndex={-1} ref={heading}>Assessment review</h2>
    <p className="mt-1 font-mono text-xs text-clinical-ink-secondary">Medical Opus &middot; Fictional educational record &middot; {record.patientRef} &middot; Revision {record.revision}</p>
    <aside className="mt-4 rounded-sm border border-clinical-action/35 bg-clinical-sheet p-4">
      <strong>Clinical assessment disabled. All conditions remain unassessed.</strong>
      <p>References document why observations were collected. A Yes or No answer neither supports nor contradicts a diagnosis here. This draft interview provides no triage, treatment advice or clinical clearance.</p>
    </aside>
    <section className={section}>
      <h3 className={title + " break-words"}>{profile.displayName}</h3>
      <p>{profile.age} years &middot; Sex: {profile.sex.replace("_", " ")} &middot; Fever duration: {profile.feverDays === null ? "Unknown" : profile.feverDays + " days"}</p>
      <p className="mt-2 break-words"><strong>Presenting complaint</strong> &middot; {profile.complaint}</p>
      <h4 className="mt-4 font-semibold">Medical history</h4>
      <dl className="grid gap-x-6 sm:grid-cols-2">{historyKeys.map(k =>
        <div key={k} className="flex flex-wrap justify-between gap-1 border-b border-clinical-rule py-2">
          <dt>{historyFields[k]}</dt><dd><Answer value={profile.medicalHistory[k]} /></dd>
        </div>)}</dl>
    </section>
    <section className={section}>
      <h3 className={title}>Observation record</h3>
      <p>{questions.length - pending} recorded (including {unknown} unknown) &middot; {pending} not yet assessed</p>
      {Object.entries(categories).map(([category, label]) => (
        <div key={category} className="mt-4">
          <h4 className="border-b border-clinical-control pb-1 font-semibold">{label}</h4>
          <dl className="grid gap-x-6 sm:grid-cols-2">{questions.filter(q => q.category === category).map(q =>
            <div key={q.id} className="flex flex-wrap justify-between gap-1 border-b border-clinical-rule py-2">
              <dt>{q.label}</dt><dd><Answer value={observations[q.id]!} /></dd>
            </div>)}</dl>
        </div>
      ))}
    </section>
    <section className={section}>
      <h3 className={title}>Evidence mapping</h3>
      <p>Pack order follows the catalogue for {record.releaseId}. A shared answer can appear in several packs. Each entry retains its original source.</p>
      {review.unavailableOrigins > 0 && <p role="alert">Unresolved source mappings: {review.unavailableOrigins}. No replacement release was assumed.</p>}
      <nav aria-label="Evidence by condition" className="my-4 flex flex-wrap gap-1.5 print:hidden">
        {review.packs.map(p => <button key={p.conditionId} aria-pressed={p.conditionId === active}
          onClick={() => setActive(p.conditionId)}
          className="inline-flex min-h-10 items-center gap-2 rounded-sm border border-clinical-rule bg-clinical-paper px-3 text-left text-xs font-semibold hover:border-clinical-action hover:bg-clinical-sheet aria-pressed:border-clinical-action aria-pressed:bg-clinical-action aria-pressed:text-clinical-paper">
          <span>{p.label}</span>
          <span className="clinical-numeric opacity-75">{p.observations.length}</span>
        </button>)}
      </nav>
      {review.packs.map(p => <section key={p.conditionId} className={active === p.conditionId ? "mt-4" : "mt-4 hidden print:block"}>
        <h4 className="font-serif text-lg font-semibold">{p.label} &middot; v{p.packVersion}</h4>
        <p className="mb-2 font-medium capitalize">{p.reviewStatus.replaceAll("_", " ")} &middot; Clinically unassessed</p>
        {!!p.context?.length && <aside className="my-3 bg-clinical-sheet p-3 text-xs">
          <strong>Pack context</strong>
          {p.context.map(({ explanation, reference }, i) => <p className="mt-1" key={i}>
            {explanation} <a href={reference.url} target="_blank" rel="noreferrer" className="text-clinical-action underline">
              [{ids.indexOf(reference.sourceId) + 1}] {reference.publisher} &middot; {reference.locator}
            </a>
          </p>)}
        </aside>}
        <ul>{p.observations.map(item => <li key={item.questionId} className="grid gap-2 border-t border-clinical-rule py-3 sm:grid-cols-[2fr_1fr_3fr]">
          <span>{item.label}</span><Answer value={item.state} />
          <div className="space-y-1">{item.references.map((ref, i) => <a key={i} className="block text-xs text-clinical-action underline underline-offset-2"
            href={ref.url} target="_blank" rel="noreferrer">[{ids.indexOf(ref.sourceId) + 1}] {ref.publisher} &middot; {ref.locator}</a>)}</div>
        </li>)}</ul>
      </section>)}
    </section>
    <section className={section}>
      <h3 className={title}>Source references</h3>
      <ol className="ml-5 list-decimal space-y-2">{[...sources.values()].map(ref =>
        <li key={ref.sourceId}>{ref.publisher} &middot; <a href={ref.url} target="_blank" rel="noreferrer" className="text-clinical-action underline">{ref.title}</a>
          <span className="hidden break-all print:block">{ref.url}</span></li>)}</ol>
    </section>
    <section className={section}>
      <h3 className={title}>Intake audit history</h3>
      <ol>{record.history.map(h => <li className="grid gap-1 border-t border-clinical-rule py-2 sm:grid-cols-[1fr_2fr]" key={h.revision}>
        <span>Rev {h.revision} &middot; {stamp(h.recordedAt)}</span>
        <div>{h.revision === 1 && <p>Fictional profile registered</p>}
          {Object.entries(h.changes).map(([key, value]) => <p key={key}>{questions.find(q => q.id === key)?.label} &middot; {states[value]}</p>)}
        </div>
      </li>)}</ol>
    </section>
  </article>;
}
