import { useEffect, useState } from "react";
import { ArrowLeft, Play } from "lucide-react";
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
const field = "block min-h-11 w-full rounded-sm border border-clinical-control bg-clinical-paper px-3 py-2 capitalize";
const panel = "min-w-0 border border-clinical-rule bg-clinical-paper p-5";
const heading = "mb-4 font-serif text-xl font-semibold";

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

  return <main className="mx-auto max-w-6xl px-5 py-7 text-sm sm:px-8">
    <a className="inline-flex min-h-11 items-center gap-2 font-medium text-clinical-action underline" href="#fixtures">
      <ArrowLeft size={16} /> Development scenarios
    </a>
    <h1 className="font-serif text-3xl font-semibold sm:text-4xl">Rule Validation Laboratory</h1>
    <p className="my-5 border-l-4 border-clinical-action bg-clinical-selected p-4">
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
            <button className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-clinical-action px-4 font-semibold text-white hover:bg-clinical-action-hover"
              disabled={busy} onClick={run}><Play size={16} />{busy ? "Running..." : "Run fixture"}</button>
            <button className="min-h-11 font-medium underline" disabled={busy} onClick={() => { setInputs({}); clearTrace(); }}>Reset inputs</button>
          </div>
          <div role="status" className="mt-5 border-t border-clinical-rule pt-4">
            {result ? <>
              <h2 className="font-serif text-2xl font-semibold capitalize">{label(result.outcome)}</h2>
              <p className="mt-2">{result.explanation}</p>
              <p className="mt-2 text-xs">Evaluated inputs &middot; {result.matched.length} matched / {result.unmatched.length} unmatched / {result.unresolved.length} unresolved</p>
            </> : error ? <p className="font-medium text-clinical-alarm">{error}</p> : "Run a fixture to see its outcome and explanation."}
          </div>
        </section>
      </div>
      {result && <section className={panel + " mt-5"}>
        <h2 className={heading}>Evaluation trace</h2>
        <ol>{result.trace.map(step => <li key={step.path} className="grid gap-2 border-t border-clinical-rule py-3 md:grid-cols-[1fr_2fr_1fr_3fr]">
          <code className="text-xs">{step.path}</code>
          <span>{step.test}{step.actual && <span className="block text-clinical-ink-secondary">Recorded: {label(step.actual)}</span>}</span>
          <strong className="capitalize">{label(step.outcome)}</strong>
          <span>{step.reason}</span>
        </li>)}</ol>
        <p className="mt-4 break-all text-xs text-clinical-ink-secondary">Engine {result.engineVersion} &middot; Release SHA-256 {result.releaseDigest}</p>
      </section>}
    </> : error ? <p role="alert">{error} <button className="underline" onClick={() => location.reload()}>Retry</button></p> :
      <p role="status">Loading fictional fixtures...</p>}
  </main>;
}
