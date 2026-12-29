# Medical Opus — connected academic demonstration

**Synthetic cases and fictional rules only. Not for clinical use.** No login, real patient data, medical thresholds, diagnosis, prescribed treatment, or measured clinical accuracy. The eight real-condition pathways are catalogue entries, not implemented clinical rules. The original 20 UI scenarios remain available from the mode selector.

## Quick start (Windows PowerShell, project root)

If not created previously:

```powershell
python -m venv backend/.venv
```

Install the minimal dependency set (no Docker or PostgreSQL needed):

```powershell
.\backend\.venv\Scripts\python.exe -m pip install -r backend/requirements-demo.txt
.\backend\.venv\Scripts\python.exe -m unittest discover -s backend/tests -v
npm run build
```

Terminal 1 (leave running):

```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

Terminal 2 (leave running):

```powershell
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open http://127.0.0.1:5173 . Swagger UI: http://127.0.0.1:8000/docs .

## Demonstration

1. Connected demo > New synthetic encounter. Notice both sample signs start unassessed.
2. Answer No to each sample safety question. The fictional condition ledger becomes visible, initially missing information. Record several Yes/No/Unknown/Skip answers. Watch the question and revision change.
3. Expand Synthetic Condition A/B/C for the supporting, contradicting and missing sample evidence.
4. Show audit history. Reload the webpage, select the saved encounter from the dropdown, and show that revision and findings persist.
5. Create another encounter; answer Yes to the first sample safety sign. The red alert appears; routine assessment is blocked. Answer the second safety question if pending. Unknown is also a blocking condition, not an absent sign.
6. Choose the outside-scope demonstration. Assessment is unavailable. Return to the 20 existing fixture scenarios for other defensive UI states.

## Architecture

React/TypeScript -> FastAPI request validation -> fictional deterministic rules and adaptive question scheduler -> SQL transactions -> immutable AssessmentSnapshot v1.3 and command audit. Three SQLite tables: encounter, assessment_revision, command_audit. Audit and snapshot updates share a transaction, and stale revisions are rejected. SQLite is used directly through Python's standard sqlite3 module to minimize dependency and setup risk for the deadline. Database file lives at backend/data/medical_opus.sqlite3 and is ignored by Git, including its journal files. Override with MEDICAL_OPUS_DB_PATH if required.

API:
- GET /api/health
- GET /api/catalogue
- GET, POST /api/encounters
- GET /api/encounters/{encounter_id}
- POST /api/encounters/{encounter_id}/commands
- GET /api/encounters/{encounter_id}/history

The API accepts only preset selection, fictional findings, and typed commands. It rejects arbitrary patient fields. The local-only demo has no authentication. Do not expose it over the network or use it with real clinical data. Real condition rules, clinician review, independent validation, secure clinician workflow, PostgreSQL migration, and production deployment remain future work.

## Verification

The patch was built against the project's existing frontend snapshot. Automated backend tests (12) and the frontend production build passed on Python 3.12 and Node 24 in the preparation environment. Frontend lint passed with two existing fast-refresh warnings. Browser-level interactive verification could not be completed in that environment because its Chromium binary was unavailable. Run the demonstration on your Windows computer before presenting.
