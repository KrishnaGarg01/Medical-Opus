import { useEffect, useState } from "react";
import { GlyphExternalLink, GlyphLock } from "@/components/clinical/ClinicalIcons";
import { KnowledgeSkeleton } from "@/components/clinical/Skeleton";
import { api, type ClinicalLibrary } from "@/lib/api/client";

const groups = [
  ["history", "Exposure history"],
  ["symptom", "Routine symptoms"],
  ["warning_sign", "Candidate warning signs"],
] as const;

export function KnowledgeLibrary() {
  const [data, setData] = useState<ClinicalLibrary>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    let active = true;
    api.knowledge().then(result => {
      if (active) setData(result);
    }).catch(err => {
      if (active) setError(err.message);
    });
    return () => { active = false; };
  }, [attempt]);

  if (error) return <div role="alert" className="p-8 text-sm">
    {error} <button className="underline" onClick={() => {
      setError("");
      setAttempt(n => n + 1);
    }}>Retry</button>
  </div>;
  if (!data) return <KnowledgeSkeleton />;

  const pack = data.packs[selected];
  if (!pack) return <p role="status" className="p-8">No knowledge packs available.</p>;
  const populated = data.packs.filter(item => item.findings.length > 0).length;
  const findings = data.packs.reduce((total, item) => total + item.findings.length, 0);
  const references = new Set(data.packs.flatMap(item =>
    item.sources.map(source => source.url ?? source.sourceId)
  )).size;
  const citation = ({ sourceId, locator }: { sourceId: string; locator: string }) => {
    const index = pack.sources.findIndex(s => s.sourceId === sourceId);
    return <a key={sourceId + locator} href={"#source-" + sourceId}
      onClick={event => {
        event.preventDefault();
        document.getElementById("source-" + sourceId)?.focus();
      }}
      className="text-xs text-clinical-action underline underline-offset-2">
      [{index + 1}] {pack.sources[index]?.publisher} &middot; {locator}
    </a>;
  };

  return (
    <main className="min-h-screen bg-clinical-sheet text-clinical-ink">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <header className="clinical-surface mb-6 flex flex-wrap items-start justify-between gap-4 p-6 sm:p-7">
          <div>
            <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-widest text-clinical-action">
              {data.knowledgeReleaseId}
            </p>
            <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">Clinical Knowledge Library</h1>
            <p className="mt-2 max-w-2xl text-sm text-clinical-ink-secondary">
              Read-only reference catalogue of draft condition definitions, candidate observations, and linked guideline citations.
            </p>
          </div>
          <p className="inline-flex items-center gap-2 rounded-sm border border-clinical-unsure/30 bg-clinical-unsure-tint px-3 py-2 text-xs font-semibold uppercase tracking-wide text-clinical-unsure">
            <GlyphLock size={14} /> Read only &middot; Assessment disabled
          </p>
        </header>
        <dl aria-label="Release overview" className="clinical-surface mb-6 grid divide-y divide-clinical-rule sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            ["Populated packs", populated + " / " + data.packs.length, "Conditions with drafted findings"],
            ["Candidate findings", findings, "Across all active packs"],
            ["Linked references", references, "Unique guideline sources"],
          ].map(([label, count, caption]) => (
            <div key={String(label)} className="px-5 py-4">
              <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-ink-secondary">{label}</dt>
              <dd className="clinical-numeric mt-1 font-serif text-2xl font-semibold text-clinical-action">{count}</dd>
              <p className="mt-0.5 text-xs text-clinical-ink-muted">{caption}</p>
            </div>
          ))}
        </dl>
        <div className="grid items-start gap-6 md:grid-cols-[17.5rem_1fr]">
          <nav aria-label="Conditions" className="clinical-surface grid grid-cols-2 overflow-hidden md:sticky md:top-28 md:grid-cols-1">
            <p className="col-span-2 border-b border-clinical-rule bg-clinical-sunken/80 px-4 py-2.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-ink-secondary md:col-span-1">
              Condition packs ({data.packs.length})
            </p>
            {data.packs.map((item, i) => {
              const active = i === selected;
              return (
                <button key={item.conditionId} aria-pressed={active} onClick={() => setSelected(i)}
                  className="group flex items-start justify-between gap-2 border-b border-clinical-rule px-4 py-3 text-left last:border-b-0 hover:bg-clinical-sheet aria-pressed:bg-clinical-action aria-pressed:text-clinical-paper">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{item.label}</span>
                    <span className="mt-0.5 block text-xs capitalize opacity-80">v{item.packVersion} &middot; {item.reviewStatus.replaceAll("_", " ")}</span>
                  </span>
                  <span className="clinical-numeric mt-0.5 shrink-0 rounded-sm bg-clinical-sunken px-1.5 py-0.5 text-[0.6875rem] font-semibold text-clinical-ink-secondary group-aria-pressed:bg-clinical-paper/20 group-aria-pressed:text-clinical-paper">
                    {item.findings.length}
                  </span>
                </button>
              );
            })}
          </nav>
          <article key={pack.conditionId} className="clinical-surface min-w-0 p-6 text-sm leading-relaxed sm:p-8">
            <div className="border-b border-clinical-rule pb-5">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-serif text-2xl font-semibold sm:text-3xl">{pack.label}</h2>
                <span className="rounded-sm bg-clinical-sunken px-2 py-0.5 font-mono text-xs font-medium text-clinical-ink-secondary">v{pack.packVersion}</span>
                <span className="rounded-sm border border-clinical-unsure/30 bg-clinical-unsure-tint px-2.5 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide text-clinical-unsure">{pack.reviewStatus.replaceAll("_", " ")}</span>
              </div>
              <p className="mt-2 text-clinical-ink-secondary">For independent clinical review only. These definitions cannot affect encounters.</p>
              {!!pack.findings.length && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {groups.map(([key, title]) => {
                    const count = pack.findings.filter(f => f.category === key).length;
                    if (!count) return null;
                    return (
                      <a key={key} href={"#group-" + key} onClick={event => {
                        event.preventDefault();
                        document.getElementById("group-" + key)?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }} className="inline-flex items-center gap-1.5 rounded-sm border border-clinical-rule bg-clinical-sheet px-2.5 py-1 text-xs font-medium text-clinical-ink hover:border-clinical-action hover:bg-clinical-selected hover:text-clinical-action">
                        {title} <span className="clinical-numeric font-semibold text-clinical-action">{count}</span>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
            {!pack.findings.length && <p className="mt-6 rounded-sm border border-dashed border-clinical-control bg-clinical-sheet p-5 text-clinical-ink-secondary">No findings have been drafted for this condition.</p>}
            {pack.notes.map(note => <div key={note.sourceId + note.locator} className="mt-4 rounded-sm border border-clinical-rule bg-clinical-sheet px-4 py-3">
              <p className="clinical-note">{note.explanation}</p>
              <div className="mt-1.5">{citation(note)}</div>
            </div>)}
            {!!pack.findings.length && <div className="mt-5 rounded-sm border border-clinical-rule bg-clinical-sunken/70 p-4">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-ink-secondary">Observation states</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {data.findingStates.map(s => (
                  <span key={s} className="rounded-sm border border-clinical-rule bg-clinical-paper px-2.5 py-0.5 text-xs font-medium capitalize text-clinical-ink">
                    {s.replaceAll("_", " ")}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-xs text-clinical-ink-secondary">Unknown means the answer is uncertain. Not assessed means the observation has yet to be checked.</p>
            </div>}
            {groups.map(([key, title]) => {
              const rows = pack.findings.filter(f => f.category === key);
              if (!rows.length) return null;
              return <section key={key} id={"group-" + key} className="mt-8 scroll-mt-28">
                <h3 className="flex items-center justify-between border-b-2 border-clinical-action pb-2 font-serif text-xl font-semibold">
                  <span>{title}</span>
                  <span className="clinical-numeric rounded-sm bg-clinical-selected px-2 py-0.5 font-sans text-xs font-semibold text-clinical-action">{rows.length}</span>
                </h3>
                <div className="divide-y divide-clinical-rule">
                  {rows.map(f => <div key={f.findingId} className="grid gap-4 py-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-clinical-ink">{f.label}</h4>
                      <p className="mt-1 text-clinical-ink-secondary">{f.explanation}</p>
                      <div className="mt-2.5 flex flex-col items-start gap-1">{f.references.map(citation)}</div>
                    </div>
                    <div className="space-y-2">
                      {pack.questions.filter(q => q.findingId === f.findingId).map(q =>
                        <div key={q.questionId} className="rounded-sm border border-clinical-rule bg-clinical-sheet px-4 py-3">
                          <p className="mb-1 text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-action">Candidate question</p>
                          <p className="clinical-note">{q.prompt}</p>
                        </div>)}
                    </div>
                  </div>)}
                </div>
              </section>;
            })}
            <section className="mt-9 border-t border-clinical-rule pt-6">
              <h3 className="font-serif text-xl font-semibold">Source references ({pack.sources.length})</h3>
              {!pack.sources.length && <p className="mt-2 text-clinical-ink-secondary">No sources linked yet.</p>}
              <div className="mt-4 space-y-3">
                {pack.sources.map((s, i) => <div key={s.sourceId} tabIndex={-1} id={"source-" + s.sourceId} className="scroll-mt-28 rounded-sm border border-clinical-rule bg-clinical-sheet px-4 py-3 focus:border-clinical-action focus:bg-clinical-selected/50">
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-ink-muted">[{i + 1}] {s.publisher} &middot; {s.edition}</p>
                  {s.url ? <a className="mt-1 inline-flex items-center gap-1.5 font-medium text-clinical-action underline underline-offset-2 hover:text-clinical-action-hover" href={s.url} target="_blank" rel="noreferrer">
                    {s.title} <GlyphExternalLink className="shrink-0" size={13} />
                  </a> : <p className="mt-1 font-medium">{s.title}</p>}
                  <p className="mt-1 text-xs text-clinical-ink-secondary">{s.locator}</p>
                </div>)}
              </div>
            </section>
          </article>
        </div>
      </div>
    </main>
  );
}
