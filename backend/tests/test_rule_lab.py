import json
import tempfile
import unittest
from itertools import product
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from pydantic import ValidationError

from backend.app.clinical_packs import KNOWLEDGE, Group, load_release
from backend.app.main import create_app
from backend.app.rule_evaluator import DisabledClinicalProvider, _evaluate
from backend.app.rule_lab import Laboratory, Run, evaluate, load_lab


class LogicTests(unittest.TestCase):
    def setUp(self):
        self.lab = load_lab()

    def run_fixture(self, inputs, rule_id="lab-arc"):
        return evaluate(Run(ruleId=rule_id, observations=inputs))

    def test_nested_and_or_combinations(self):
        states = ("present", "absent", "unknown", "not_assessed")
        for circle, stripe, star in product(states, repeat=3):
            with self.subTest(circle=circle, stripe=stripe, star=star):
                result = self.run_fixture({"lab-frame": "present", "lab-circle": circle,
                                           "lab-stripe": stripe, "lab-star": star})
                if circle == "absent" or (stripe == "present" and star == "absent"):
                    expected = "not_matched"
                elif circle == "present" and (stripe == "absent" or star == "present"):
                    expected = "matched"
                else:
                    expected = "indeterminate"
                self.assertEqual(result.outcome, expected)
                self.assertEqual(len(result.trace), 7)
                self.assertEqual(result.trace[-1].test, "AND")
                self.assertEqual(result.trace[-2].test, "OR")
                self.assertTrue(all(step.reason for step in result.trace))

    def test_scope_prevents_body_evaluation(self):
        for actual, expected in [(None, "indeterminate"), ("unknown", "indeterminate"),
                                 ("not_assessed", "indeterminate"), ("absent", "not_applicable")]:
            inputs = {"lab-circle": "present", "lab-star": "present"}
            if actual:
                inputs["lab-frame"] = actual
            result = self.run_fixture(inputs)
            self.assertEqual(result.outcome, expected)
            self.assertTrue(all(t.path.startswith("scope") for t in result.trace))
            self.assertFalse(result.matched)

    def test_missing_never_matches_absent_and_keeps_unknown_distinct(self):
        result = self.run_fixture({"lab-frame": "present", "lab-star": "unknown"}, "lab-orbit")
        self.assertEqual(result.outcome, "indeterminate")
        self.assertEqual(result.unresolved, ["lab-circle", "lab-star"])
        self.assertEqual(result.trace[2].actual, "not_assessed")
        self.assertEqual(result.trace[3].actual, "unknown")
        self.assertEqual(result.matched, ["lab-frame"])
        self.assertEqual(result.unmatched, [])

    def test_decisive_alternative_keeps_unresolved_trace(self):
        result = self.run_fixture({"lab-frame": "present", "lab-circle": "absent"}, "lab-orbit")
        self.assertEqual(result.outcome, "matched")
        self.assertIn("lab-star", result.unresolved)
        result = self.run_fixture({"lab-frame": "present", "lab-circle": "absent"})
        self.assertEqual(result.outcome, "not_matched")
        self.assertEqual(result.unmatched, ["lab-circle"])
        self.assertEqual(result.unresolved, ["lab-stripe", "lab-star"])

    def test_replay_and_provenance(self):
        values = {"lab-frame": "present", "lab-circle": "present", "lab-star": "present"}
        first = self.run_fixture(values)
        second = self.run_fixture(dict(reversed(list(values.items()))))
        self.assertEqual(first.model_dump_json(), second.model_dump_json())
        self.assertEqual(first, self.run_fixture(first.observations, first.ruleId))
        self.assertEqual(first.ruleVersion, self.lab.rules[0].ruleVersion)
        self.assertEqual(first.packVersion, self.lab.packVersion)
        self.assertEqual(first.knowledgeReleaseId, self.lab.knowledgeReleaseId)
        self.assertEqual([s.sourceId for s in first.sources], self.lab.rules[0].sourceIds)
        self.assertTrue(first.sources[0].locator and first.engineVersion)
        self.assertEqual(len(first.releaseDigest), 64)

    def test_invalid_definitions(self):
        for bad in [{"operator": "AND", "criteria": []},
                    {"operator": "XOR", "criteria": [{"findingId": "x", "state": "absent"}]},
                    {"operator": "OR", "criteria": [{"findingId": "x", "state": "unknown"}]},
                    {"operator": "AND", "criteria": [{"findingId": "x", "state": "present"},
                                                       {"findingId": "x", "state": "absent"}]}]:
            with self.assertRaises(ValidationError):
                Group.model_validate(bad)
        for key, value in [("sourceIds", ["lab-missing"]), ("sourceIds", []),
                           ("sourceIds", ["lab-patterns"] * 2), ("ruleVersion", "draft"),
                           ("availability", "approved"), ("score", 1), ("appliesWhen", None),
                           ("criteria", {"operator": "AND", "criteria": [
                               {"findingId": "dengue-fever", "state": "present"}]})]:
            data = self.lab.model_dump()
            data["rules"][0][key] = value
            with self.subTest(key=key), self.assertRaises(ValidationError):
                Laboratory.model_validate(data)

    def test_clinical_content_pinned_and_denied(self):
        release = load_release()
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "changed.json"
            data = json.loads((KNOWLEDGE / "adult-fever.json").read_bytes())
            path.write_text(json.dumps(data, indent=4))
            self.assertEqual(load_release(path), release)
            data["packs"][0]["label"] = "Edited"
            path.write_text(json.dumps(data))
            with self.assertRaisesRegex(ValueError, "integrity"):
                load_release(path)
            path.write_text('{"packs":[],"packs":[]}')
            with self.assertRaisesRegex(ValueError, "Duplicate"):
                load_release(path)
        for pack in release.packs:
            with self.assertRaises(PermissionError):
                DisabledClinicalProvider().evaluate(release, pack.conditionId, "lab-arc", {})
            with self.assertRaises(TypeError):
                _evaluate(pack, {})


class LabApiTests(unittest.TestCase):
    url = "/api/dev/rule-lab"

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.db = Path(folder.name) / "lab.sqlite3"
        self.client = self.enterContext(TestClient(create_app(self.db, development=True)))

    def test_default_app_has_no_lab(self):
        with TestClient(create_app(self.db)) as client:
            self.assertEqual(client.get(self.url).status_code, 404)
            self.assertEqual(client.post(self.url + "/evaluate", json={}).status_code, 404)

    def test_blocked_unknown_and_injected_rules(self):
        base = dict(ruleId="lab-arc", observations={})
        for fields, status in [
            ({"ruleId": "lab-echo"}, 403), ({"ruleId": "lab-unknown"}, 404),
            ({"ruleId": "dengue"}, 422), ({"observations": {"dengue-fever": "present"}}, 422),
            ({"observations": {"lab-unknown": "present"}}, 422),
            ({"observations": {"lab-frame": False}}, 422), ({"criteria": {}}, 422),
            ({"intakeId": "INT-example"}, 422), ({"approval": True}, 422),
        ]:
            with self.subTest(fields=fields), patch("backend.app.rule_lab._evaluate") as kernel:
                result = self.client.post(self.url + "/evaluate", json={**base, **fields})
                self.assertEqual(result.status_code, status)
                kernel.assert_not_called()

    def test_corrupt_lab_fails_closed(self):
        with patch("backend.app.rule_lab.LAB_PIN", "0" * 64):
            self.assertEqual(self.client.get(self.url).status_code, 503)
            self.assertEqual(self.client.post(self.url + "/evaluate",
                             json=dict(ruleId="lab-arc", observations={})).status_code, 503)

    def test_lab_is_stateless_and_separate(self):
        sample = self.client.post("/api/encounters", json={"preset": "standard"}).json()
        self.assertEqual(sample["contractVersion"], "1.3")
        with patch("backend.app.engine.evaluate_rule", side_effect=AssertionError), \
             patch("backend.app.intake.snapshot", side_effect=AssertionError):
            self.assertEqual(self.client.get(self.url).status_code, 200)
            outcome = self.client.post(self.url + "/evaluate", json={
                "ruleId": "lab-arc", "observations": {"lab-frame": "absent"}})
            self.assertEqual(outcome.json()["outcome"], "not_applicable")
        self.assertEqual(self.client.get("/api/intakes").json(), [])
        self.assertEqual(self.client.get("/api/encounters/" + sample["encounterId"]).json(), sample)
        clinical = self.client.get("/api/clinical-knowledge")
        self.assertFalse(clinical.json()["assessmentEnabled"])
        self.assertNotIn("lab-arc", clinical.text)
        self.assertNotIn("lab-frame", self.client.get("/api/intakes/questions").text)
