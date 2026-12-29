import json
import unittest
from unittest.mock import patch

from pydantic import ValidationError

from backend.app import engine
from backend.app.clinical_packs import Release, load_release


class PackTests(unittest.TestCase):
    def setUp(self):
        self.data = load_release().model_dump(mode="json")
        self.pack = self.data["packs"][0]
        scope = dict(population="test", region="test", setting="test", exclusions=[])
        self.rule = dict(ruleId="test-rule", ruleVersion="1.0.0", applicability=scope,
                         reviewStatus="draft", approval=None, sourceIds=["test-source"],
                         allOf=[dict(findingId="test-input", state="present")],
                         effect="supporting", explanation="Software fixture only")
        self.pack.update(
            conditionId="test-only", label="Test only", applicability=scope,
            findings=[dict(findingId="test-input", label="Test input", category="symptom",
                           explanation="Test", references=[dict(sourceId="test-source", locator="test")])],
            notes=[],
            questions=[dict(questionId="test-question", findingId="test-input",
                            purpose="differential", prompt="Test?", rationale="Test", skippable=True)],
            sources=[dict(sourceId="test-source", title="Software fixture only", publisher="test",
                          edition="test", locator="test", year=None, url=None)],
            rules=[self.rule],
        )

    def parse(self):
        return Release.model_validate_json(json.dumps(self.data))

    def test_shipped_drafts(self):
        packs = load_release().packs
        self.assertEqual([p.conditionId for p in packs], [
            "dengue", "malaria", "scrub-typhus", "enteric-fever",
            "leptospirosis", "chikungunya", "influenza", "covid-19"])
        for p in packs:
            self.assertEqual(p.reviewStatus, "draft")
            self.assertIsNone(p.applicability)
            self.assertIsNone(p.approval)
            self.assertFalse(p.rules or p.validation.reports)
            if p.conditionId != "dengue":
                self.assertFalse(p.questions or p.findings or p.sources or p.notes)

    def test_dengue_evidence_and_questions(self):
        pack = load_release().packs[0]
        self.assertEqual(pack.packVersion, "0.2.0")
        self.assertEqual({s.sourceId: s.url.host for s in pack.sources}, {
            "india": "ncvbdc.mohfw.gov.in", "who": "www.who.int",
            "cdc": "www.cdc.gov", "arboviruses": "www.who.int"})
        refs = [ref for f in pack.findings for ref in f.references] + pack.notes
        self.assertEqual({r.sourceId for r in refs}, {s.sourceId for s in pack.sources})
        self.assertTrue(all(r.locator.strip() for r in refs))
        categories = {f.findingId: f.category for f in pack.findings}
        self.assertCountEqual(categories.keys(), [q.findingId for q in pack.questions])
        for key in ("fever", "headache", "eye-pain", "muscle", "joint", "rash", "nausea", "vomiting"):
            self.assertEqual(categories["dengue-" + key], "symptom")
        self.assertEqual(categories["dengue-travel"], "history")
        self.assertEqual(categories["dengue-persistent-vomiting"], "warning_sign")
        for q in pack.questions:
            if categories[q.findingId] == "warning_sign":
                self.assertEqual(q.purpose, "danger_sign")
                self.assertFalse(q.skippable)

    def test_schema(self):
        for obj, key, value in [
            (self.data, "schemaVersion", "3"), (self.pack, "packVersion", "latest"),
            (self.pack["findings"][0], "references", []),
            (self.pack["findings"][0]["references"][0], "sourceId", "missing"),
            (self.pack["findings"][0]["references"][0], "locator", " "),
            (self.pack["findings"][0], "category", "warning_sign"),
            (self.rule, "enabled", True), (self.rule, "sourceIds", []),
            (self.rule, "sourceIds", ["missing"]), (self.rule, "allOf", []),
            (self.rule["allOf"][0], "state", "unknown"),
            (self.rule["allOf"][0], "findingId", "missing"),
            (self.pack["questions"][0], "findingId", "missing"),
            (self.pack["questions"][0], "rationale", "  "),
            (self.pack["validation"], "requirements", []),
            (self.pack, "reviewStatus", "source_checked"),
            (self.rule, "reviewStatus", "approved"),
            (self.pack, "reviewStatus", "invalid"),
        ]:
            with self.subTest(key=key, value=value), patch.dict(obj, {key: value}):
                self.assertRaises(ValidationError, self.parse)

    def test_duplicate_ids(self):
        for rows in [self.data["packs"], self.pack["findings"], self.pack["questions"],
                     self.pack["sources"], self.pack["rules"], self.rule["allOf"], self.rule["sourceIds"]]:
            rows.append(rows[0])
            self.assertRaises(ValidationError, self.parse)
            rows.pop()

    def test_approval_requires_reports_and_approved_rules(self):
        approval = dict(reviewerRef="test", approvedAt="2026-01-01T00:00:00Z")
        self.pack["approval"] = approval
        self.assertRaises(ValidationError, self.parse)
        self.pack["reviewStatus"] = "approved"
        self.assertRaises(ValidationError, self.parse)
        validation = self.pack["validation"]
        validation["reports"] = {check: "test" for check in validation["requirements"]}
        self.assertRaises(ValidationError, self.parse)
        self.rule.update(reviewStatus="approved", approval=approval)
        self.assertEqual(self.parse().packs[0].reviewStatus, "approved")

    def test_populated_draft_is_catalogue_only(self):
        state = engine.new_state("standard")
        for fid in engine.SAFETY_IDS:
            state = engine.apply_command(state, dict(type="record_finding", findingId=fid, state="absent"))
        with patch.object(engine, "CATALOGUE", self.parse().catalogue()):
            snap = engine.snapshot("test", 1, state)
            self.assertEqual(snap["notAssessed"][0]["conditionId"], "test-only")
            self.assertEqual(snap["notAssessed"][0]["reason"], "rules_not_available")
            self.assertEqual([c["conditionId"] for c in snap["conditions"]], ["sample.a", "sample.b", "sample.c"])
            for token in ("test-rule", "test-source", "test-input", "test-question"):
                self.assertNotIn(token, json.dumps(snap))
            with self.assertRaises(engine.CommandRejected):
                engine.apply_command(state, dict(type="record_finding", findingId="test-input", state="present"))
