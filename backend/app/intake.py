"""Educational data collection only. No engine commands or condition evaluation."""
import json
from datetime import datetime, timezone
from typing import Annotated, Literal
from uuid import uuid4

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator

from .knowledge import CLINICAL_RELEASE
from .intake_review import (
    Focus, Questionnaire, Record, Review, Selection, State, map_sources, pack_info, select_next,
)

# Explicit aliases only. Qualifiers such as sudden onset, persistence and severity
# stay distinct. The first finding supplies the shared prompt.
GROUPS = (
    ("dengue-fever", "malaria-fever", "scrub-typhus-fever", "enteric-fever-fever",
     "leptospirosis-fever", "covid-19-fever"),
    ("chikungunya-fever", "influenza-fever"),
    ("dengue-headache", "malaria-headache", "scrub-typhus-headache", "enteric-fever-headache",
     "leptospirosis-headache", "chikungunya-headache", "influenza-headache", "covid-19-headache"),
    ("dengue-muscle", "scrub-typhus-myalgia", "chikungunya-muscle", "influenza-muscle"),
    ("dengue-joint", "chikungunya-joint-pain", "influenza-joint"),
    ("dengue-rash", "scrub-typhus-rash", "chikungunya-rash"),
    ("dengue-nausea", "chikungunya-nausea"),
    ("dengue-vomiting", "enteric-fever-vomiting", "leptospirosis-vomiting"),
    ("malaria-chills", "scrub-typhus-chills", "covid-19-chills"),
    ("malaria-confusion", "covid-19-confusion"),
    ("dengue-breathing", "malaria-breathing"),
    ("influenza-throat", "covid-19-throat"),
)
CATEGORIES = ("history", "symptom", "warning_sign")


def questionnaire():
    aliases = {fid: group[0] for group in GROUPS for fid in group}
    items = {}
    for order, pack in enumerate(CLINICAL_RELEASE.packs):
        sources = {s.sourceId: s for s in pack.sources}
        findings = {f.findingId: f for f in pack.findings}
        for question in pack.questions:
            finding = findings[question.findingId]
            key = aliases.get(finding.findingId, finding.findingId)
            item = items.setdefault(key, dict(
                id=key, category=finding.category, label=finding.label,
                prompt=question.prompt, rationale=question.rationale, origins=[],
            ))
            if item["category"] != finding.category:
                raise ValueError(f"Conflicting intake categories for {key}")
            item["origins"].append(dict(
                questionId=question.questionId, findingId=finding.findingId,
                pack=pack_info(pack, order).model_dump(mode="json"), findingLabel=finding.label,
                references=[dict(sourceId=r.sourceId, title=sources[r.sourceId].title,
                                 publisher=sources[r.sourceId].publisher,
                                 url=str(sources[r.sourceId].url), locator=r.locator)
                            for r in finding.references],
            ))
    return sorted(items.values(), key=lambda q: CATEGORIES.index(q["category"]))


QUESTIONS = questionnaire()
EXPOSURES = {q["id"] for q in QUESTIONS if q["category"] == "history"}



class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, str_strip_whitespace=True)


class MedicalHistory(Input):
    chronicConditions: State
    medications: State
    allergies: State
    priorAdmissions: State


class Profile(Input):
    displayName: Annotated[str, Field(min_length=1, max_length=60, pattern=r"^[\p{L}\p{M} .'-]+$")]
    age: Annotated[int, Field(ge=18, le=130)]
    sex: Literal["female", "male", "other", "not_recorded"]
    complaint: Annotated[str, Field(min_length=1, max_length=160, pattern=r"^[\p{L}\p{M} .,()'/-]+$")]
    feverDays: Annotated[int, Field(ge=0, le=999)] | None
    medicalHistory: MedicalHistory
    fictional: bool

    @field_validator("displayName", "complaint")
    @classmethod
    def require_words(cls, value):
        if not any(ch.isalpha() for ch in value):
            raise ValueError("Use fictional text only")
        return value

    @field_validator("fictional")
    @classmethod
    def confirm(cls, value):
        if not value:
            raise ValueError("Fictional data confirmation required")
        return value


class Registration(Profile):
    exposures: dict[str, State]

    @field_validator("exposures")
    @classmethod
    def check_ids(cls, values):
        if values.keys() - EXPOSURES:
            raise ValueError("Unknown exposure")
        return values


class IntakeRecord(Record):
    profile: Profile


class IntakeResponse(IntakeRecord):
    selection: Selection


def guided(data, focus: Focus) -> IntakeResponse:
    record = IntakeRecord.model_validate(data)
    return IntakeResponse(**data, selection=select_next(record, focus))


class Answer(Input):
    basedOnRevision: Annotated[int, Field(ge=1)]
    observationId: str
    state: State


def initialize_intake(repo):
    with repo.connection() as db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS educational_intake(
                id TEXT PRIMARY KEY, patient_ref TEXT UNIQUE NOT NULL,
                profile TEXT NOT NULL, release_id TEXT NOT NULL,
                questions TEXT NOT NULL, created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS intake_revision(
                intake_id TEXT NOT NULL REFERENCES educational_intake(id),
                revision INTEGER NOT NULL CHECK(revision >= 1),
                changes TEXT NOT NULL, recorded_at TEXT NOT NULL,
                PRIMARY KEY(intake_id, revision)
            );
        """)


def snapshot(db, eid):
    row = db.execute("SELECT * FROM educational_intake WHERE id=?", (eid,)).fetchone()
    if not row:
        raise HTTPException(404, "Educational intake not found.")
    questions = json.loads(row["questions"])
    observations = {q["id"]: "not_assessed" for q in questions}
    history = []
    for event in db.execute("SELECT * FROM intake_revision WHERE intake_id=? ORDER BY revision", (eid,)):
        changes = json.loads(event["changes"])
        observations.update(changes)
        history.append(dict(revision=event["revision"], changes=changes, recordedAt=event["recorded_at"]))
    return dict(intakeId=eid, patientRef=row["patient_ref"], profile=json.loads(row["profile"]),
                releaseId=row["release_id"], assessmentEnabled=False, questions=questions,
                observations=observations, history=history, revision=history[-1]["revision"],
                createdAt=row["created_at"], updatedAt=history[-1]["recordedAt"])


def intake_router(repo):
    router = APIRouter(prefix="/api/intakes", tags=["Educational intake"])

    @router.get("/questions", response_model=Questionnaire)
    def questions():
        return dict(releaseId=CLINICAL_RELEASE.knowledgeReleaseId, assessmentEnabled=False,
                    questions=QUESTIONS)

    @router.get("")
    def saved():
        with repo.connection() as db:
            rows = db.execute("""
                SELECT i.id, i.patient_ref, i.profile, r.revision, r.recorded_at
                FROM educational_intake i JOIN intake_revision r ON i.id=r.intake_id
                WHERE r.revision=(SELECT MAX(revision) FROM intake_revision WHERE intake_id=i.id)
                ORDER BY r.recorded_at DESC
            """)
            return [dict(intakeId=r["id"], patientRef=r["patient_ref"],
                         displayName=json.loads(r["profile"])["displayName"],
                         revision=r["revision"], updatedAt=r["recorded_at"]) for r in rows]

    @router.post("", status_code=201)
    def create(data: Registration) -> IntakeResponse:
        eid = "INT-" + uuid4().hex
        ref = "EDU-" + uuid4().hex[:12].upper()
        stamp = datetime.now(timezone.utc).isoformat()
        with repo.connection() as db:
            db.execute("INSERT INTO educational_intake VALUES (?,?,?,?,?,?)",
                       (eid, ref, data.model_dump_json(exclude={"exposures"}),
                        CLINICAL_RELEASE.knowledgeReleaseId, json.dumps(QUESTIONS), stamp))
            db.execute("INSERT INTO intake_revision VALUES (?,1,?,?)",
                       (eid, json.dumps(data.exposures), stamp))
            return guided(snapshot(db, eid), "all")

    @router.get("/{eid}")
    def current(eid: str, focus: Focus = "all") -> IntakeResponse:
        with repo.connection() as db:
            return guided(snapshot(db, eid), focus)

    @router.get("/{eid}/review")
    def review(eid: str) -> Review:
        with repo.connection() as db:
            return map_sources(IntakeRecord.model_validate(snapshot(db, eid)))

    @router.post("/{eid}/observations")
    def record(eid: str, answer: Answer, focus: Focus = "all") -> IntakeResponse:
        with repo.connection() as db:
            db.execute("BEGIN IMMEDIATE")
            intake = snapshot(db, eid)
            if answer.basedOnRevision != intake["revision"]:
                raise HTTPException(409, "Another revision was saved. Reload before editing.")
            if answer.observationId not in intake["observations"]:
                raise HTTPException(422, "Unknown intake observation.")
            if intake["observations"][answer.observationId] == answer.state:
                return guided(intake, focus)
            db.execute("INSERT INTO intake_revision VALUES (?,?,?,?)",
                       (eid, intake["revision"] + 1, json.dumps({answer.observationId: answer.state}),
                        datetime.now(timezone.utc).isoformat()))
            return guided(snapshot(db, eid), focus)

    return router
