import { useEffect, useState } from "react";
import { GlyphArrowRight, GlyphPlus, GlyphRefresh, GlyphSearch } from "@/components/clinical/ClinicalIcons";
import { SkeletonBlock, TableSkeleton } from "@/components/clinical/Skeleton";
import { api, type EncounterSummary } from "@/lib/api/client";

const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const field = "min-h-10 rounded-sm border border-clinical-control bg-clinical-paper px-3 text-sm hover:border-clinical-action focus:border-clinical-action";
const link = "inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-clinical-action hover:text-clinical-action-hover hover:underline underline-offset-4";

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
  const columns = "gap-2 md:grid-cols-[minmax(0,2.1fr)_9rem_1fr_1fr_5.5rem_5rem] md:items-center md:gap-4";
  return (
    <div className="clinical-surface overflow-hidden">
      <div aria-hidden className={columns + " hidden border-b border-clinical-rule bg-clinical-sunken/80 px-5 py-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-ink-secondary md:grid"}>
        <span>Encounter ID</span>
        <span>Preset</span>
        <span>Created</span>
        <span>Last updated</span>
        <span>Revision</span>
        <span className="text-right">Action</span>
      </div>
      <ul className="divide-y divide-clinical-rule">
        {rows.map(row => (
          <li key={row.encounterId}>
            <a href={"#workspace/" + row.encounterId} className={columns + " grid px-5 py-3.5 text-sm hover:bg-clinical-selected/55"}>
              <span className="break-all font-mono text-xs font-medium text-clinical-action hover:underline underline-offset-2">{row.encounterId}</span>
              <span>
                <span className={row.preset === "standard"
                  ? "inline-flex items-center rounded-sm border border-clinical-action/25 bg-clinical-selected px-2 py-0.5 text-xs font-medium text-clinical-action"
                  : "inline-flex items-center rounded-sm border border-clinical-unsure/25 bg-clinical-unsure-tint px-2 py-0.5 text-xs font-medium text-clinical-unsure"}>
                  {preset(row)}
                </span>
              </span>
              <span className="text-xs text-clinical-ink-secondary"><span className="font-medium text-clinical-ink md:sr-only">Created </span>{timestamp(row.createdAt)}</span>
              <span className="text-xs text-clinical-ink-secondary"><span className="font-medium text-clinical-ink md:sr-only">Updated </span>{timestamp(row.updatedAt)}</span>
              <span>
                <span className="clinical-numeric inline-flex items-center rounded-sm bg-clinical-sunken px-2 py-0.5 font-mono text-xs font-medium text-clinical-ink">
                  <span className="md:sr-only">Revision </span>v{row.revision}
                </span>
              </span>
              <span className="flex items-center gap-1 font-semibold text-clinical-action md:justify-end">
                Open <GlyphArrowRight size={14} />
              </span>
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
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <header className="clinical-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-clinical-action">Adult acute febrile illness</p>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-clinical-ink sm:text-4xl">{dashboard ? "Dashboard" : "Saved encounters"}</h1>
            <p className="mt-2.5 text-sm leading-relaxed text-clinical-ink-secondary">
              Educational intake collects structured observations only. The separate synthetic workspace evaluates fictional signs and conditions.
            </p>
            <a className={link + " mt-3"} href="#intake">
              View saved educational intakes <GlyphArrowRight size={14} />
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a href="#intake/new" className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-clinical-action px-5 py-2.5 text-sm font-semibold text-clinical-paper hover:bg-clinical-action-hover">
              <GlyphPlus size={16} /> New Patient Intake
            </a>
            <button disabled={creating} onClick={start} className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-clinical-control bg-clinical-paper px-4 py-2.5 text-sm font-semibold text-clinical-action hover:border-clinical-action hover:bg-clinical-selected disabled:opacity-60">
              <GlyphPlus size={16} />{creating ? "Starting encounter..." : "Start New Synthetic Encounter"}
            </button>
          </div>
        </div>
      </header>
      {error && <p role="alert" className="mt-4 rounded-sm border border-clinical-alarm/50 bg-clinical-alarm-tint px-4 py-3 text-sm font-medium text-clinical-alarm-deep">{error}</p>}
      {dashboard && (
        <>
          <dl className="clinical-surface mt-6 grid divide-y divide-clinical-rule sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-ink-secondary">Saved encounters</dt>
              <dd className="clinical-numeric mt-2 font-serif text-3xl font-semibold text-clinical-ink">
                {encounters?.data ? rows.length : encounters ? "Unavailable" : <SkeletonBlock className="my-1.5 h-7 w-12" />}
              </dd>
              <p className="mt-1 text-xs text-clinical-ink-muted">Synthetic cases persisted in SQLite</p>
            </div>
            <div className="p-5">
              <dt><a href="#library" className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-action hover:underline underline-offset-2">Knowledge packs <GlyphArrowRight size={12} /></a></dt>
              <dd className="clinical-numeric mt-2 font-serif text-3xl font-semibold text-clinical-ink">
                {packs ? packs.filter(p => p.findings.length).length + " / " + packs.length : library ? "Unavailable" : <SkeletonBlock className="my-1.5 h-7 w-16" />}
              </dd>
              <p className="mt-1 text-xs text-clinical-ink-muted">Draft read-only reference library</p>
            </div>
            <div className="p-5">
              <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-ink-secondary">Local backend</dt>
              <dd role="status" className="mt-2 flex items-center gap-2 font-serif text-3xl font-semibold text-clinical-ink">
                {health ? (
                  <>
                    <span className={"size-2 rounded-full " + (health.data ? "bg-clinical-action" : "bg-clinical-alarm")} />
                    {health.data ? "Connected" : "Unavailable"}
                  </>
                ) : (
                  <SkeletonBlock className="my-1.5 h-7 w-32" />
                )}
              </dd>
              <p className="mt-1 text-xs text-clinical-ink-muted">
                {health?.data ? `Engine ${health.data.engineVersion} · ${health.data.knowledgeReleaseId}` : "FastAPI loopback service"}
              </p>
            </div>
          </dl>

          <section aria-labelledby="module-index-heading" className="clinical-surface mt-6 overflow-hidden">
            <div className="border-b border-clinical-rule bg-clinical-sunken/80 px-5 py-2.5">
              <h2 id="module-index-heading" className="text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-ink-secondary">
                Prototype modules
              </h2>
            </div>
            <ul className="divide-y divide-clinical-rule">
              {[
                {
                  href: "#intake",
                  title: "Educational patient intake",
                  scope: "Observation only",
                  description: "Register fictional adult profiles and collect structured observations with revision tracking and print review.",
                  cta: "Open intakes",
                },
                {
                  href: "#library",
                  title: "Clinical Knowledge Library",
                  scope: "Read only",
                  description: "Browse draft febrile-illness condition packs, candidate questions, observation states, and guideline citations.",
                  cta: "Browse library",
                },
                {
                  href: "#fixtures",
                  title: "Development scenarios",
                  scope: "20 UI fixtures",
                  description: "Inspect screening safety gates, missing evidence states, defensive views, and the dev Rule Validation Laboratory.",
                  cta: "Explore scenarios",
                },
              ].map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="grid gap-2 px-5 py-4 hover:bg-clinical-selected/40 md:grid-cols-[16rem_1fr_auto] md:items-center md:gap-6">
                    <div>
                      <span className="block font-serif text-lg font-semibold text-clinical-ink">{item.title}</span>
                      <span className="mt-0.5 inline-block text-[0.6875rem] font-semibold uppercase tracking-wider text-clinical-ink-muted">{item.scope}</span>
                    </div>
                    <p className="text-sm text-clinical-ink-secondary">{item.description}</p>
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-clinical-action md:justify-end">
                      {item.cta} <GlyphArrowRight size={14} />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      <section aria-label="Encounter list" className="mt-8">
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <h2 className="mr-auto font-serif text-2xl font-semibold">{dashboard ? "Recent encounters" : "Encounter register"}</h2>
          <button className={link} onClick={() => setAttempt(n => n + 1)}><GlyphRefresh size={14} /> Refresh</button>
          {dashboard && <a className={link} href="#saved">View all <GlyphArrowRight size={14} /></a>}
        </div>
        {!dashboard && (
          <div className="clinical-surface mb-4 flex flex-wrap items-end gap-3 p-4 text-sm">
            <label className="grid min-w-0 flex-auto gap-1.5 font-medium text-clinical-ink-secondary">
              <span className="text-[0.6875rem] font-semibold uppercase tracking-wider">Search saved encounters</span>
              <span className="relative flex items-center">
                <GlyphSearch size={15} className="pointer-events-none absolute left-3 text-clinical-ink-muted" />
                <input type="search" className={field + " w-full min-w-0 pl-9"} placeholder="ID, date, preset or revision" value={query} onChange={e => setQuery(e.target.value)} />
              </span>
            </label>
            <label className="grid gap-1.5 font-medium text-clinical-ink-secondary">
              <span className="text-[0.6875rem] font-semibold uppercase tracking-wider">Preset</span>
              <select className={field} value={filter} onChange={e => setFilter(e.target.value)}>
                <option value="">All presets</option><option value="standard">Standard</option><option value="outside_scope">Outside scope</option>
              </select>
            </label>
            <button className={link + " px-2"} onClick={() => { setFilter(""); setQuery(""); }}>Clear filters</button>
            {encounters?.data && <span role="status" className="clinical-numeric rounded-sm bg-clinical-sunken px-2.5 py-2 text-xs font-semibold text-clinical-ink-secondary">{visible.length} of {rows.length}</span>}
          </div>
        )}
        {!encounters ? <TableSkeleton rows={dashboard ? 4 : 6} />
          : encounters.error ? <p role="alert" className="rounded-sm border border-clinical-alarm/50 bg-clinical-alarm-tint p-4 text-sm text-clinical-alarm-deep">{encounters.error} Use Refresh to retry.</p>
          : visible.length ? <EncounterRows rows={visible} />
          : <div className="clinical-surface p-10 text-center">
              <p className="text-sm font-medium text-clinical-ink">{rows.length ? "No matching encounters." : "No saved encounters yet."}</p>
              <p className="mt-1 text-xs text-clinical-ink-secondary">{rows.length ? "Try clearing the search or preset filters." : "Start a synthetic encounter to create the first record."}</p>
            </div>}
      </section>
    </main>
  );
}
