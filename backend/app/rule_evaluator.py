"""Pure three-valued expression evaluation. No patient, storage or API imports."""
from typing import Literal, Protocol

from pydantic import Field, TypeAdapter

from .clinical_packs import Criterion, Definition, Group, Id, Release, Version

ENGINE_VERSION = "logic-1.0.0"
State = Literal["present", "absent", "unknown", "not_assessed"]
Truth = Literal["matched", "not_matched", "indeterminate"]
Outcome = Literal["matched", "not_matched", "indeterminate", "not_applicable"]
OBSERVATIONS = TypeAdapter(dict[Id, State])


class Expression(Definition):
    ruleId: Id
    ruleVersion: Version
    sourceIds: list[Id] = Field(min_length=1)
    appliesWhen: Group
    criteria: Group


class Trace(Definition):
    path: str
    test: str
    actual: State | None
    outcome: Truth
    reason: str


class Evaluation(Definition):
    outcome: Outcome
    explanation: str
    trace: list[Trace]
    matched: list[Id]
    unmatched: list[Id]
    unresolved: list[Id]


def _evaluate(expression: Expression, observations: dict[str, State]) -> Evaluation:
    """Internal kernel. Only the verified fixture adapter dispatches here."""
    if not isinstance(expression, Expression):
        raise TypeError("An executable expression is required")
    values = OBSERVATIONS.validate_python(observations, strict=True)
    trace = []
    partitions = {"matched": [], "not_matched": [], "indeterminate": []}

    def visit(node: Criterion | Group, path: str) -> Truth:
        if isinstance(node, Criterion):
            actual = values.get(node.findingId, "not_assessed")
            if actual in ("unknown", "not_assessed"):
                result = "indeterminate"
                reason = "Answer unknown." if actual == "unknown" else "No observation recorded."
            elif actual == node.state:
                result, reason = "matched", "Recorded state equals the required state."
            else:
                result, reason = "not_matched", "Recorded state differs from the required state."
            partitions[result].append(node.findingId)
            trace.append(Trace(path=path, test=f"{node.findingId} = {node.state}",
                               actual=actual, outcome=result, reason=reason))
            return result

        # Visit every child for a complete trace even when one decides the group.
        results = [visit(child, f"{path}.{i}") for i, child in enumerate(node.criteria, 1)]
        if node.operator == "AND" and "not_matched" in results:
            result, reason = "not_matched", "At least one required child did not match."
        elif node.operator == "OR" and "matched" in results:
            result, reason = "matched", "At least one alternative matched."
        elif "indeterminate" in results:
            result, reason = "indeterminate", "Unresolved children prevent a decision."
        elif node.operator == "AND":
            result, reason = "matched", "All required children matched."
        else:
            result, reason = "not_matched", "No alternative matched."
        trace.append(Trace(path=path, test=node.operator, actual=None, outcome=result, reason=reason))
        return result

    scope = visit(expression.appliesWhen, "scope")
    if scope == "not_matched":
        outcome, explanation = "not_applicable", "Scope did not match. Criteria were not evaluated."
    elif scope == "indeterminate":
        outcome, explanation = scope, "Scope is unresolved. Criteria were not evaluated."
    else:
        outcome = visit(expression.criteria, "criteria")
        explanation = "Scope matched. " + trace[-1].reason
    return Evaluation(outcome=outcome, explanation=explanation, trace=trace,
                      matched=partitions["matched"], unmatched=partitions["not_matched"],
                      unresolved=partitions["indeterminate"])


class ClinicalRuleProvider(Protocol):
    """Future trust boundary. No intake or simulator route uses this interface."""

    def evaluate(self, release: Release, condition_id: str, rule_id: str,
                 observations: dict[str, State]) -> Evaluation: ...


class DisabledClinicalProvider:
    def evaluate(self, release: Release, condition_id: str, rule_id: str,
                 observations: dict[str, State]) -> Evaluation:
        pack = next((p for p in release.packs if p.conditionId == condition_id), None)
        rule = next((r for r in pack.rules if r.ruleId == rule_id), None) if pack else None
        if not pack or not rule or pack.reviewStatus != "approved" or rule.reviewStatus != "approved":
            raise PermissionError("Clinical rule unavailable or unapproved.")
        raise PermissionError("No independent trust verifier installed. Clinical execution disabled.")

