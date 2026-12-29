import { useEffect, useState } from "react";
import { GlyphArrowRight, GlyphHistory, GlyphPlus, GlyphRefresh } from "@/components/clinical/ClinicalIcons";
import { WorkspaceSkeleton } from "@/components/clinical/Skeleton";
import { api, type AuditEvent, type EncounterPreset } from "@/lib/api/client";
import type { AssessmentSnapshot, EncounterCommand } from "@/contracts/assessment";
import { EncounterWorkspace } from "./EncounterWorkspace";

const button = "inline-flex min-h-10 items-center gap-1.5 rounded-sm border border-clinical-control bg-clinical-paper px-3 py-2 text-sm font-medium text-clinical-ink hover:border-clinical-action hover:bg-clinical-sheet disabled:opacity-50";
const primary = "inline-flex min-h-10 items-center gap-1.5 rounded-sm bg-clinical-action px-4 py-2 text-sm font-semibold text-clinical-paper hover:bg-clinical-action-hover disabled:opacity-50";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Request unsuccessful.";
}

export function LiveEncounter({ encounterId }: { encounterId?: string }) {
  const [snapshot, setSnapshot] = useState<AssessmentSnapshot | null>(null);

  const [history, setHistory] = useState<AuditEvent[]>([]);
  const [online, setOnline] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);

  const [attempt, setAttempt] = useState(0);

  function refresh() {
    setBusy(true);
    setError("");
    setAttempt(n => n + 1);
  }

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      let connected = false;
      try {
        await api.health();
        connected = true;
        if (cancelled) return;
        setOnline(true);
        if (encounterId) {
          const next = await api.get(encounterId);
          if (cancelled) return;
          setSnapshot(next);
          const events = await api.history(encounterId);
          if (!cancelled) setHistory(events);
        }
      } catch (e) {
        if (!cancelled) { setOnline(connected); setError(errorMessage(e)); }
      } finally {
        if (!cancelled) setBusy(false);
      }
    }
    void initialize();
    return () => { cancelled = true; };
  }, [encounterId, attempt]);

  async function create(preset: EncounterPreset) {
    setBusy(true);
    setError("");
    const route = location.hash;
    try {
      const next = await api.create(preset);
      if (route === location.hash) location.hash = "workspace/" + next.encounterId;
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  async function submit(command: EncounterCommand) {
    setBusy(true); setError("");
    try {
      const next = await api.command(command);
      setSnapshot(next);
      setOnline(true);
      setHistory([]);
      setHistory(await api.history(next.encounterId));
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  return (
    <div className="flex min-h-[calc(100dvh-7rem)] flex-col bg-clinical-sheet text-clinical-ink">
      <section aria-label="Connected demo controls" className="border-b border-clinical-rule bg-clinical-paper">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div>
            <p className="text-sm font-semibold text-clinical-ink">Synthetic encounter workspace</p>
            <p role="status" className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-clinical-ink-secondary">
              <span className={"inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 font-medium " + (online ? "bg-clinical-selected text-clinical-action" : busy ? "bg-clinical-sunken text-clinical-ink-secondary" : "bg-clinical-alarm-tint text-clinical-alarm-deep")}>
                <span className={"size-1.5 rounded-full " + (online ? "bg-clinical-action" : busy ? "bg-clinical-control" : "bg-clinical-alarm")} />
                {online ? "Local API connected" : busy ? "Checking API..." : "Local API unavailable"}
              </span>
              <span>SQLite persistence &middot; No real patient information</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button className={primary} type="button" disabled={busy} onClick={() => void create("standard")}><GlyphPlus size={15} /> New synthetic encounter</button>
            <button className={button} type="button" disabled={busy} onClick={() => void create("outside_scope")}>Outside-scope demo</button>
            <button className={button} type="button" disabled={busy} onClick={refresh}><GlyphRefresh size={14} /> {busy ? "Working..." : "Refresh"}</button>
            {snapshot && <button className={button} type="button" aria-expanded={historyOpen} disabled={busy} onClick={() => setHistoryOpen(!historyOpen)}><GlyphHistory size={14} /> {historyOpen ? "Hide" : "Show"} audit history</button>}
            <a className="inline-flex min-h-10 items-center gap-1 px-2 text-sm font-semibold text-clinical-action hover:underline underline-offset-4" href="#saved">Saved encounters <GlyphArrowRight size={14} /></a>
          </div>
        </div>
        {error && <div className="mx-auto max-w-[1600px] px-5 pb-3.5"><p role="alert" className="rounded-sm border border-clinical-alarm/50 bg-clinical-alarm-tint px-3.5 py-2.5 text-sm font-medium text-clinical-alarm-deep">{error}</p></div>}
      </section>

      {snapshot ? (
        <>
          {historyOpen && (
            <section aria-label="Saved command history" className="border-b border-clinical-rule bg-clinical-sunken/50">
              <div className="mx-auto max-w-[1600px] px-5 py-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif text-lg font-semibold">Saved command audit</h2>
                  <span className="clinical-numeric rounded bg-clinical-paper px-2.5 py-0.5 font-mono text-xs font-medium text-clinical-action border border-clinical-rule">Revision {snapshot.revision}</span>
                </div>
                <div className="clinical-surface max-h-60 overflow-auto">
                  {history.length === 0 ? <p className="p-4 text-sm text-clinical-ink-secondary">No history loaded. Refresh backend to retry.</p> : (
                    <table className="w-full text-left text-sm">
                      <thead className="sticky top-0 border-b border-clinical-rule bg-clinical-sunken text-[0.7rem] uppercase tracking-wider text-clinical-ink-secondary">
                        <tr><th className="px-4 py-2.5">Revision</th><th className="px-4 py-2.5">Event</th><th className="px-4 py-2.5">Recorded</th></tr>
                      </thead>
                      <tbody className="divide-y divide-clinical-rule">
                        {history.map(event => <tr key={event.revision} className="hover:bg-clinical-sheet">
                          <td className="clinical-numeric px-4 py-2.5 font-mono text-xs font-semibold text-clinical-action">v{event.revision}</td>
                          <td className="px-4 py-2.5 capitalize">{event.command.type.replaceAll("_", " ")}</td>
                          <td className="clinical-numeric px-4 py-2.5 text-xs text-clinical-ink-secondary">{new Date(event.createdAt).toLocaleString()}</td>
                        </tr>)}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </section>
          )}
          <EncounterWorkspace key={snapshot.encounterId} snapshot={snapshot} onCommand={submit} commandBusy={busy} />
        </>
      ) : encounterId ? (
        busy ? <WorkspaceSkeleton /> : (
          <main className="mx-auto w-full max-w-4xl px-6 py-14">
            <div className="clinical-surface p-8">
              <h1 className="font-serif text-3xl font-semibold">Encounter workspace</h1>
              <p className="mt-3 text-sm text-clinical-ink-secondary" role="status">Encounter unavailable. Refresh or choose another saved encounter.</p>
            </div>
          </main>
        )
      ) : (
        <main className="mx-auto w-full max-w-4xl px-6 py-14">
          <div className="clinical-surface p-8 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-clinical-action">Deterministic simulator</p>
            <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">Encounter workspace</h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-clinical-ink-secondary">Start a synthetic case or open a saved encounter to continue its interview and inspect the revision audit history.</p>
            <p className="mt-6 rounded-sm border border-clinical-action/35 bg-clinical-selected/55 p-4 text-sm text-clinical-ink">
              Academic prototype only. Clinical knowledge is draft and disabled; the demonstration engine uses fictional signs and conditions.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button className={primary} type="button" disabled={busy} onClick={() => void create("standard")}><GlyphPlus size={15} /> Start synthetic encounter</button>
              <button className={button} type="button" disabled={busy} onClick={() => void create("outside_scope")}>Try outside-scope demo</button>
              <a className={button} href="#saved">Browse saved encounters</a>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
