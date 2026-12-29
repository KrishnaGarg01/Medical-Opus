import { useEffect, useState } from "react";
import { BookOpen, ExternalLink, LockKeyhole } from "lucide-react";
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
  if (!data) return <p role="status" className="p-8">Loading clinical knowledge...</p>;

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
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-medium text-clinical-action">
              <BookOpen size={16} /> {data.knowledgeReleaseId}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight">Clinical Knowledge Library</h1>
          </div>
          <p className="flex items-center gap-2 border border-clinical-rule bg-clinical-paper px-3 py-2 text-sm font-medium">
            <LockKeyhole size={15} /> Read only &middot; Assessment disabled
          </p>
        </header>
        <dl aria-label="Release overview" className="mb-6 flex flex-wrap gap-x-8 gap-y-2 border-y border-clinical-rule py-3 text-sm">
          {[
            ["Populated packs", populated + " / " + data.packs.length],
            ["Candidate findings", findings],
            ["Linked references", references],
          ].map(([label, count]) => (
            <div key={label} className="flex items-baseline gap-2">
              <dt className="text-clinical-ink-secondary">{label}</dt>
              <dd className="font-semibold tabular-nums text-clinical-action">{count}</dd>
            </div>
          ))}
        </dl>
        <div className="grid items-start gap-6 md:grid-cols-[16rem_1fr]">
          <nav aria-label="Conditions" className="grid grid-cols-2 border border-clinical-rule bg-clinical-paper md:grid-cols-1">
            {data.packs.map((item, i) => (
              <button key={item.conditionId} aria-pressed={i === selected} onClick={() => setSelected(i)}
                className="border-b border-clinical-rule px-4 py-3 text-left hover:bg-clinical-sunken aria-pressed:bg-clinical-action aria-pressed:text-white">
                <span className="block text-sm font-semibold">{item.label}</span>
                <span className="text-xs capitalize">v{item.packVersion} &middot; {item.reviewStatus.replaceAll("_", " ")}</span>
              </button>
            ))}
          </nav>
          <article key={pack.conditionId} className="min-w-0 border border-clinical-rule bg-clinical-paper p-5 text-sm leading-relaxed sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-semibold">{pack.label}</h2>
              <span>v{pack.packVersion}</span>
              <span className="bg-amber-50 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-amber-900">{pack.reviewStatus.replaceAll("_", " ")}</span>
            </div>
            <p className="mt-2 text-clinical-ink-secondary">For independent clinical review only. These definitions cannot affect encounters.</p>
            {!pack.findings.length && <p className="mt-6">No findings have been drafted for this condition.</p>}
            {pack.notes.map(note => <div key={note.sourceId + note.locator} className="mt-4">
              <p>{note.explanation}</p>{citation(note)}
            </div>)}
            {!!pack.findings.length && <div className="mt-5 bg-clinical-sunken p-3">
              <p className="text-xs font-semibold uppercase tracking-wide">Observation states</p>
              <p className="mt-1 capitalize">{data.findingStates.map(s => s.replaceAll("_", " ")).join("  /  ")}</p>
              <p className="mt-1 text-xs">Unknown means the answer is uncertain. Not assessed means the observation has yet to be checked.</p>
            </div>}
            {groups.map(([key, title]) => {
              const rows = pack.findings.filter(f => f.category === key);
              if (!rows.length) return null;
              return <section key={key} className="mt-8">
                <h3 className="border-b-2 border-clinical-action pb-2 text-lg font-semibold">{title} ({rows.length})</h3>
                {rows.map(f => <div key={f.findingId} className="grid gap-3 border-b border-clinical-rule py-4 lg:grid-cols-2">
                  <div>
                    <h4 className="font-semibold">{f.label}</h4>
                    <p className="text-clinical-ink-secondary">{f.explanation}</p>
                    <div className="mt-2 flex flex-col items-start gap-1">{f.references.map(citation)}</div>
                  </div>
                  {pack.questions.filter(q => q.findingId === f.findingId).map(q =>
                    <div key={q.questionId}>
                      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-clinical-ink-secondary">Candidate question</p>
                      {q.prompt}
                    </div>)}
                </div>)}
              </section>;
            })}
            <h3 className="mt-8 text-lg font-semibold">Source references ({pack.sources.length})</h3>
            {!pack.sources.length && <p>No sources linked yet.</p>}
            {pack.sources.map((s, i) => <div key={s.sourceId} tabIndex={-1} id={"source-" + s.sourceId} className="mt-4 scroll-mt-6 focus:bg-clinical-sunken">
              <p className="text-xs font-medium">[{i + 1}] {s.publisher} &middot; {s.edition}</p>
              {s.url ? <a className="font-medium text-clinical-action underline" href={s.url} target="_blank" rel="noreferrer">
                {s.title} <ExternalLink className="inline" size={13} />
              </a> : s.title}
              <p className="text-clinical-ink-secondary">{s.locator}</p>
            </div>)}
          </article>
        </div>
      </div>
    </main>
  );
}
