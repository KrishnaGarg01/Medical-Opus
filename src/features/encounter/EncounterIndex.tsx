import { useEffect, useState } from "react";
import { ArrowRight, Plus, RefreshCw } from "lucide-react";
import { api, type EncounterSummary } from "@/lib/api/client";

const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const field = "min-h-11 rounded-sm border border-clinical-control bg-clinical-paper px-3 text-sm";
const link = "inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-clinical-action hover:underline";

function useResource<T>(request: () => Promise<T>, attempt: number, enabled = true) {
  const [result, setResult] = useState<{ attempt: number; data?: T; error?: string }>();
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    request().then(data => {
      if (current) setResult({ attempt, data });
    }).catch(error => {
      if (current) setResult({ attempt, error: error.message });
    });
    return () => { current = false; };
  }, [request, attempt, enabled]);
  return result?.attempt === attempt ? result : undefined;
}

function preset(row: EncounterSummary) {
  return row.preset === "standard" ? "Standard" : "Outside scope";
}

function timestamp(value: string) {
  return <time className="clinical-numeric" dateTime={value}>{date.format(new Date(value))}</time>;
}

function EncounterRows({ rows }: { rows: EncounterSummary[] }) {
  const columns = "gap-2 md:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_5rem_5rem] md:items-center md:gap-4";
  return (
    <div className="border-y border-clinical-rule bg-clinical-paper">
      <div aria-hidden className={columns + " hidden bg-clinical-sunken px-4 py-3 text-xs font-semibold text-clinical-ink-secondary md:grid"}>
        <span>Encounter ID</span><span>Preset</span><span>Created</span><span>Last updated</span><span>Revision</span>
      </div>
      <ul className="divide-y divide-clinical-rule">
        {rows.map(row => (
          <li key={row.encounterId}>
            <a href={"#workspace/" + row.encounterId} className={columns + " grid px-4 py-4 text-sm hover:bg-clinical-selected"}>
              <span className="break-all font-mono text-xs font-medium text-clinical-action">{row.encounterId}</span>
              <span>{preset(row)}</span>
              <span><span className="md:sr-only">Created </span>{timestamp(row.createdAt)}</span>
              <span><span className="md:sr-only">Updated </span>{timestamp(row.updatedAt)}</span>
              <span className="clinical-numeric"><span className="md:sr-only">Revision </span>{row.revision}</span>
              <span className="flex items-center gap-2 font-semibold text-clinical-action">Open <ArrowRight size={15} /></span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function EncounterIndex({ dashboard }: { dashboard: boolean }) {
  const [attempt, setAttempt] = useState(0);
  const encounters = useResource(api.list, attempt);
  const health = useResource(api.health, attempt, dashboard);
  const library = useResource(api.knowledge, attempt, dashboard);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const packs = library?.data?.packs;
  const rows = encounters?.data ?? [];
  const term = query.trim().toLowerCase();
  const visible = dashboard ? rows.slice(0, 5) : rows.filter(row =>
    (!filter || filter === row.preset) &&
    [row.encounterId, preset(row), row.preset, "revision " + row.revision,
      row.createdAt, row.updatedAt, date.format(new Date(row.createdAt)), date.format(new Date(row.updatedAt))]
      .some(value => value.toLowerCase().includes(term))
  );

  async function start() {
    setCreating(true);
    setError("");
    const route = location.hash;
    try {
      const next = await api.create("standard");
      if (route === location.hash) location.hash = "workspace/" + next.encounterId;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start encounter.");
    } finally { setCreating(false); }
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
      <header className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-clinical-action">Adult acute febrile illness</p>
          <h1 className="font-serif text-4xl font-semibold tracking-tight">{dashboard ? "Dashboard" : "Saved encounters"}</h1>
          <p className="mt-2 text-sm text-clinical-ink-secondary">Educational intake collects observations only. The separate simulator uses fictional rules.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a href="#intake/new" className="inline-flex min-h-12 items-center gap-2 rounded-sm bg-clinical-action px-5 py-3 text-sm font-semibold text-white hover:bg-clinical-action-hover">
            <Plus size={18} /> New Patient Intake
          </a>
          <button disabled={creating} onClick={start} className="inline-flex min-h-12 items-center gap-2 rounded-sm border border-clinical-control bg-clinical-paper px-4 py-3 text-sm font-semibold text-clinical-action hover:bg-clinical-selected disabled:opacity-60">
            <Plus size={18} />{creating ? "Starting encounter..." : "Start New Synthetic Encounter"}
          </button>
        </div>
      </header>
      <a className={link} href="#intake">View saved educational intakes <ArrowRight size={15} /></a>
      {error && <p role="alert" className="mt-4 text-sm text-clinical-alarm">{error}</p>}
      {dashboard && (
        <dl className="mt-8 grid divide-y divide-clinical-rule border-y border-clinical-rule bg-clinical-paper sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-5">
            <dt className="text-sm font-medium">Saved synthetic encounters</dt>
            <dd className="clinical-numeric mt-2 font-serif text-3xl">{encounters?.data ? rows.length : encounters ? "Unavailable" : "Loading..."}</dd>
          </div>
          <div className="p-5">
            <dt><a href="#library" className="inline-flex items-center gap-2 text-sm font-medium text-clinical-action hover:underline">Populated knowledge packs <ArrowRight size={15} /></a></dt>
            <dd className="clinical-numeric mt-2 font-serif text-3xl">{packs ? packs.filter(p => p.findings.length).length + " / " + packs.length : library ? "Unavailable" : "Loading..."}</dd>
          </div>
          <div className="p-5">
            <dt className="text-sm font-medium">Local backend</dt>
            <dd role="status" className="mt-2 flex items-center gap-2 font-serif text-3xl">
              <span className={"size-2 rounded-full " + (health?.data ? "bg-clinical-action" : "bg-clinical-control")} />
              {health?.data ? "Connected" : health ? "Unavailable" : "Checking..."}
            </dd>
          </div>
        </dl>
      )}
      <section aria-label="Encounter list" className="mt-8">
        <div className="mb-3 flex flex-wrap items-center gap-x-5">
          <h2 className="mr-auto font-serif text-2xl font-semibold">{dashboard ? "Recent encounters" : "Encounter register"}</h2>
          <button className={link} onClick={() => setAttempt(n => n + 1)}><RefreshCw size={15} /> Refresh</button>
          {dashboard && <a className={link} href="#saved">View all <ArrowRight size={15} /></a>}
        </div>
        {!dashboard && (
          <div className="mb-5 flex flex-wrap items-end gap-3 text-sm">
            <label className="grid min-w-0 flex-auto gap-1">Search saved encounters
              <input type="search" className={field + " min-w-0"} placeholder="ID, date, preset or revision" value={query} onChange={e => setQuery(e.target.value)} />
            </label>
            <label className="grid gap-1">Preset
              <select className={field} value={filter} onChange={e => setFilter(e.target.value)}>
                <option value="">All presets</option><option value="standard">Standard</option><option value="outside_scope">Outside scope</option>
              </select>
            </label>
            <button className={link} onClick={() => { setFilter(""); setQuery(""); }}>Clear filters</button>
            {encounters?.data && <span role="status" className="py-3">{visible.length} of {rows.length}</span>}
          </div>
        )}
        {!encounters ? <p role="status">Loading encounters...</p>
          : encounters.error ? <p role="alert" className="bg-clinical-alarm-tint p-4 text-sm">{encounters.error} Use Refresh to retry.</p>
          : visible.length ? <EncounterRows rows={visible} />
          : <p className="border-y border-clinical-rule bg-clinical-paper p-6 text-sm">{rows.length ? "No matching encounters. Try clearing the filters." : "No saved encounters yet. Start a synthetic encounter to create the first record."}</p>}
      </section>
    </main>
  );
}
