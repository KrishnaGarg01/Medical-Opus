"""Medical Opus local-only synthetic API."""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from .database import Repository
from .intake import initialize_intake, intake_router
from .engine import CommandRejected
from .knowledge import CLINICAL_RELEASE, RELEASE_ID, ENGINE_VERSION
from .schemas import Command, CreateEncounter

def create_app(db_path=None, *, development=False):
    repo = Repository(db_path)
    @asynccontextmanager
    async def lifespan(app):
        repo.initialize()
        initialize_intake(repo)
        yield

    app = FastAPI(title="Medical Opus — Synthetic Prototype", version="1.0.0",
                  description="Educational synthetic encounters only. Not for clinical use.", lifespan=lifespan)
    app.include_router(intake_router(repo))
    if development:
        from .rule_lab import router as lab_router
        app.include_router(lab_router)
    app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
                       allow_methods=["GET", "POST"], allow_headers=["Content-Type"])
    @app.exception_handler(CommandRejected)
    async def rejected(_, error):
        return JSONResponse(status_code=error.status, content={"detail": error.message})
    @app.get("/api/health")
    def health():
        repo.list()
        return {"status": "ok", "mode": "synthetic", "database": "sqlite",
                "knowledgeReleaseId": RELEASE_ID, "engineVersion": ENGINE_VERSION}
    @app.get("/api/catalogue")
    def catalogue():
        return [{"conditionId": p.conditionId, "label": p.label,
                 "reviewStatus": p.reviewStatus, "implementationStatus": "planned"}
                for p in CLINICAL_RELEASE.packs]
    @app.get("/api/clinical-knowledge")
    def clinical_knowledge():
        # Only authoring metadata is public. Review status never enables assessment.
        return {
            **CLINICAL_RELEASE.model_dump(mode="json", exclude={"packs": {"__all__": {
                "rules", "validation", "approval", "applicability",
            }}}),
            "assessmentEnabled": False,
            "findingStates": ["present", "absent", "unknown", "not_assessed"],
        }

    @app.get("/api/encounters")
    def encounters():
        return repo.list()
    @app.post("/api/encounters", status_code=201)
    def create(request: CreateEncounter):
        return repo.create(request.preset)
    @app.get("/api/encounters/{encounter_id}")
    def encounter(encounter_id: str):
        return repo.current(encounter_id)
    @app.get("/api/encounters/{encounter_id}/history")
    def history(encounter_id: str):
        return repo.history(encounter_id)
    @app.post("/api/encounters/{encounter_id}/commands")
    def command(encounter_id: str, request: Command):
        return repo.command(encounter_id, request.model_dump())
    return app

app = create_app()
