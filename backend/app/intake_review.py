"""Educational interview ordering and source attribution. No clinical evaluator."""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, model_validator

from .knowledge import CLINICAL_RELEASE

State = Literal["present", "absent", "unknown", "not_assessed"]
Category = Literal["warning_sign", "history", "symptom"]
Focus = Literal["all", "warning_sign", "history", "symptom"]
CATEGORY_NAMES = {"warning_sign": "candidate warning signs", "history": "exposure history",
                  "symptom": "routine symptoms"}

# Editorial links between general and qualified wording in the existing prompts.
# These pairs change order only. Every prompt remains independently answerable.
TOPICS = (
    ("dengue-fever", "chikungunya-fever"),
    ("dengue-vomiting", "dengue-persistent-vomiting"),
    ("enteric-fever-abdominal", "dengue-abdominal"),
    ("influenza-cough", "covid-19-cough"),
    ("dengue-breathing", "covid-19-breath"),
    ("dengue-rash", "enteric-fever-rash"),
)


class Contract(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Reference(Contract):
    sourceId: str
    title: str
    publisher: str
    url: HttpUrl
    locator: str


class ContextNote(Contract):
    explanation: str
    reference: Reference


class PackInfo(Contract):
    conditionId: str
    label: str
    packVersion: str
    reviewStatus: Literal["draft", "source_checked", "clinically_reviewed", "approved"]
    order: int = Field(ge=0)
    context: list[ContextNote] = Field(default_factory=list)


class Origin(Contract):
    questionId: str
    findingId: str
    references: list[Reference] = Field(min_length=1)
    pack: PackInfo | None = None
    findingLabel: str | None = None


class Question(Contract):
    id: str
    category: Category
    label: str
    prompt: str
    rationale: str
    origins: list[Origin] = Field(min_length=1)


class Revision(Contract):
    revision: int = Field(ge=1)
    changes: dict[str, State]
    recordedAt: str


class Selection(Contract):
    focus: Focus
    observationId: str | None
    reason: str
    pendingIds: list[str]


class MappedObservation(Contract):
    observationId: str
    findingId: str
    questionId: str
    label: str
    state: State
    references: list[Reference] = Field(min_length=1)


class PackReview(PackInfo):
    assessment: Literal["not_assessed"] = "not_assessed"
    observations: list[MappedObservation]


class Review(Contract):
    intakeId: str
    revision: int
    releaseId: str
    assessmentEnabled: Literal[False] = False
    packs: list[PackReview]
    unavailableOrigins: int = Field(ge=0)


class Questionnaire(Contract):
    releaseId: str
    assessmentEnabled: Literal[False]
    questions: list[Question]


class Record(Questionnaire):
    intakeId: str
    patientRef: str
    revision: int
    createdAt: str
    updatedAt: str
    observations: dict[str, State]
    history: list[Revision]

    @model_validator(mode="after")
    def validate_snapshot(self):
        keys = {q.id for q in self.questions}
        if len(keys) != len(self.questions) or keys != self.observations.keys():
            raise ValueError("Question and observation IDs must match exactly")
        if self.revision != len(self.history) or any(
            h.revision != n or not h.changes.keys() <= keys
            for n, h in enumerate(self.history, 1)
        ):
            raise ValueError("Inconsistent intake revisions")
        return self


def select_next(record: Record, focus: Focus) -> Selection:
    pending = [q for q in record.questions if record.observations[q.id] == "not_assessed"]
    keys = [q.id for q in pending]
    if not pending:
        return Selection(focus=focus, observationId=None, pendingIds=[],
                         reason="All questions have a recorded response, including any unknowns.")

    preferred = [q for q in pending if q.category == focus]
    pool = preferred or pending
    prefix = ""
    if focus != "all":
        prefix = (f"Selected focus: {CATEGORY_NAMES[focus]}. " if preferred else
                  f"No unanswered questions in {CATEGORY_NAMES[focus]}. Returning to all categories. ")

    # Rebuild links from current answers, never from superseded revisions.
    related = {}
    labels = {q.id: q.label for q in record.questions}
    for a, b in TOPICS:
        for parent, child in ((a, b), (b, a)):
            if record.observations.get(parent) == "present":
                related[child] = labels[parent]

    linked = [q for q in pool if q.id in related]
    if linked:
        choice = linked[0]
        reason = (f"You recorded Yes for {related[choice.id]}. This related question asks "
                  "about the same topic with different wording or scope. Answer it independently.")
    else:
        # Preserve questionnaire order within a category. No weighting by disease.
        choice = min(pool, key=lambda q: list(CATEGORY_NAMES).index(q.category))
        reason = (f"First unanswered question in {CATEGORY_NAMES[choice.category]} "
                  "in the saved questionnaire order.")
        if not preferred and choice.category == "warning_sign":
            reason += " Candidate warning signs come first in the default category order."
    return Selection(focus=focus, observationId=choice.id, reason=prefix + reason, pendingIds=keys)


def pack_info(pack, order):
    sources = {s.sourceId: s for s in pack.sources}
    context = [
        ContextNote(explanation=note.explanation, reference=Reference(
            sourceId=note.sourceId, title=sources[note.sourceId].title,
            publisher=sources[note.sourceId].publisher, url=sources[note.sourceId].url,
            locator=note.locator,
        )) for note in pack.notes
    ]
    return PackInfo(context=context, conditionId=pack.conditionId, label=pack.label, packVersion=pack.packVersion,
                    reviewStatus=pack.reviewStatus, order=order)


# Older saved questionnaires contain source links but no pack metadata.
# Only resolve exact release, question and finding matches.
LEGACY = {
    (CLINICAL_RELEASE.knowledgeReleaseId, q.questionId, q.findingId):
        (pack_info(pack, order), finding.label)
    for order, pack in enumerate(CLINICAL_RELEASE.packs)
    for finding in pack.findings for q in pack.questions if q.findingId == finding.findingId
}


def map_sources(record: Record) -> Review:
    packs = {}
    missing = 0
    for question in record.questions:
        for origin in question.origins:
            info, label = origin.pack, origin.findingLabel
            if info is None:
                info, label = LEGACY.get((record.releaseId, origin.questionId, origin.findingId),
                                         (None, None))
            if info is None:
                missing += 1
                continue
            if info.conditionId not in packs:
                packs[info.conditionId] = PackReview(**info.model_dump(), observations=[])
            packs[info.conditionId].observations.append(MappedObservation(
                observationId=question.id, findingId=origin.findingId, questionId=origin.questionId,
                label=label or question.label, state=record.observations[question.id],
                references=origin.references,
            ))
    return Review(intakeId=record.intakeId, revision=record.revision, releaseId=record.releaseId,
                  packs=sorted(packs.values(), key=lambda p: p.order), unavailableOrigins=missing)
