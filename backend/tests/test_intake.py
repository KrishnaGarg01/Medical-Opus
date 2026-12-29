import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend.app.database import Repository
from backend.app.knowledge import CLINICAL_RELEASE
from backend.app.main import create_app


class EducationalIntakeTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "cases.sqlite3"
        # Reproduce an existing demo database before the new tables exist.
        repo = Repository(self.path)
        repo.initialize()
        self.sample = repo.create("standard")
        self.client = self.enterContext(TestClient(create_app(self.path)))
        self.profile = dict(
            displayName="Mira Example", age=31, sex="female", complaint="Fever and aches",
            feverDays=0, fictional=True, exposures={"dengue-travel": "unknown"},
            medicalHistory=dict(chronicConditions="absent", medications="not_assessed",
                                allergies="unknown", priorAdmissions="present"),
        )

    def register(self):
        response = self.client.post("/api/intakes", json=self.profile)
        self.assertEqual(response.status_code, 201, response.text[:200])
        return response.json()

    def answer(self, intake, state, key="dengue-fever", expected=200):
        response = self.client.post("/api/intakes/" + intake["intakeId"] + "/observations",
                                    json=dict(basedOnRevision=intake["revision"],
                                              observationId=key, state=state))
        self.assertEqual(response.status_code, expected, response.text[:200])
        return response.json()

    def test_registration_and_references(self):
        first, second = self.register(), self.register()
        self.assertNotEqual(first["patientRef"], second["patientRef"])
        self.assertTrue(first["patientRef"].startswith("EDU-"))
        self.assertEqual(first["revision"], 1)
        self.assertEqual(first["profile"]["feverDays"], 0)
        self.assertEqual(first["profile"]["medicalHistory"], self.profile["medicalHistory"])
        self.assertEqual(first["observations"]["dengue-travel"], "unknown")
        self.assertEqual(first["observations"]["dengue-fever"], "not_assessed")
        self.assertEqual(len(self.client.get("/api/intakes").json()), 2)

    def test_question_coverage_and_equivalence(self):
        data = self.client.get("/api/intakes/questions").json()
        self.assertFalse(data["assessmentEnabled"])
        items = data["questions"]
        origins = [origin for q in items for origin in q["origins"]]
        self.assertCountEqual([o["questionId"] for o in origins],
                              [q.questionId for p in CLINICAL_RELEASE.packs for q in p.questions])
        self.assertTrue(all(q["rationale"] and q["prompt"] for q in items))
        self.assertTrue(all(o["references"] and all(r["url"].startswith("https://") and r["locator"]
                                                    for r in o["references"]) for o in origins))
        self.assertEqual(len(items), len({q["id"] for q in items}))
        self.assertEqual(len(items), 51)
        by_id = {q["id"]: q for q in items}
        self.assertEqual(len(by_id["dengue-headache"]["origins"]), 8)
        self.assertEqual(by_id["dengue-vomiting"]["category"], "symptom")
        self.assertEqual(by_id["dengue-persistent-vomiting"]["category"], "warning_sign")
        self.assertIn("chikungunya-fever", by_id)
        self.assertIn("dengue-fever", by_id)

    def test_revisions_and_restart(self):
        intake = self.register()
        states = ["unknown", "absent", "present", "not_assessed", "unknown"]
        for state in states:
            intake = self.answer(intake, state)
            self.assertEqual(intake["observations"]["dengue-fever"], state)
        self.assertEqual(intake["revision"], 6)
        self.assertEqual([h["changes"]["dengue-fever"] for h in intake["history"][1:]], states)
        self.assertTrue(all(h["recordedAt"] for h in intake["history"]))
        with TestClient(create_app(self.path)) as reopened:
            self.assertEqual(reopened.get("/api/intakes/" + intake["intakeId"]).json(), intake)
            self.assertEqual(reopened.get("/api/encounters/" + self.sample["encounterId"]).json(), self.sample)

    def test_invalid_profile(self):
        for change in [dict(age=17), dict(age=True), dict(feverDays=-1), dict(displayName=" "),
                       dict(complaint="5551234567"), dict(phone="test"), dict(address="test"),
                       dict(governmentId="test"), dict(fictional=False), dict(patientRef="forged"),
                       dict(exposures={"dengue-fever": "absent"}), dict(medicalHistory={})]:
            with self.subTest(change=change):
                self.assertEqual(self.client.post("/api/intakes", json={**self.profile, **change}).status_code, 422)
        self.assertEqual(self.client.get("/api/intakes").json(), [])

    def test_stale_and_invalid_edits(self):
        intake = self.register()
        updated = self.answer(intake, "present")
        self.answer(intake, "absent", expected=409)
        self.answer(updated, "present", key="sample.sign-1", expected=422)
        self.answer(updated, "invalid", expected=422)
        self.assertEqual(self.answer(updated, "present"), updated)
        self.assertEqual(self.client.get("/api/intakes/missing").status_code, 404)

    def test_no_synthetic_evaluation(self):
        with patch("backend.app.database.snapshot", side_effect=AssertionError), \
                patch("backend.app.engine.evaluate_rule", side_effect=AssertionError):
            intake = self.answer(self.register(), "present", "dengue-persistent-vomiting")
        self.assertFalse(intake["assessmentEnabled"])
        self.assertFalse(set(intake) & {"conditions", "screening", "differentialGate", "score"})
        self.assertEqual(self.client.get("/api/encounters/" + intake["intakeId"]).status_code, 404)
        self.assertEqual(self.client.get("/api/intakes/" + self.sample["encounterId"]).status_code, 404)
        self.assertEqual(len(self.client.get("/api/encounters").json()), 1)
        history = self.client.get("/api/encounters/" + self.sample["encounterId"] + "/history").json()
        self.assertEqual(len(history), 1)

    def focused(self, intake, focus):
        return self.client.get("/api/intakes/" + intake["intakeId"], params={"focus": focus})

    def review(self, intake):
        response = self.client.get("/api/intakes/" + intake["intakeId"] + "/review")
        self.assertEqual(response.status_code, 200)
        return response.json()

    def test_selection_focus_and_validation(self):
        intake = self.register()
        self.assertEqual(intake["selection"]["observationId"], "dengue-persistent-vomiting")
        for focus, expected in [("history", "dengue-local"), ("symptom", "dengue-fever"),
                                ("warning_sign", "dengue-persistent-vomiting")]:
            with self.subTest(focus=focus):
                record = self.focused(intake, focus).json()
                self.assertEqual(record["selection"]["observationId"], expected)
                self.assertIn("Selected focus", record["selection"]["reason"])
                self.assertEqual(record["history"], intake["history"])
                self.assertNotIn("dengue-travel", record["selection"]["pendingIds"])
        self.assertEqual(self.focused(intake, "diagnose").status_code, 422)
        self.assertEqual(self.client.get("/api/intakes/not-found/review").status_code, 404)

    def test_related_questions_recomputed_on_correction(self):
        initial = self.register()
        url = "/api/intakes/" + initial["intakeId"] + "/observations?focus=symptom"
        def edit(record, state):
            return self.client.post(url, json=dict(basedOnRevision=record["revision"],
                                                   observationId="dengue-fever", state=state)).json()
        yes = edit(initial, "present")
        self.assertEqual(yes["selection"]["observationId"], "chikungunya-fever")
        self.assertIn("recorded Yes", yes["selection"]["reason"])
        no = edit(yes, "absent")
        self.assertEqual(no["selection"]["observationId"], "dengue-headache")
        self.assertIn("chikungunya-fever", no["selection"]["pendingIds"])
        unknown = edit(no, "unknown")
        self.assertEqual(no["selection"], unknown["selection"])
        cleared = edit(unknown, "not_assessed")
        self.assertEqual(cleared["selection"]["observationId"], "dengue-fever")
        self.assertEqual(cleared["observations"], initial["observations"])

    def test_complete_schedule_no_repeats_or_exclusions(self):
        intake = self.register()
        seen = {"dengue-travel"}
        while intake["selection"]["pendingIds"]:
            key = intake["selection"]["observationId"]
            self.assertNotIn(key, seen)
            self.assertEqual(intake["observations"][key], "not_assessed")
            self.assertTrue(intake["selection"]["reason"])
            seen.add(key)
            intake = self.answer(intake, "unknown" if len(seen) % 2 else "present", key)
        self.assertEqual(seen, set(intake["observations"]))
        self.assertIsNone(intake["selection"]["observationId"])
        reopened = self.answer(intake, "not_assessed", "dengue-headache")
        selection = self.focused(reopened, "history").json()["selection"]
        self.assertIn("Returning to all", selection["reason"])
        self.assertEqual(selection["observationId"], "dengue-headache")

    def test_review_full_coverage_and_exact_source_links(self):
        intake = self.answer(self.register(), "present", "dengue-headache")
        intake = self.answer(intake, "absent", "dengue-vomiting")
        with patch("backend.app.engine.evaluate_rule", side_effect=AssertionError), \
                patch("backend.app.engine.select_question", side_effect=AssertionError):
            result = self.review(intake)
        self.assertFalse(result["assessmentEnabled"])
        self.assertEqual(result["unavailableOrigins"], 0)
        self.assertEqual(result["revision"], intake["revision"])
        self.assertEqual([p["conditionId"] for p in result["packs"]],
                         [p.conditionId for p in CLINICAL_RELEASE.packs])
        origins = {o["questionId"]: (q["id"], o) for q in intake["questions"] for o in q["origins"]}
        entries = []
        for pack, source in zip(result["packs"], CLINICAL_RELEASE.packs):
            self.assertEqual(pack["packVersion"], source.packVersion)
            self.assertEqual(pack["reviewStatus"], "draft")
            self.assertEqual(pack["assessment"], "not_assessed")
            self.assertCountEqual([o["questionId"] for o in pack["observations"]],
                                  [q.questionId for q in source.questions])
            self.assertNotIn("supporting", pack)
            self.assertNotIn("contradicting", pack)
            for item in pack["observations"]:
                key, origin = origins[item["questionId"]]
                self.assertEqual(item["observationId"], key)
                self.assertEqual(item["state"], intake["observations"][key])
                self.assertEqual(item["references"], origin["references"])
                self.assertEqual(item["findingId"], origin["findingId"])
                entries.append(item)
        notes = [n["reference"] for p in result["packs"] for n in p["context"]]
        citations = [r for e in entries for r in e["references"]]
        self.assertEqual(len({r["url"] for r in notes + citations}), 14)
        self.assertEqual(len(entries), 79)
        self.assertEqual(sum(e["state"] == "present" for e in entries), 8)
        self.assertEqual({e["state"] for e in entries}, {"present", "absent", "unknown", "not_assessed"})

    def test_legacy_snapshot_safe_resolution(self):
        import json
        intake = self.register()
        original = self.review(intake)
        for question in intake["questions"]:
            for origin in question["origins"]:
                del origin["pack"], origin["findingLabel"]
        with Repository(self.path).connection() as db:
            db.execute("UPDATE educational_intake SET questions=? WHERE id=?",
                       (json.dumps(intake["questions"]), intake["intakeId"]))
        self.assertEqual(self.review(intake), original)
        with Repository(self.path).connection() as db:
            db.execute("UPDATE educational_intake SET release_id='unavailable' WHERE id=?",
                       (intake["intakeId"],))
        unavailable = self.review(intake)
        self.assertEqual(unavailable["packs"], [])
        self.assertEqual(unavailable["unavailableOrigins"], 79)
        self.assertEqual(self.focused(intake, "all").json()["observations"], intake["observations"])

    def test_review_is_patient_specific_and_read_only(self):
        first = self.register()
        second = self.register()
        before = self.review(second)
        updated = self.answer(first, "present", "dengue-persistent-vomiting")
        changed = self.review(updated)
        self.assertEqual(self.review(second), before)
        self.assertNotEqual(changed["packs"], before["packs"])
        self.assertEqual(self.focused(updated, "all").json(), updated)
        self.assertEqual(self.client.post("/api/intakes/" + first["intakeId"] + "/review").status_code, 405)
        self.assertEqual(self.client.get("/api/intakes/" + self.sample["encounterId"] + "/review").status_code, 404)
