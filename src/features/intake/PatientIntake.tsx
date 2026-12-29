import { states, categories, historyKeys, historyFields, stamp } from "./display";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { GlyphArrowRight, GlyphCheck, GlyphChevronRight, GlyphClipboard, GlyphPlus, GlyphPrint } from "@/components/clinical/ClinicalIcons";
import { IntakeSkeleton } from "@/components/clinical/Skeleton";
import { api } from "@/lib/api/client";
import { IntakeSummaryView } from "./IntakeSummaryView";
import type { Focus, IntakeReview, Intake, IntakeQuestion, IntakeSummary, Profile, Questionnaire, State } from "./types";

const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-clinical-action px-5 py-2 text-sm font-semibold text-clinical-paper hover:bg-clinical-action-hover disabled:opacity-50";
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-clinical-control bg-clinical-paper px-4 py-2 text-sm font-medium text-clinical-action hover:border-clinical-action hover:bg-clinical-selected disabled:opacity-50";
const field = "block w-full min-w-0 rounded-sm border border-clinical-control bg-clinical-paper px-3 py-2 text-sm min-h-11 mt-1.5 hover:border-clinical-action focus:border-clinical-action";
const paper = "clinical-surface p-5 sm:p-7";
const heading = "font-serif text-2xl font-semibold tracking-tight";
const options = Object.keys(states) as State[];

function stateBadgeClass(state: State) {
  if (state === "unknown") return "border-clinical-unsure/30 bg-clinical-unsure-tint text-clinical-unsure";
  if (state === "not_assessed") return "border-dashed border-clinical-control/60 bg-clinical-sheet text-clinical-ink-muted";
  return "border-clinical-action/25 bg-clinical-selected text-clinical-action";
}
function Sources({ question }: { question: IntakeQuestion }) {
  const refs = question.origins.flatMap(o => o.references);
  return (
    <details className="mt-2 text-sm text-clinical-ink-secondary">
      <summary className="cursor-pointer font-medium text-clinical-action">Draft references ({refs.length})</summary>
      <ul className="mt-2 space-y-2">
        {refs.map((r, i) => <li key={i}>
          <a href={r.url} target="_blank" rel="noreferrer" className="text-clinical-action underline underline-offset-2">
            {r.publisher} &middot; {r.title}
          </a>: {r.locator}
        </li>)}
      </ul>
    </details>
  );
}

function StateSelect({ name, label }: { name: string; label: string }) {
  return <label className="block min-w-0">{label}
    <select className={field} name={name} defaultValue="not_assessed">
      {options.map(s => <option key={s} value={s}>{states[s]}</option>)}
    </select>
  </label>;
}

function Registration({ catalogue }: { catalogue: Questionnaire }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const exposures = catalogue.questions.filter(q => q.category === "history");

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const medicalHistory = Object.fromEntries(historyKeys.map(k => [k, text(k)])) as Profile["medicalHistory"];
    const route = location.hash;
    setBusy(true);
    setError("");
    try {
      const intake = await api.register({
        displayName: text("displayName"), age: Number(text("age")), sex: text("sex") as Profile["sex"],
        complaint: text("complaint"), feverDays: text("feverDays") === "" ? null : Number(text("feverDays")),
        medicalHistory, fictional: form.has("fictional"),
        exposures: Object.fromEntries(exposures.filter(q => text(q.id) !== "not_assessed").map(q => [q.id, text(q.id) as State])),
      });
      if (location.hash === route) location.hash = "intake/" + intake.intakeId;
    } catch (e) {
      setError(e instanceof Error && !e.message.includes("422") ? e.message :
        "Check the form. Use letters for the fictional name and complaint, without numbers or contact details.");
    } finally { setBusy(false); }
  }

  return <form onSubmit={register} autoComplete="off" className="space-y-5 text-sm">
    <section className={paper}>
      <div className="flex items-start gap-3">
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded bg-clinical-selected font-mono text-xs font-semibold text-clinical-action">01</span>
        <div>
          <h2 className={heading}>Fictional patient profile</h2>
          <p className="mb-5 mt-1 text-clinical-ink-secondary">A patient reference will be generated on registration. Use invented information only. Omit all contact details and identifiers.</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="sm:col-span-2 font-medium text-clinical-ink">Fictional display name
          <input className={field + " font-normal"} required name="displayName" maxLength={60} placeholder="e.g. Mira Example" />
        </label>
        <label className="font-medium text-clinical-ink">Age in years
          <input className={field + " font-normal"} type="number" required name="age" min={18} max={130} placeholder="Adult, 18+" />
        </label>
        <label className="font-medium text-clinical-ink">Sex
          <select className={field + " font-normal"} name="sex">
            <option value="not_recorded">Not recorded</option><option value="female">Female</option>
            <option value="male">Male</option><option value="other">Other</option>
          </select>
        </label>
        <label className="sm:col-span-2 lg:col-span-3 font-medium text-clinical-ink">Presenting complaint
          <input className={field + " font-normal"} name="complaint" required maxLength={160} placeholder="e.g. Fever and headache" />
        </label>
        <label className="font-medium text-clinical-ink">Fever duration in days
          <input className={field + " font-normal"} name="feverDays" type="number" min={0} max={999} placeholder="Blank if unknown" />
        </label>
      </div>
    </section>
    <section className={paper}>
      <div className="flex items-start gap-3">
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded bg-clinical-selected font-mono text-xs font-semibold text-clinical-action">02</span>
        <div>
          <h2 className={heading}>Medical history</h2>
          <p className="mt-1 text-clinical-ink-secondary">Structured baseline items stored alongside the fictional registration.</p>
        </div>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {historyKeys.map(k => <StateSelect name={k} key={k} label={historyFields[k]} />)}
      </div>
    </section>
    <details className={paper}>
      <summary className="flex cursor-pointer items-center gap-3 font-serif text-xl font-semibold">
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded bg-clinical-sunken font-mono text-xs font-semibold text-clinical-ink-secondary">03</span>
        <span>Exposure history <span className="font-sans text-xs font-medium text-clinical-ink-muted">(optional)</span></span>
      </summary>
      <p className="my-3 text-clinical-ink-secondary">Answers carry into the guided interview. Leave any question for later.</p>
      <div className="divide-y divide-clinical-rule border-t border-clinical-rule">
        {exposures.map(q => <div key={q.id} className="py-4">
          <StateSelect name={q.id} label={q.prompt} />
          <p className="mt-2 text-clinical-ink-secondary">{q.rationale}</p><Sources question={q} />
        </div>)}
      </div>
    </details>
    <div className="clinical-surface flex flex-wrap items-center justify-between gap-4 p-5">
      <label className="flex cursor-pointer items-center gap-3 font-medium">
        <input required type="checkbox" name="fictional" className="size-5 rounded accent-clinical-action" />
        I confirm that all information is fictional.
      </label>
      <button disabled={busy} className={primary}>{busy ? "Saving..." : "Register and begin interview"} <GlyphArrowRight size={15} /></button>
    </div>
    {error && <p role="alert" className="rounded-sm border border-clinical-alarm/50 bg-clinical-alarm-tint px-4 py-3 text-sm font-medium text-clinical-alarm-deep">{error}</p>}
  </form>;
}

function Interview({ initial }: { initial: Intake }) {
  const [record, setRecord] = useState(initial);
  const [selected, setSelected] = useState<string>();
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const panel = useRef<HTMLHeadingElement>(null);
  const { profile, questions, observations } = record;
  const [summary, setSummary] = useState<IntakeReview>();
  const pending = record.selection.pendingIds;
  const current = questions.find(q => q.id === (selected ?? record.selection.observationId));
  const reviewing = review || !current;

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, [current?.id, reviewing, summary]);

  async function changeFocus(focus: Focus) {
    setBusy(true);
    setError("");
    try {
      setRecord(await api.intake(record.intakeId, focus));
      setReview(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update focus."); }
    finally { setBusy(false); }
  }

  async function openSummary() {
    setBusy(true);
    setError("");
    try {
      const data = await api.review(record.intakeId);
      if (data.revision !== record.revision || data.intakeId !== record.intakeId) {
        throw new Error("This intake has changed in another session.");
      }
      setSummary(data);
      window.scrollTo(0, 0);
    } catch (e) { setError(e instanceof Error ? e.message : "Review unavailable."); }
    finally { setBusy(false); }
  }

  async function save(id: string, state: State) {
    setBusy(true);
    setError("");
    try {
      const next = await api.observe(record.intakeId, record.revision, id, state, record.selection.focus);
      setRecord(next);
      setReview(Boolean(selected));
      setSelected(undefined);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save answer."); }
    finally { setBusy(false); }
  }

  if (summary) return <IntakeSummaryView record={record} review={summary} back={() => setSummary(undefined)} />;

  const answeredCount = questions.length - pending.length;
  const pct = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0;

  return <div className="space-y-5 text-sm">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <label className="text-xs font-semibold uppercase tracking-wider text-clinical-ink-secondary">Interview focus
        <select className={field + " min-w-[14rem] font-normal normal-case tracking-normal text-clinical-ink"} value={record.selection.focus} disabled={busy || !!selected}
          onChange={e => changeFocus(e.target.value as Focus)}>
          <option value="all">All categories</option>
          {Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label} first</option>)}
        </select>
      </label>
      <button className={secondary} disabled={busy} onClick={openSummary}><GlyphPrint size={15} /> Assessment review &amp; print</button>
    </div>
    <section className={paper}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-clinical-rule pb-3">
        <h2 className={heading + " min-w-0 break-words"}>{profile.displayName}</h2>
        <span className="flex items-center gap-2 font-mono text-xs">
          <span className="rounded bg-clinical-sunken px-2 py-0.5 text-clinical-ink">{record.patientRef}</span>
          <span className="clinical-numeric rounded bg-clinical-selected px-2 py-0.5 font-medium text-clinical-action">Rev {record.revision}</span>
        </span>
      </div>
      <dl className="mt-4 grid gap-4 sm:grid-cols-4">
        <div><dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-clinical-ink-muted">Age / Sex</dt><dd className="mt-0.5 font-medium"><span className="clinical-numeric">{profile.age} years</span> &middot; <span className="capitalize text-clinical-ink-secondary">{profile.sex.replace("_", " ")}</span></dd></div>
        <div><dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-clinical-ink-muted">Fever duration</dt><dd className="clinical-numeric mt-0.5 font-medium">{profile.feverDays === null ? "Unknown" : profile.feverDays + " days"}</dd></div>
        <div className="sm:col-span-2"><dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-clinical-ink-muted">Presenting complaint</dt><dd className="mt-0.5 break-words font-medium">{profile.complaint}</dd></div>
      </dl>
      <details className="mt-4 border-t border-clinical-rule pt-3">
        <summary className="cursor-pointer font-medium text-clinical-action">Medical history and registration</summary>
        <dl className="my-3 grid gap-2 sm:grid-cols-2">
          {historyKeys.map(k => <div key={k} className="flex items-center justify-between gap-2 rounded bg-clinical-sheet px-3 py-2"><dt className="text-clinical-ink-secondary">{historyFields[k]}</dt><dd><span className={"inline-flex rounded border px-2 py-0.5 text-xs font-semibold " + stateBadgeClass(profile.medicalHistory[k])}>{states[profile.medicalHistory[k]]}</span></dd></div>)}
        </dl>
        <p className="text-xs text-clinical-ink-muted">Registered {stamp(record.createdAt)} &middot; {record.releaseId}</p>
      </details>
    </section>
    <div className="clinical-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <GlyphClipboard size={17} className="text-clinical-action" />
          <p role="status" className="clinical-numeric font-medium">
            <strong>{answeredCount}</strong> of <strong>{questions.length}</strong> recorded
            <span className="ml-2 text-xs text-clinical-ink-secondary">({pending.length} not yet assessed &middot; {pct}%)</span>
          </p>
        </div>
        {reviewing && pending.length > 0 && <button className={primary} disabled={busy} onClick={() => setReview(false)}>Continue interview</button>}
        {!reviewing && <button className={secondary} disabled={busy} onClick={() => { setReview(true); setSelected(undefined); }}>Review observations</button>}
      </div>
      <div role="progressbar" aria-label="Observations recorded" aria-valuenow={answeredCount} aria-valuemin={0} aria-valuemax={questions.length} className="mt-3 h-2 w-full overflow-hidden rounded-sm bg-clinical-sunken">
        <div className="h-full bg-clinical-action" style={{ width: `${pct}%` }} />
      </div>
    </div>
    {error && <p role="alert" className="rounded-sm border border-clinical-alarm/50 bg-clinical-alarm-tint px-4 py-3 text-sm font-medium text-clinical-alarm-deep">{error} <button className="underline" onClick={() => location.reload()}>Reload saved intake</button></p>}
    {!reviewing && current ? (
      <section className={paper} key={current.id}>
        <p className="mb-3 inline-flex rounded-sm bg-clinical-selected px-2.5 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-action">{categories[current.category]} &middot; {selected ? "Edit answer" : "Guided interview"}</p>
        <h2 className={heading} ref={panel} tabIndex={-1}>{current.prompt}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-sm border border-clinical-rule bg-clinical-sheet p-3.5">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-ink-secondary">Why we ask</p>
            <p className="clinical-note mt-1">{current.rationale}</p>
          </div>
          <div className="rounded-sm border border-clinical-action/30 bg-clinical-selected/35 p-3.5">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-action">Why this question now</p>
            <p className="mt-1 text-sm text-clinical-ink">{selected ? "Selected manually from observation review." : record.selection.reason}</p>
          </div>
        </div>
        <Sources question={current} />
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-clinical-rule pt-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-clinical-ink-muted">Recorded answer</span>
          <span className={"inline-flex rounded-sm border px-2.5 py-0.5 text-xs font-semibold " + stateBadgeClass(observations[current.id]!)}>{states[observations[current.id]!]}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {options.filter(s => selected || s !== "not_assessed").map(s => {
            const isCurrent = observations[current.id] === s;
            const style = s === "not_assessed"
              ? "border-clinical-control bg-clinical-paper text-clinical-ink-secondary hover:bg-clinical-sheet"
              : s === "unknown"
                ? isCurrent
                  ? "border-clinical-unsure bg-clinical-unsure-tint text-clinical-unsure"
                  : "border-clinical-control bg-clinical-paper text-clinical-unsure hover:border-clinical-unsure hover:bg-clinical-unsure-tint/60"
                : isCurrent
                  ? "border-clinical-action bg-clinical-action text-clinical-paper"
                  : "border-clinical-action bg-clinical-paper text-clinical-action hover:bg-clinical-action hover:text-clinical-paper";
            return (
              <button key={s} disabled={busy} className={"inline-flex min-h-11 min-w-[7rem] items-center justify-center gap-1.5 rounded-sm border px-4 py-2 text-sm font-semibold disabled:opacity-50 " + style} onClick={() => save(current.id, s)}>
                {isCurrent && s !== "not_assessed" && <GlyphCheck size={15} />}
                {s === "not_assessed" ? "Clear answer" : states[s]}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-clinical-ink-muted">Selecting an answer saves it immediately. Unknown records uncertainty. Clearing restores the unassessed state.</p>
      </section>
    ) : (
      <section className={paper}>
        <h2 className={heading} ref={panel} tabIndex={-1}>Observation review</h2>
        <p className="mt-2 text-clinical-ink-secondary">Select a row to record or correct an answer. This record provides no diagnosis or clinical clearance.</p>
        {Object.entries(categories).map(([key, label]) => {
          const items = questions.filter(q => q.category === key);
          return (
            <section key={key} className="mt-6">
              <h3 className="flex items-center justify-between border-b-2 border-clinical-action pb-2 font-serif text-lg font-semibold">
                <span>{label}</span>
                <span className="clinical-numeric font-sans text-xs font-semibold text-clinical-ink-secondary">{items.filter(q => observations[q.id] !== "not_assessed").length} / {items.length}</span>
              </h3>
              <div className="divide-y divide-clinical-rule">
                {items.map(q => {
                  const ans = observations[q.id]!;
                  return (
                    <button disabled={busy} key={q.id} className="flex min-h-12 w-full flex-wrap items-center justify-between gap-3 px-2 py-3 text-left hover:bg-clinical-sheet"
                      onClick={() => { setSelected(q.id); setReview(false); window.scrollTo(0, 0); }}>
                      <span className="max-w-xl text-sm text-clinical-ink">{q.prompt}</span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className={"inline-flex rounded-sm border px-2 py-0.5 text-xs font-semibold " + stateBadgeClass(ans)}>{states[ans]}</span>
                        <GlyphChevronRight size={15} className="text-clinical-ink-muted" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </section>
    )}
    <details className={paper}>
      <summary className="cursor-pointer font-semibold text-clinical-ink">Intake revision history <span className="clinical-numeric rounded-sm bg-clinical-sunken px-2 py-0.5 text-xs text-clinical-ink-secondary">{record.history.length}</span></summary>
      <ol className="mt-4 divide-y divide-clinical-rule rounded-sm border border-clinical-rule">
        {record.history.slice().reverse().map(event => <li key={event.revision} className="bg-clinical-sheet px-4 py-2.5">
          <p className="clinical-numeric text-xs font-medium text-clinical-ink-secondary">Revision {event.revision} &middot; {stamp(event.recordedAt)}</p>
          {event.revision === 1 && <p className="mt-1 font-medium text-clinical-ink">Fictional profile registered</p>}
          {Object.entries(event.changes).map(([id, state]) => <p key={id} className="mt-1 text-sm">{questions.find(q => q.id === id)?.label} &middot; <strong className="text-clinical-action">{states[state]}</strong></p>)}
        </li>)}
      </ol>
    </details>
  </div>;
}

export function PatientIntake({ id }: { id?: string }) {
  const [data, setData] = useState<IntakeSummary[] | Questionnaire | Intake>();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const task = !id ? api.intakes() : id === "new" ? api.intakeQuestions() : api.intake(id);
    task.then(value => { if (active) setData(value); }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [id]);

  return <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
    <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-widest text-clinical-action">Educational intake &middot; Fictional data only</p>
        <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">{!id ? "Saved patient intakes" : id === "new" ? "New patient intake" : "Guided intake"}</h1>
      </div>
      {id ? <a className={secondary} href="#intake">Saved patient intakes</a> :
        <a className={primary} href="#intake/new"><GlyphPlus size={15} /> New Patient Intake</a>}
    </header>
    <p className="mb-5 rounded-sm border border-clinical-action/35 bg-clinical-selected/70 px-4 py-3 text-sm text-clinical-ink">Draft questions for educational collection only. Answers are saved locally. No automated alerts, diagnosis, scoring or clinical clearance.</p>
    {error ? <p role="alert" className="rounded-sm border border-clinical-alarm/50 bg-clinical-alarm-tint px-4 py-3 text-sm text-clinical-alarm-deep">{error} <button className="underline" onClick={() => location.reload()}>Retry</button></p>
      : !data ? <IntakeSkeleton />
      : Array.isArray(data) ? <section className="clinical-surface overflow-hidden">
        {!data.length ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-clinical-ink">No educational intakes saved yet.</p>
            <p className="mt-1 text-xs text-clinical-ink-secondary">Register a fictional adult profile to start the guided observation interview.</p>
            <a className={primary + " mt-5"} href="#intake/new"><GlyphPlus size={15} /> New Patient Intake</a>
          </div>
        ) : (
          <div className="divide-y divide-clinical-rule">
            <div aria-hidden className="hidden bg-clinical-sunken/80 px-5 py-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-ink-secondary sm:flex sm:items-center sm:justify-between">
              <span>Patient &amp; reference</span>
              <span>Revision &amp; updated</span>
            </div>
            {data.map(row => <a key={row.intakeId} href={"#intake/" + row.intakeId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm hover:bg-clinical-selected/45">
              <span className="flex flex-wrap items-center gap-2.5 break-all">
                <strong className="font-semibold text-clinical-ink">{row.displayName}</strong>
                <span className="rounded-sm bg-clinical-sunken px-2 py-0.5 font-mono text-xs text-clinical-ink-secondary">{row.patientRef}</span>
              </span>
              <span className="flex items-center gap-3 text-xs text-clinical-ink-secondary">
                <span className="clinical-numeric rounded-sm bg-clinical-selected px-2 py-0.5 font-mono font-medium text-clinical-action">Rev {row.revision}</span>
                <span>{stamp(row.updatedAt)}</span>
                <GlyphArrowRight size={15} className="text-clinical-action" />
              </span>
            </a>)}
          </div>
        )}
      </section> : "intakeId" in data ? <Interview initial={data} /> : <Registration catalogue={data} />}
  </main>;
}
