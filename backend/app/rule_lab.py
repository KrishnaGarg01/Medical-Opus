"""Stateless development routes. Only bundled, pinned software fixtures can run."""
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException
from pydantic import Field, model_validator

from .clinical_packs import KNOWLEDGE, Definition, Text, Version, unique, verified_json
from .rule_evaluator import ENGINE_VERSION, Evaluation, Expression, State, _evaluate

LAB_PIN = "506e390e8c278eb9520fce433acde2c9711f6ab98bbbfff54f5d9999d4b307d1"
LabId = Annotated[str, Field(pattern=r"^lab-[a-z0-9-]+$")]


class LabSource(Definition):
    sourceId: LabId
    title: Text
    locator: Text
    edition: Text


class Fixture(Expression):
    ruleId: LabId
    condition: Text
    availability: Literal["fixture", "blocked"]


class Laboratory(Definition):
    knowledgeReleaseId: Literal["fictional-lab-1.0.0"]
    packVersion: Version
    findings: dict[LabId, Text] = Field(min_length=1)
    sources: list[LabSource] = Field(min_length=1)
    rules: list[Fixture] = Field(min_length=1)

    @model_validator(mode="after")
    def check_links(self):
        sources = unique((s.sourceId for s in self.sources), "source")
        unique((r.ruleId for r in self.rules), "rule")
        for rule in self.rules:
            inputs = unique((c.findingId for tree in (rule.appliesWhen, rule.criteria)
                             for c in tree.leaves()), "input")
            if not inputs <= self.findings.keys():
                raise ValueError("Undeclared fixture input")
            if not unique(rule.sourceIds, "reference") <= sources:
                raise ValueError("Unresolved fixture reference")
        return self


class Run(Definition):
    ruleId: LabId
    observations: dict[LabId, State]


class Result(Evaluation):
    ruleId: LabId
    ruleVersion: Version
    knowledgeReleaseId: Text
    packVersion: Version
    engineVersion: Text
    releaseDigest: Text
    sources: list[LabSource]
    observations: dict[LabId, State]


def load_lab() -> Laboratory:
    try:
        return Laboratory.model_validate_json(verified_json(KNOWLEDGE / "rule-lab.json", LAB_PIN))
    except (OSError, ValueError) as exc:
        raise HTTPException(503, "Fictional release unavailable or integrity check failed.") from exc


router = APIRouter(prefix="/api/dev/rule-lab", tags=["Development fixtures"])


@router.get("")
def catalogue() -> Laboratory:
    return load_lab()


@router.post("/evaluate")
def evaluate(request: Run) -> Result:
    lab = load_lab()
    rule = next((r for r in lab.rules if r.ruleId == request.ruleId), None)
    if not rule:
        raise HTTPException(404, "Unknown fixture.")
    if rule.availability != "fixture":
        raise HTTPException(403, "Blocked demonstration rule. No criteria were evaluated.")
    if request.observations.keys() - lab.findings.keys():
        raise HTTPException(422, "Only declared fictional markers are accepted.")
    inputs = {key: request.observations.get(key, "not_assessed") for key in lab.findings}
    result = _evaluate(rule, inputs)
    return Result(**result.model_dump(), ruleId=rule.ruleId, ruleVersion=rule.ruleVersion,
                  knowledgeReleaseId=lab.knowledgeReleaseId, packVersion=lab.packVersion,
                  releaseDigest=LAB_PIN, engineVersion=ENGINE_VERSION, observations=inputs,
                  sources=[s for s in lab.sources if s.sourceId in rule.sourceIds])

