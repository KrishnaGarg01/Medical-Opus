"""Authoring schema only. No clinical execution or release authorization."""
import hashlib
import json
from pathlib import Path
from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, HttpUrl, model_validator

Text = Annotated[str, Field(min_length=1)]
Id = Annotated[str, Field(pattern=r"^[a-z][a-z0-9_-]*$")]
Version = Annotated[str, Field(pattern=r"^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$")]
Check = Literal["source_check", "clinical_review", "independent_validation"]


def unique(values, kind):
    seen = set()
    for value in values:
        if value in seen:
            raise ValueError(f"Duplicate {kind}: {value}")
        seen.add(value)
    return seen


class Definition(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, str_strip_whitespace=True)


class Approval(Definition):
    reviewerRef: Text
    approvedAt: AwareDatetime


class Reviewed(Definition):
    reviewStatus: Literal["draft", "source_checked", "clinically_reviewed", "approved"]
    approval: Approval | None

    @model_validator(mode="after")
    def check_approval(self):
        if (self.reviewStatus == "approved") != (self.approval is not None):
            raise ValueError("Only approved content must carry approval metadata")
        return self


class Validation(Definition):
    requirements: list[Check]
    reports: dict[Check, Text]

    @model_validator(mode="after")
    def check_requirements(self):
        required = unique(self.requirements, "requirement")
        if required != {"source_check", "clinical_review", "independent_validation"}:
            raise ValueError("All three validation requirements are mandatory")
        return self


class Applicability(Definition):
    population: Text
    setting: Text
    region: Text
    exclusions: list[Text]


class Reference(Definition):
    sourceId: Id
    locator: Text


class Note(Reference):
    explanation: Text


class Finding(Definition):
    findingId: Id
    label: Text
    category: Literal["history", "symptom", "warning_sign"]
    explanation: Text
    references: list[Reference] = Field(min_length=1)


class Question(Definition):
    questionId: Id
    findingId: Id
    purpose: Literal["scope", "danger_sign", "differential"]
    prompt: Text
    rationale: Text
    skippable: bool


class Source(Definition):
    sourceId: Id
    title: Text
    publisher: Text
    edition: Text
    year: int | None
    locator: Text
    url: HttpUrl | None


class Criterion(Definition):
    findingId: Id
    state: Literal["present", "absent"]


class Group(Definition):
    operator: Literal["AND", "OR"]
    criteria: list["Criterion | Group"] = Field(min_length=1)

    def leaves(self):
        for child in self.criteria:
            if isinstance(child, Criterion):
                yield child
            else:
                yield from child.leaves()

    @model_validator(mode="after")
    def check_inputs(self):
        # The current grammar deliberately permits one test per finding per tree.
        unique((c.findingId for c in self.leaves()), "criterion")
        return self


class Rule(Reviewed):
    ruleId: Id
    ruleVersion: Version
    applicability: Applicability
    allOf: list[Criterion] | None = Field(default=None, min_length=1)
    criteria: Group | None = None
    appliesWhen: Group | None = None
    reports: dict[Check, Text] = Field(default_factory=dict)
    effect: Literal["supporting", "contradicting", "danger_sign"]
    explanation: Text
    sourceIds: list[Id] = Field(min_length=1)

    @model_validator(mode="after")
    def check_structure(self):
        if (self.criteria is None) == (self.allOf is None):
            raise ValueError("Specify exactly one criteria tree or legacy allOf list")
        if self.appliesWhen and self.input_ids() & {c.findingId for c in self.appliesWhen.leaves()}:
            raise ValueError("Scope and evidence inputs must be distinct")
        return self

    def input_ids(self):
        leaves = self.criteria.leaves() if self.criteria else self.allOf
        return unique((c.findingId for c in leaves), "criterion")


class Pack(Reviewed):
    conditionId: Id
    label: Text
    packVersion: Version
    validation: Validation
    applicability: Applicability | None
    notes: list[Note] = Field(default_factory=list)
    findings: list[Finding]
    questions: list[Question]
    sources: list[Source]
    rules: list[Rule]

    @model_validator(mode="after")
    def check_content(self):
        findings = unique((f.findingId for f in self.findings), "finding")
        sources = unique((s.sourceId for s in self.sources), "source")
        unique((q.questionId for q in self.questions), "question")
        unique((r.ruleId for r in self.rules), "rule")
        categories = {f.findingId: f.category for f in self.findings}
        for ref in [*self.notes, *(ref for f in self.findings for ref in f.references)]:
            if ref.sourceId not in sources:
                raise ValueError(f"Unknown evidence source {ref.sourceId}")
        for question in self.questions:
            if question.findingId not in findings:
                raise ValueError(f"Unknown finding for {question.questionId}")
            warning = categories[question.findingId] == "warning_sign"
            if warning != (question.purpose == "danger_sign") or (warning and question.skippable):
                raise ValueError(f"Inconsistent warning question {question.questionId}")
        for rule in self.rules:
            inputs = rule.input_ids()
            if rule.appliesWhen:
                inputs.update(c.findingId for c in rule.appliesWhen.leaves())
            refs = unique(rule.sourceIds, "source reference")
            if not inputs <= findings or not refs <= sources:
                raise ValueError(f"Unresolved finding or source for {rule.ruleId}")
        required = {
            "draft": set(),
            "source_checked": {"source_check"},
            "clinically_reviewed": {"source_check", "clinical_review"},
            "approved": set(self.validation.requirements),
        }
        for rule in self.rules:
            # Legacy allOf rules may use the enclosing pack's reports.
            reports = rule.reports or (self.validation.reports if rule.allOf else {})
            if not required[rule.reviewStatus] <= reports.keys():
                raise ValueError(f"Missing validation references for {rule.ruleId}")
            if rule.criteria and rule.reviewStatus == "approved" and not rule.appliesWhen:
                raise ValueError("Approved grouped rules need machine-readable applicability")
        if not required[self.reviewStatus] <= self.validation.reports.keys():
            raise ValueError("Missing validation report references for review stage")
        if self.reviewStatus != "draft" and (not self.applicability or not self.sources):
            raise ValueError("Review requires scope and evidence")
        if self.reviewStatus == "approved" and (
            not self.rules or any(r.reviewStatus != "approved" for r in self.rules)
        ):
            raise ValueError("Approved packs require exclusively approved rules")
        return self


class Release(Definition):
    schemaVersion: Literal["2"]
    moduleId: Id
    knowledgeReleaseId: Annotated[str, Field(pattern=r"^[a-z][a-z0-9_.-]*$")]
    packs: list[Pack] = Field(min_length=1)

    @model_validator(mode="after")
    def check_catalogue(self):
        unique((p.conditionId for p in self.packs), "condition")
        return self

    def catalogue(self):
        return [{"conditionId": p.conditionId, "label": p.label} for p in self.packs]


# Byte-independent content pins detect edits, not reviewer identity or authorization.
KNOWLEDGE = Path(__file__).resolve().parents[1] / "knowledge"
CLINICAL_PIN = "77d45ecbf83cca446e49665e2e6d4bc2cc950043b8f3a581c03169cc33f3cb3d"


def verified_json(path: Path, expected: str) -> bytes:
    def distinct(pairs):
        unique((key for key, _ in pairs), "JSON key")
        return dict(pairs)

    value = json.loads(path.read_bytes(), object_pairs_hook=distinct)
    payload = json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()
    if hashlib.sha256(payload).hexdigest() != expected:
        raise ValueError(f"Release integrity mismatch: {path.name}")
    return payload


def load_release(path: Path = KNOWLEDGE / "adult-fever.json"):
    return Release.model_validate_json(verified_json(path, CLINICAL_PIN))
