# Medical Opus

B.Tech major project | Explainable decision support for adult acute febrile illness

**Local academic prototype. Use synthetic data only. Clinical assessment is disabled.**
The connected demonstration evaluates fictional findings against fictional conditions.
The Clinical Knowledge Library is read-only. Its draft content has no role in
question selection, screening or assessment. No clinical performance has been established.

## Run the demonstration on Windows

From the repository root in PowerShell, after installation, run

```powershell
.\backend\.venv\Scripts\python.exe .\demo.py
```

Keep the terminal open. The launcher checks dependencies and ports, starts
FastAPI and Vite on loopback, checks synthetic API health and frontend readiness,
then opens [Medical Opus](http://127.0.0.1:5173/) in your default browser.
Use `--no-browser` to open the link yourself. Press **Enter**
in the launcher terminal to stop both services. Closing a browser tab leaves them running.

- If port 8000 or 5173 is unavailable, the launcher exits. Close your own previous
  demo from its terminal if appropriate. Leave unrelated processes alone.
- If setup is incomplete, use the installation commands below. Avoid reinstalling
  packages immediately before presenting if the current installation already works.
- If the browser does not open, use the link above. Check
  [API health](http://127.0.0.1:8000/api/health) and the terminal for startup errors.
- The application runs locally after installation. External source documents require internet access.

## First-time setup

The evaluation environment uses Windows, Python 3.14 and Node.js 24 with npm.
Install Python with the Windows Python launcher and install Node.js before running
these commands in the project root. No virtual environment activation is needed.

```powershell
py -3.14 -m venv backend\.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-demo.txt
npm.cmd ci
.\backend\.venv\Scripts\python.exe .\demo.py
```

The minimal Python requirements are unpinned. The npm lockfile supplies the
frontend versions. SQLite is included with Python. No database server, API key
or account is required.

For development without the launcher, run the following commands in **separate**
terminals instead. Use the same working directory for both.

```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

## Evaluation walkthrough

1. **Dashboard**. Show the API connection, actual saved count and populated pack
   coverage. The recent list shows up to five encounters in last-updated order.
2. **Start New Synthetic Encounter**. The two sample safety signs begin unassessed.
   Choose **No** and **Record answer** for each. Routine questions unlock only
   when both are absent. Record a routine answer, then expand a fictional
   condition to inspect supporting, contradicting or missing information.
3. **Show audit history**. Note the encounter ID and revision. In **Saved encounters**,
   search for the ID, reopen it and compare findings and audit events. Reloading
   or restarting with the same database preserves the saved revisions.
4. **New synthetic encounter**. Record **Yes** for a safety sign and **No** for the
   other. Show the paused differential and the unevaluated conditions. Repeat
   with **Unknown** to demonstrate that uncertainty is distinct from absence.
   **Outside-scope demo** shows a separate blocked pathway.
5. **Clinical Knowledge Library**. Select Dengue and inspect a candidate question,
   evidence explanation, section locator and source. Switch conditions and show
   the draft and assessment-disabled notices.
6. **Development scenarios**. The 20 static UI fixtures exercise screening,
   interview, missing evidence and defensive display states. Preview commands
   do not write to SQLite.

## Architecture and implemented scope

- **Frontend** - React, TypeScript, Vite and Tailwind CSS. The UI renders
  [AssessmentSnapshot v1.3](src/contracts/assessment.ts) and sends typed commands.
  Dashboard metrics come from the API. Search and filtering run on saved summaries.
- **Backend** - [FastAPI](backend/app/main.py) validates requests. The
  [deterministic simulator](backend/app/engine.py) uses only the fictional
  [demo definitions](backend/app/knowledge.py) for decisions. It schedules
  questions and returns evidence with rule and source identifiers.
- **Storage** - [SQLite repository](backend/app/database.py) records encounter
  state, immutable assessment revisions and command audits in transactions.
  Outdated revisions are rejected. The default file is
  `backend/data/medical_opus.sqlite3`. Startup creates missing tables and
  preserves existing data. To rehearse separately, set
  `$env:MEDICAL_OPUS_DB_PATH = "$env:TEMP\opus-practice.sqlite3"` before launch.
  Open a fresh PowerShell session to return to the default path.
- **Draft knowledge** - [Pydantic schema](backend/app/clinical_packs.py) validates
  [release adult-fever-0.3.0](backend/knowledge/adult-fever.json). Eight packs
  cover Dengue, Malaria, Scrub typhus, Enteric fever (Typhi and Paratyphi),
  Leptospirosis, Chikungunya, Influenza and COVID-19. The release contains
  79 candidate findings, 79 candidate questions and 14 linked sources.
  Only catalogue IDs and labels appear in the simulator's unassessed entries.

## Local API

[Interactive API documentation](http://127.0.0.1:8000/docs) is available while the backend runs.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Synthetic mode, database and engine metadata |
| GET | `/api/catalogue` | Condition names and review status |
| GET | `/api/clinical-knowledge` | Read-only pack definitions and references |
| GET | `/api/encounters` | Saved encounter summaries |
| POST | `/api/encounters` | Create a standard or outside-scope synthetic encounter |
| GET | `/api/encounters/{encounter_id}` | Current persisted snapshot |
| POST | `/api/encounters/{encounter_id}/commands` | Submit a revision-checked command |
| GET | `/api/encounters/{encounter_id}/history` | Command audit in revision order |

## Verification

```powershell
.\backend\.venv\Scripts\python.exe -m unittest discover -s backend/tests -v
npm.cmd run build
npm.cmd run lint
git diff --check
```

The backend tests use temporary databases. They cover persistence, stale commands,
safety gates, unknown answers, evidence links, draft isolation and API behavior.
The build checks TypeScript and bundles the frontend. Use the walkthrough for
browser verification. These checks do not establish clinical validity.

## Limitations

Use only on a local development machine. The demo has no authentication,
production access controls or clinician approval workflow. Do not expose it to
a network or enter real patient details. Draft observations are incomplete and
require independent clinical review. There is no real diagnosis, risk prediction,
treatment advice or clinical clearance. Manual resumption of a paused assessment
is disabled. The fixture previews and executable synthetic examples are separate
from any future clinical implementation.
