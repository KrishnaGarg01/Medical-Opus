import { states, categories, historyKeys, historyFields, stamp } from "./display";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { api } from "@/lib/api/client";
import { IntakeSummaryView } from "./IntakeSummaryView";
import type { Focus, IntakeReview, Intake, IntakeQuestion, IntakeSummary, Profile, Questionnaire, State } from "./types";

const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-clinical-action px-4 py-2 text-sm font-semibold text-white hover:bg-clinical-action-hover disabled:opacity-50";
const secondary = "inline-flex min-h-11 items-center justify-center rounded-sm border border-clinical-control bg-clinical-paper px-4 py-2 text-sm font-medium text-clinical-action hover:bg-clinical-selected disabled:opacity-50";
const field = "block w-full min-w-0 rounded-sm border border-clinical-control bg-clinical-paper px-3 py-2 text-base min-h-11 mt-1";
const paper = "border border-clinical-rule bg-clinical-paper p-5 sm:p-7";
const heading = "font-serif text-2xl font-semibold";
const options = Object.keys(states) as State[];
function Sources({ question }: { question: IntakeQuestion }) {
  const refs = question.origins.flatMap(o => o.references);
  return (
    <details className="mt-2 text-sm text-clinical-ink-secondary">
      <summary className="cursor-pointer font-medium text-clinical-action">Draft references ({refs.length})</summary>
      <ul className="mt-2 space-y-2">
        {refs.map((r, i) => <li key={i}>
          <a href={r.url} target="_blank" rel="noreferrer" className="text-clinical-action underline underline-offset-2">
            {r.publisher} &middot; {r.title}
          </a> &mdash; {r.locator}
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
      <h2 className={heading}>Fictional patient profile</h2>
      <p className="mb-5 mt-1 text-clinical-ink-secondary">A patient reference will be generated on registration. Use invented information only. Omit all contact details and identifiers.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="sm:col-span-2">Fictional display name
          <input className={field} required name="displayName" maxLength={60} placeholder="e.g. Mira Example" />
        </label>
        <label>Age in years
          <input className={field} type="number" required name="age" min={18} max={130} placeholder="Adult, 18+" />
        </label>
        <label>Sex
          <select className={field} name="sex">
            <option value="not_recorded">Not recorded</option><option value="female">Female</option>
            <option value="male">Male</option><option value="other">Other</option>
          </select>
        </label>
        <label className="sm:col-span-2 lg:col-span-3">Presenting complaint
          <input className={field} name="complaint" required maxLength={160} placeholder="e.g. Fever and headache" />
        </label>
        <label>Fever duration in days
          <input className={field} name="feverDays" type="number" min={0} max={999} placeholder="Blank if unknown" />
        </label>
      </div>
    </section>
    <section className={paper}>
      <h2 className={heading}>Medical history</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {historyKeys.map(k => <StateSelect name={k} key={k} label={historyFields[k]} />)}
      </div>
    </section>
    <details className={paper}>
      <summary className="cursor-pointer font-serif text-xl font-semibold">Exposure history (optional)</summary>
      <p className="my-3">Answers carry into the guided interview. Leave any question for later.</p>
      {exposures.map(q => <div key={q.id} className="border-t border-clinical-rule py-4">
        <StateSelect name={q.id} label={q.prompt} />
        <p className="mt-2 text-clinical-ink-secondary">{q.rationale}</p><Sources question={q} />
      </div>)}
    </details>
    <label className="flex items-center gap-3 font-medium">
      <input required type="checkbox" name="fictional" className="size-5 accent-clinical-action" />
      I confirm that all information is fictional.
    </label>
    {error && <p role="alert" className="text-clinical-alarm">{error}</p>}
    <button disabled={busy} className={primary}>{busy ? "Saving..." : "Register and begin interview"} <ArrowRight size={16} /></button>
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

  return <div className="space-y-5 text-sm">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <label className="font-medium">Interview focus
        <select className={field} value={record.selection.focus} disabled={busy || !!selected}
          onChange={e => changeFocus(e.target.value as Focus)}>
          <option value="all">All categories</option>
          {Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label} first</option>)}
        </select>
      </label>
      <button className={secondary} disabled={busy} onClick={openSummary}>Assessment review &amp; print</button>
    </div>
    <section className={paper}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className={heading + " min-w-0 break-words"}>{profile.displayName}</h2>
        <span className="font-mono text-xs">{record.patientRef} &middot; Revision {record.revision}</span>
      </div>
      <p className="mt-2">{profile.age} years &middot; <span className="capitalize">{profile.sex.replace("_", " ")}</span> &middot; Fever duration {profile.feverDays === null ? "unknown" : profile.feverDays + " days"}</p>
      <p className="mt-1 break-words">{profile.complaint}</p>
      <details className="mt-3">
        <summary className="cursor-pointer font-medium text-clinical-action">Medical history and registration</summary>
        <dl className="my-3 grid gap-2 sm:grid-cols-2">
          {historyKeys.map(k => <div key={k}><dt>{historyFields[k]}</dt><dd className="font-semibold">{states[profile.medicalHistory[k]]}</dd></div>)}
        </dl>
        Registered {stamp(record.createdAt)} &middot; {record.releaseId}
      </details>
    </section>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p role="status">{questions.length - pending.length} of {questions.length} recorded &middot; {pending.length} not yet assessed</p>
      {reviewing && pending.length > 0 && <button className={primary} disabled={busy} onClick={() => setReview(false)}>Continue interview</button>}
      {!reviewing && <button className={secondary} disabled={busy} onClick={() => { setReview(true); setSelected(undefined); }}>Review observations</button>}
    </div>
    <progress className="block h-2 w-full accent-clinical-action" aria-label="Observations recorded" value={questions.length - pending.length} max={questions.length} />
    {error && <p role="alert" className="text-clinical-alarm">{error} <button className="underline" onClick={() => location.reload()}>Reload saved intake</button></p>}
    {!reviewing && current ? (
      <section className={paper} key={current.id}>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-clinical-action">{categories[current.category]} &middot; {selected ? "Edit answer" : "Guided interview"}</p>
        <h2 className={heading} ref={panel} tabIndex={-1}>{current.prompt}</h2>
        <p className="mt-3 text-clinical-ink-secondary"><strong>Why we ask</strong> &middot; {current.rationale}</p>
        <p className="mt-3 border-l-2 border-clinical-action pl-3"><strong>Why this question now</strong> &middot; {selected ? "Selected manually from observation review." : record.selection.reason}</p>
        <Sources question={current} />
        <p className="mt-6">Recorded answer &middot; {states[observations[current.id]!]}</p>
        <div className="mt-3 flex flex-wrap gap-3">
          {options.filter(s => selected || s !== "not_assessed").map(s => (
            <button key={s} disabled={busy} className={s === "not_assessed" ? secondary : primary} onClick={() => save(current.id, s)}>
              {s === "not_assessed" ? "Clear answer" : states[s]}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-clinical-ink-muted">Selecting an answer saves it immediately. Unknown records uncertainty. Clearing restores the unassessed state.</p>
      </section>
    ) : (
      <section className={paper}>
        <h2 className={heading} ref={panel} tabIndex={-1}>Observation review</h2>
        <p className="mt-2">Select a row to record or correct an answer. This record provides no diagnosis or clinical clearance.</p>
        {Object.entries(categories).map(([key, label]) => (
          <section key={key} className="mt-6">
            <h3 className="border-b-2 border-clinical-action pb-2 text-lg font-semibold">{label}</h3>
            {questions.filter(q => q.category === key).map(q => (
              <button disabled={busy} key={q.id} className="flex min-h-12 w-full flex-wrap items-center justify-between gap-2 border-b border-clinical-rule py-3 text-left hover:bg-clinical-sheet"
                onClick={() => { setSelected(q.id); setReview(false); window.scrollTo(0, 0); }}>
                <span className="max-w-xl">{q.prompt}</span>
                <span className="font-semibold text-clinical-action">{states[observations[q.id]!]} &rsaquo;</span>
              </button>
            ))}
          </section>
        ))}
      </section>
    )}
    <details className={paper}>
      <summary className="cursor-pointer font-semibold">Intake revision history ({record.history.length})</summary>
      {record.history.slice().reverse().map(event => <div key={event.revision} className="mt-3 border-t border-clinical-rule pt-3">
        <p className="text-xs text-clinical-ink-secondary">Revision {event.revision} &middot; {stamp(event.recordedAt)}</p>
        {event.revision === 1 && <p>Fictional profile registered</p>}
        {Object.entries(event.changes).map(([id, state]) => <p key={id}>{questions.find(q => q.id === id)?.label} &middot; {states[state]}</p>)}
      </div>)}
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
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-clinical-action">Educational intake &middot; Fictional data only</p>
        <h1 className="font-serif text-3xl font-semibold">{!id ? "Saved patient intakes" : id === "new" ? "New patient intake" : "Guided intake"}</h1>
      </div>
      {id ? <a className={secondary} href="#intake">Saved patient intakes</a> :
        <a className={primary} href="#intake/new"><Plus size={16} /> New Patient Intake</a>}
    </header>
    <p className="mb-5 border-l-4 border-clinical-action bg-clinical-selected px-4 py-3 text-sm">Draft questions for educational collection only. Answers are saved locally. No automated alerts, diagnosis, scoring or clinical clearance.</p>
    {error ? <p role="alert">{error} <button className="underline" onClick={() => location.reload()}>Retry</button></p>
      : !data ? <p role="status">Loading intake...</p>
      : Array.isArray(data) ? <section className={paper}>
        {!data.length && <p>No educational intakes saved yet.</p>}
        {data.map(row => <a key={row.intakeId} href={"#intake/" + row.intakeId} className="flex flex-wrap items-center justify-between gap-3 border-b border-clinical-rule py-4 text-sm hover:bg-clinical-sheet">
          <span className="break-all"><strong>{row.displayName}</strong> &middot; {row.patientRef}</span>
          <span className="flex items-center gap-2">Rev {row.revision} &middot; {stamp(row.updatedAt)} <ArrowRight size={16} /></span>
        </a>)}
      </section> : "intakeId" in data ? <Interview initial={data} /> : <Registration catalogue={data} />}
  </main>;
}
