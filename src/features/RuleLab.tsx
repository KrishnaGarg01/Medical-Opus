import { useEffect, useState } from "react";
import { GlyphArrowLeft, GlyphPlay } from "@/components/clinical/ClinicalIcons";
import { RuleLabSkeleton } from "@/components/clinical/Skeleton";
import { request } from "@/lib/api/client";

const states = ["present", "absent", "unknown", "not_assessed"] as const;
type State = typeof states[number];
type Outcome = "matched" | "not_matched" | "indeterminate" | "not_applicable";
type Group = {
  operator: "AND" | "OR";
  criteria: (Group | { findingId: string; state: "present" | "absent" })[];
};
interface Rule {
  ruleId: string;
  ruleVersion: string;
  condition: string;
  availability: "fixture" | "blocked";
  appliesWhen: Group;
  criteria: Group;
  sourceIds: string[];
}
interface Lab {
  knowledgeReleaseId: string;
  packVersion: string;
  findings: Record<string, string>;
  rules: Rule[];
  sources: { sourceId: string; title: string; locator: string; edition: string }[];
}
interface Result {
  outcome: Outcome;
  explanation: string;
  engineVersion: string;
  releaseDigest: string;
  matched: string[];
  unmatched: string[];
  unresolved: string[];
  trace: { path: string; test: string; actual: State | null; outcome: Outcome; reason: string }[];
}

const path = "/dev/rule-lab";
const label = (value: string) => value.replaceAll("_", " ");
const field = "block min-h-10 w-full rounded-sm border border-clinical-control bg-clinical-paper px-3 py-2 capitalize hover:border-clinical-action focus:border-clinical-action";
const panel = "clinical-surface min-w-0 p-5 sm:p-6";
const heading = "mb-4 font-serif text-xl font-semibold tracking-tight";

function outcomeBadge(outcome: Outcome) {
  switch (outcome) {
    case "matched":
      return "border-clinical-action/30 bg-clinical-selected text-clinical-action";
    case "indeterminate":
      return "border-clinical-unsure/30 bg-clinical-unsure-tint text-clinical-unsure";
    case "not_matched":
      return "border-clinical-rule bg-clinical-sunken text-clinical-ink";
    case "not_applicable":
      return "border-dashed border-clinical-control bg-clinical-sheet text-clinical-ink-secondary";
  }
}

function Criteria({ group, names }: { group: Group; names: Lab["findings"] }) {
  return <div className="my-2 border-l-2 border-clinical-rule pl-4">
    <strong className="text-xs tracking-widest text-clinical-action">{group.operator}</strong>
    <ul>{group.criteria.map((child, i) => <li className="my-1" key={i}>
      {"operator" in child ? <Criteria group={child} names={names} /> :
        <>{names[child.findingId]} &middot; <strong>{child.state}</strong></>}
    </li>)}</ul>
  </div>;
}

export default function RuleLab() {
  const [lab, setLab] = useState<Lab>();
  const [index, setIndex] = useState(0);
  const [inputs, setInputs] = useState<Record<string, State>>({});
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    request<Lab>(path).then(data => {
      if (active) setLab(data);
    }).catch(e => {
      if (active) setError(e.message + " Use the local demo launcher to enable the lab.");
    });
    return () => { active = false; };
  }, []);

  const rule = lab?.rules[index];
  function clearTrace() {
    setError("");
    setResult(undefined);
  }
  async function run() {
    if (!rule) return;
    clearTrace();
    setBusy(true);
    try {
      setResult(await request<Result>(path + "/evaluate", {
        method: "POST", body: JSON.stringify({ ruleId: rule.ruleId, observations: inputs }),
      }));
    } catch (e) { setError(e instanceof Error ? e.message : "Evaluation unavailable."); }
    finally { setBusy(false); }
  }

  return <main className="mx-auto max-w-6xl px-5 py-8 text-sm sm:px-8">
    <a className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-clinical-action hover:underline underline-offset-4" href="#fixtures">
      <GlyphArrowLeft size={15} /> Development scenarios
    </a>
    <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">Rule Validation Laboratory</h1>
    <p className="my-5 rounded-sm border border-clinical-action/35 bg-clinical-selected/70 p-4 text-clinical-ink">
      Development only. These fictional marker patterns test software behaviour. No patient records, clinical rules or clinical validation are involved.
    </p>
    {lab && rule ? <>
      <div className="grid items-start gap-5 md:grid-cols-2">
        <section className={panel}>
          <h2 className={heading}>Rule definition</h2>
          <label className="block">Fictional condition
            <select className={field + " mt-1"} value={index} disabled={busy}
              onChange={e => { setIndex(Number(e.target.value)); clearTrace(); }}>
              {lab.rules.map((r, i) => <option key={r.ruleId} value={i}>{r.condition} ({r.availability})</option>)}
            </select>
          </label>
          <p className="mt-3 text-xs text-clinical-ink-secondary">{rule.ruleId} v{rule.ruleVersion} &middot; {lab.knowledgeReleaseId} &middot; Pack v{lab.packVersion}</p>
          <h3 className="mt-5 font-semibold">Applicability</h3>
          <Criteria group={rule.appliesWhen} names={lab.findings} />
          <h3 className="mt-5 font-semibold">Criteria</h3>
          <Criteria group={rule.criteria} names={lab.findings} />
          <details className="mt-5">
            <summary className="cursor-pointer text-clinical-action">View declarative JSON</summary>
            <pre className="mt-2 overflow-auto whitespace-pre-wrap break-all bg-clinical-sheet p-3 text-xs">{JSON.stringify(rule, null, 2)}</pre>
          </details>
          {lab.sources.filter(s => rule.sourceIds.includes(s.sourceId)).map(s =>
            <p className="mt-4 border-t border-clinical-rule pt-3 text-xs" key={s.sourceId}>
              {s.title} &middot; Edition {s.edition} &middot; {s.sourceId} &middot; {s.locator}
            </p>)}
        </section>
        <section className={panel}>
          <h2 className={heading}>Input observations</h2>
          <p className="text-clinical-ink-secondary">Set the frame marker to present to test the criteria. Leave a marker unassessed to explore missing data.</p>
          <fieldset disabled={busy} className="my-4 space-y-3">
            {Object.entries(lab.findings).map(([id, name]) => (
              <label key={id} className="grid items-center gap-1 sm:grid-cols-2">
                {name}
                <select className={field} value={inputs[id] ?? "not_assessed"} onChange={e => {
                  clearTrace();
                  setInputs({ ...inputs, [id]: e.target.value as State });
                }}>
                  {states.map(s => <option key={s} value={s}>{label(s)}</option>)}
                </select>
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap items-center gap-4">
            <button className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-clinical-action px-4 font-semibold text-clinical-paper hover:bg-clinical-action-hover disabled:opacity-50"
              disabled={busy} onClick={run}><GlyphPlay size={14} />{busy ? "Running..." : "Run fixture"}</button>
            <button className="min-h-11 font-medium text-clinical-ink-secondary hover:text-clinical-ink hover:underline underline-offset-4" disabled={busy} onClick={() => { setInputs({}); clearTrace(); }}>Reset inputs</button>
          </div>
          <div role="status" className="mt-5 border-t border-clinical-rule pt-4">
            {result ? <>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-serif text-2xl font-semibold capitalize">{label(result.outcome)}</h2>
                <span className={"inline-flex rounded border px-2.5 py-0.5 text-xs font-semibold capitalize " + outcomeBadge(result.outcome)}>{label(result.outcome)}</span>
              </div>
              <p className="mt-2">{result.explanation}</p>
              <p className="clinical-numeric mt-2 text-xs text-clinical-ink-secondary">Evaluated inputs &middot; {result.matched.length} matched / {result.unmatched.length} unmatched / {result.unresolved.length} unresolved</p>
            </> : error ? <p className="rounded border border-clinical-alarm/40 bg-clinical-alarm-tint p-3 font-medium text-clinical-alarm-deep">{error}</p> : <p className="text-clinical-ink-secondary">Run a fixture to see its outcome and explanation.</p>}
          </div>
        </section>
      </div>
      {result && <section className={panel + " mt-5"}>
        <h2 className={heading}>Evaluation trace</h2>
        <div className="overflow-hidden rounded border border-clinical-rule">
          <ol className="divide-y divide-clinical-rule">{result.trace.map(step => <li key={step.path} className="grid items-start gap-2 px-4 py-3 hover:bg-clinical-sheet md:grid-cols-[1fr_2fr_auto_3fr]">
            <code className="rounded bg-clinical-sunken px-1.5 py-0.5 font-mono text-xs text-clinical-ink">{step.path}</code>
            <span>{step.test}{step.actual && <span className="block text-xs text-clinical-ink-secondary">Recorded: {label(step.actual)}</span>}</span>
            <span className={"inline-flex w-fit rounded border px-2 py-0.5 text-xs font-semibold capitalize " + outcomeBadge(step.outcome)}>{label(step.outcome)}</span>
            <span className="text-clinical-ink-secondary">{step.reason}</span>
          </li>)}</ol>
        </div>
        <p className="mt-4 break-all font-mono text-xs text-clinical-ink-muted">Engine {result.engineVersion} &middot; Release SHA-256 {result.releaseDigest}</p>
      </section>}
    </> : error ? <p role="alert">{error} <button className="underline" onClick={() => location.reload()}>Retry</button></p> :
      <RuleLabSkeleton />}
  </main>;
}
