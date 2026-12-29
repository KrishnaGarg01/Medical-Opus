"""Deterministic simulation. No patient-specific or clinical conclusions."""
from copy import deepcopy
from datetime import datetime, timezone
from .knowledge import CATALOGUE, ENGINE_VERSION, FINDINGS, RELEASE_ID, RULES, SAFETY_IDS, SOURCE, SOURCE_ID

def now():
    return datetime.now(timezone.utc).isoformat()

def new_state(preset):
    return {"preset": preset, "findings": {}, "skipped": []}

def state_of(state, finding_id):
    return state["findings"].get(finding_id, {}).get("state", "not_assessed")

def question(finding_id, purpose, rationale):
    return {
        "questionId": "q:" + finding_id, "findingId": finding_id, "purpose": purpose,
        "prompt": "Is " + FINDINGS[finding_id].lower() + " present in this fictional case?",
        "rationale": rationale, "skippable": purpose == "differential",
        "input": {"type": "choice", "options": [
            {"optionId": "yes", "label": "Yes"}, {"optionId": "no", "label": "No"}]},
    }

def select_question(state):
    if state["preset"] == "outside_scope":
        return None
    # Safety first. Unknown is never an absent result.
    for fid in SAFETY_IDS:
        if state_of(state, fid) == "not_assessed":
            return question(fid, "danger_sign", "Synthetic safety check; not a clinical danger-sign guideline.")
    if any(state_of(state, fid) != "absent" for fid in SAFETY_IDS):
        return None
    # Prioritize an unanswered finding shared by still-compatible fictional rules.
    candidates = {}
    for rule in RULES:
        matched = all(state_of(state, fid) in (expect, "unknown", "not_assessed")
                      for fid, expect in rule["expected"].items())
        if matched:
            for fid in rule["expected"]:
                if state_of(state, fid) == "not_assessed" and fid not in state["skipped"]:
                    candidates[fid] = candidates.get(fid, 0) + 1
    # After the relevant branch, finish any remaining fictional findings.
    for fid in FINDINGS:
        if fid not in SAFETY_IDS and state_of(state, fid) == "not_assessed" and fid not in state["skipped"]:
            candidates.setdefault(fid, 0)
    if not candidates:
        return None
    fid = sorted(candidates, key=lambda f: (-candidates[f], f))[0]
    return question(fid, "differential",
        "This fictional finding is pending; the scheduler prioritizes missing information for compatible sample rules.")

def evaluate_rule(state, rule):
    supporting, contradicting, missing = [], [], []
    for fid, expected in rule["expected"].items():
        actual = state_of(state, fid)
        if actual in ("unknown", "not_assessed"):
            missing.append({"findingId": fid, "label": FINDINGS[fid], "state": actual})
            continue
        item = {
            "findingId": fid, "label": FINDINGS[fid], "state": actual,
            "explanation": "Fictional rule expected " + expected + "; recorded " + actual + ".",
            "ruleId": rule["conditionId"] + ":" + fid, "ruleVersion": "1",
            "sourceIds": [SOURCE_ID],
        }
        (supporting if actual == expected else contradicting).append(item)
    if contradicting:
        status, why = "less_likely", "One or more fictional expected findings do not match; this is not a diagnosis."
    elif missing:
        status, why = "needs_information", "The synthetic rule has missing or unknown findings."
    else:
        status, why = "supported", "All fictional rule inputs match. No real disease is inferred."
    return {"conditionId": rule["conditionId"], "label": rule["label"], "status": status,
            "statusReason": why, "supporting": supporting, "contradicting": contradicting, "missing": missing}

def snapshot(encounter_id, revision, state):
    outside = state["preset"] == "outside_scope"
    signs = [{"findingId": fid, "label": FINDINGS[fid], "state": state_of(state, fid),
              "relatedConditionIds": [], "sourceIds": [SOURCE_ID]} for fid in SAFETY_IDS]
    flagged = [x["findingId"] for x in signs if x["state"] == "present"]
    all_absent = all(x["state"] == "absent" for x in signs)
    answered = sum(x["state"] != "not_assessed" for x in signs)
    blocked = outside or not all_absent
    if outside:
        screening = {"applicability": "not_applied", "reason": "outside_population",
                     "ruleSetId": "synthetic-screen-1", "message": "Fictional outside-scope case; screening not applied."}
    else:
        progress = "not_started" if not answered else "complete" if answered == len(signs) else "incomplete"
        outcome = "danger_sign_present" if flagged else "none_identified" if all_absent else "undetermined"
        screening = {"applicability": "applied", "ruleSetId": "synthetic-screen-1", "progress": progress,
                     "outcome": outcome, "message": "Synthetic screening only. " +
                     ("A fictional sign was flagged." if flagged else
                      "Both fictional signs were recorded absent." if all_absent else "Screening remains incomplete or uncertain."),
                     "signs": signs}
    q = select_question(state)
    if q:
        interview = {"state": "question_pending", "question": q}
    elif outside:
        interview = {"state": "unavailable", "question": None, "reason": "Synthetic encounter outside the demonstration scope."}
    elif blocked:
        interview = {"state": "paused", "question": None, "reason": "Routine questions are blocked by unresolved synthetic safety checks."}
    else:
        interview = {"state": "no_further_questions", "question": None, "reason": "Synthetic interview finished; this is not clinical clearance."}
    real_unassessed = [{**row, "reason": "rules_not_available",
                        "detail": "Planned pathway; reviewed clinical rules are not available."} for row in CATALOGUE]
    sample_unassessed = [{"conditionId": row["conditionId"], "label": row["label"],
                          "reason": "outside_scope" if outside else "not_yet_evaluated",
                          "detail": "Fictional rule unavailable while scope or safety gate blocks assessment."}
                         for row in RULES] if blocked else []
    return {
        "contractVersion": "1.3", "dataOrigin": "sample", "moduleId": "synthetic-fever-demo",
        "encounterId": encounter_id, "revision": revision, "generatedAt": now(),
        "provenance": {"knowledgeReleaseId": RELEASE_ID, "engineVersion": ENGINE_VERSION, "reviewStatus": "draft", "approval": None},
        "patient": {"patientRef": "SAMPLE-" + encounter_id[-8:], "ageYears": 12 if outside else 30,
                    "sex": "not_recorded", "pregnancy": "not_assessed", "immunocompromise": "not_assessed",
                    "feverDuration": {"state": "not_assessed", "value": None, "unit": "days"}},
        "vitals": [{"vitalId": "temperature", "label": "Temperature", "state": "not_assessed", "value": None, "unit": "°C"}],
        "scope": {"status": "outside_scope" if outside else "within_scope",
                  "reasons": ["Synthetic test case predefined outside scope." if outside else
                              "Predefined fictional adult demo case; no real eligibility determination."]},
        "screening": screening,
        "differentialGate": {"state": "paused", "message": "Outside demonstration scope." if outside else
                             "A fictional safety sign is present." if flagged else "Synthetic screening must be resolved before routine assessment.",
                             "signIds": flagged} if blocked else {"state": "not_paused"},
        "interview": interview,
        "recordedFindings": [
            {"findingId": fid, "label": FINDINGS[fid], "state": val["state"], "value": None, "unit": None,
             "displayValue": val["state"].replace("_", " ").capitalize(), "recordedAt": val["recordedAt"]}
            for fid, val in state["findings"].items()
        ],
        "catalogueConditionIds": [r["conditionId"] for r in RULES] + [r["conditionId"] for r in CATALOGUE],
        "conditionOrder": {"basis": "catalogue", "note": "Fictional demonstration order; never a diagnostic probability ranking."},
        "conditions": [] if blocked else [evaluate_rule(state, row) for row in RULES],
        "notAssessed": sample_unassessed + real_unassessed,
        "otherCausesNotice": "All clinical pathways remain unassessed. Synthetic data only; not for clinical use.",
        "sources": [SOURCE],
    }

class CommandRejected(Exception):
    def __init__(self, message, status=422):
        self.message = message
        self.status = status
        super().__init__(message)

def apply_command(state, command):
    result = deepcopy(state)
    if state["preset"] == "outside_scope":
        raise CommandRejected("Outside-scope demonstration encounter cannot be assessed.", 409)
    if command["type"] == "resume_differential":
        raise CommandRejected("Resumption requires authenticated clinician workflow; not implemented in demo.", 403)
    if command["type"] == "answer_question":
        q = select_question(state)
        if not q or q["questionId"] != command["questionId"]:
            raise CommandRejected("Question is no longer pending or is blocked.", 409)
        fid = q["findingId"]
        answer = command["answer"]
        if answer["type"] == "skip":
            if not q["skippable"]:
                raise CommandRejected("A safety question cannot be skipped.")
            if fid not in result["skipped"]:
                result["skipped"].append(fid)
            return result
        if answer["type"] == "unknown":
            value = "unknown"
        elif answer["type"] == "option":
            value = "present" if answer["optionId"] == "yes" else "absent"
        else:
            raise CommandRejected("Numeric answer is not supported for this choice question.")
    else:
        fid = command["findingId"]
        if fid not in FINDINGS:
            raise CommandRejected("Unknown synthetic finding.")
        # API corrections to routine findings must respect the same gate as the interview.
        if fid not in SAFETY_IDS and any(state_of(state, f) != "absent" for f in SAFETY_IDS):
            raise CommandRejected("Routine findings are blocked until synthetic screening resolves.", 409)
        if command["type"] == "withdraw_finding":
            if fid not in result["findings"]:
                raise CommandRejected("Finding is not recorded.", 409)
            result["findings"].pop(fid)
            if fid in result["skipped"]:
                result["skipped"].remove(fid)
            return result
        value = command["state"]
    result["findings"][fid] = {"state": value, "recordedAt": now()}
    if fid in result["skipped"]:
        result["skipped"].remove(fid)
    return result
