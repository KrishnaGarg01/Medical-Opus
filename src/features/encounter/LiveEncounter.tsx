import { useEffect, useState } from "react";
import { api, type AuditEvent, type EncounterPreset } from "@/lib/api/client";
import type { AssessmentSnapshot, EncounterCommand } from "@/contracts/assessment";
import { EncounterWorkspace } from "./EncounterWorkspace";

const button = "min-h-10 rounded-sm border border-clinical-control bg-clinical-paper px-3 py-2 text-sm font-medium hover:bg-clinical-sheet disabled:opacity-50";
const primary = "min-h-10 rounded-sm bg-clinical-action px-4 py-2 text-sm font-medium text-white hover:bg-clinical-action-hover disabled:opacity-50";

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
    <div className="min-h-screen bg-clinical-sheet text-clinical-ink">
      <section aria-label="Connected demo controls" className="border-b border-clinical-rule bg-clinical-paper px-5 py-4">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Synthetic encounter workspace</p>
            <p role="status" className="text-xs text-clinical-ink-secondary">
              {online ? "Local API connected · SQLite persistence" : busy ? "Checking local API..." : "Local API unavailable"} · No real patient information
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button className={primary} type="button" disabled={busy} onClick={() => void create("standard")}>New synthetic encounter</button>
            <button className={button} type="button" disabled={busy} onClick={() => void create("outside_scope")}>Outside-scope demo</button>
            <button className={button} type="button" disabled={busy} onClick={refresh}>{busy ? "Working…" : "Refresh backend"}</button>
            {snapshot && <button className={button} type="button" aria-expanded={historyOpen} disabled={busy} onClick={() => setHistoryOpen(!historyOpen)}>{historyOpen ? "Hide" : "Show"} audit history</button>}
          </div>
          <a className="text-sm font-medium text-clinical-action underline" href="#saved">Open saved encounter</a>
        </div>
        {error && <p role="alert" className="mt-3 rounded-sm border border-clinical-alarm bg-clinical-alarm-tint px-3 py-2 text-sm">{error}</p>}
      </section>

      {snapshot ? (
        <>
          {historyOpen && (
            <section aria-label="Saved command history" className="border-b border-clinical-rule bg-clinical-paper px-5 py-4">
              <h2 className="mb-3 font-semibold">Saved command audit · revision {snapshot.revision}</h2>
              <div className="max-h-56 overflow-auto">
                {history.length === 0 ? <p className="text-sm">No history loaded. Refresh backend to retry.</p> : (
                  <table className="w-full text-left text-sm">
                    <thead><tr className="border-b border-clinical-rule"><th className="p-2">Revision</th><th className="p-2">Event</th><th className="p-2">Recorded</th></tr></thead>
                    <tbody>{history.map(event => <tr key={event.revision} className="border-b border-clinical-rule">
                      <td className="p-2">{event.revision}</td>
                      <td className="p-2">{event.command.type.replaceAll("_", " ")}</td>
                      <td className="p-2">{new Date(event.createdAt).toLocaleString()}</td>
                    </tr>)}</tbody>
                  </table>
                )}
              </div>
            </section>
          )}
          <EncounterWorkspace key={snapshot.encounterId} snapshot={snapshot} onCommand={submit} commandBusy={busy} />
        </>
      ) : encounterId ? (
        <main className="mx-auto max-w-4xl px-6 py-16">
          <h1 className="font-serif text-3xl">Encounter workspace</h1>
          <p className="mt-3" role="status">{busy ? "Opening saved encounter..." : "Encounter unavailable. Refresh or choose another saved encounter."}</p>
        </main>
      ) : (
        <main className="mx-auto max-w-4xl px-6 py-16">
          <h1 className="font-serif text-4xl font-semibold">Encounter workspace</h1>
          <p className="mt-4 max-w-xl text-lg text-clinical-ink-secondary">Start a synthetic case or open a saved encounter to continue its interview and review the audit history.</p>
          <p className="mt-6 border-l-4 border-clinical-action bg-clinical-paper p-4 text-sm">Academic prototype only. Clinical knowledge is draft and disabled; the demonstration engine uses fictional signs and conditions.</p>
          <button className={primary + " mt-6"} type="button" disabled={busy} onClick={() => void create("standard")}>Start synthetic encounter</button>
        </main>
      )}
    </div>
  );
}
