import { useEffect, useState } from "react";
import { api, type AuditEvent, type EncounterPreset, type EncounterSummary } from "@/lib/api/client";
import type { AssessmentSnapshot, EncounterCommand } from "@/contracts/assessment";
import { EncounterWorkspace } from "./EncounterWorkspace";

const button = "min-h-10 rounded-sm border border-clinical-control bg-clinical-paper px-3 py-2 text-sm font-medium hover:bg-clinical-sheet disabled:opacity-50";
const primary = "min-h-10 rounded-sm bg-clinical-action px-4 py-2 text-sm font-medium text-white hover:bg-clinical-action-hover disabled:opacity-50";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Request unsuccessful.";
}

export function LiveEncounter() {
  const [snapshot, setSnapshot] = useState<AssessmentSnapshot | null>(null);
  const [encounters, setEncounters] = useState<EncounterSummary[]>([]);
  const [history, setHistory] = useState<AuditEvent[]>([]);
  const [online, setOnline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.health(), api.list()]).then(([, items]) => {
      if (!cancelled) { setOnline(true); setEncounters(items); }
    }).catch((e: unknown) => {
      if (!cancelled) { setOnline(false); setError(errorMessage(e)); }
    });
    return () => { cancelled = true; };
  }, []);

  async function refresh() {
    setBusy(true); setError("");
    try {
      await api.health();
      setOnline(true);
      setEncounters(await api.list());
      if (snapshot) {
        setSnapshot(await api.get(snapshot.encounterId));
        setHistory(await api.history(snapshot.encounterId));
      }
    } catch (e) {
      setOnline(false);
      setError(errorMessage(e));
    } finally { setBusy(false); }
  }

  async function loadEncounter(presetOrId: EncounterPreset | string, create: boolean) {
    setBusy(true); setError("");
    try {
      const next = create ? await api.create(presetOrId as EncounterPreset) : await api.get(presetOrId);
      setSnapshot(next);
      setOnline(true);
      setHistory([]);
      setHistoryOpen(false);
      setEncounters(await api.list());
      setHistory(await api.history(next.encounterId));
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
      setEncounters(await api.list());
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  return (
    <div className="min-h-screen bg-clinical-sheet text-clinical-ink">
      <section aria-label="Connected demo controls" className="border-b border-clinical-rule bg-clinical-paper px-5 py-4">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Persistent synthetic encounters</p>
            <p role="status" className="text-xs text-clinical-ink-secondary">
              {online ? "Local FastAPI connected · SQLite persistence" : "Local API not confirmed"} · No real patient information
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button className={primary} type="button" disabled={busy} onClick={() => void loadEncounter("standard", true)}>New synthetic encounter</button>
            <button className={button} type="button" disabled={busy} onClick={() => void loadEncounter("outside_scope", true)}>Outside-scope demo</button>
            <button className={button} type="button" disabled={busy} onClick={() => void refresh()}>{busy ? "Working…" : "Refresh backend"}</button>
            {snapshot && <button className={button} type="button" aria-expanded={historyOpen} disabled={busy} onClick={() => setHistoryOpen(!historyOpen)}>{historyOpen ? "Hide" : "Show"} audit history</button>}
          </div>
          <label className="flex flex-wrap items-center gap-2 text-sm">
            Open saved encounter
            <select className="min-h-10 rounded-sm border border-clinical-control bg-clinical-paper px-2 text-sm" value={snapshot?.encounterId ?? ""} disabled={busy} onChange={(e) => { if (e.target.value) void loadEncounter(e.target.value, false); }}>
              <option value="">Select a saved encounter</option>
              {encounters.map(item => <option key={item.encounterId} value={item.encounterId}>{item.encounterId.slice(-8)} · Rev {item.revision} · {item.preset === "standard" ? "Standard" : "Outside scope"}</option>)}
            </select>
          </label>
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
      ) : (
        <main className="mx-auto max-w-4xl px-6 py-16">
          <h1 className="text-4xl font-semibold">Medical Opus</h1>
          <p className="mt-4 max-w-xl text-lg text-clinical-ink-secondary">Create a fictional encounter to demonstrate the real API, rule processing and persistent assessment history.</p>
          <p className="mt-6 border-l-4 border-clinical-action bg-clinical-paper p-4 text-sm">Academic prototype only. The eight clinical pathways are planned and unassessed; the demonstration engine uses fictional signs and conditions.</p>
          <button className={primary + " mt-6"} type="button" disabled={busy} onClick={() => void loadEncounter("standard", true)}>Start synthetic encounter</button>
        </main>
      )}
    </div>
  );
}
