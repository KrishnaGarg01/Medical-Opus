import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient
from backend.app.main import create_app

class ApiTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.path = Path(self.temp.name) / "test.sqlite3"
        self.client = TestClient(create_app(self.path))
        self.client.__enter__()

    def tearDown(self):
        self.client.__exit__(None, None, None)
        self.temp.cleanup()

    def create(self, preset="standard"):
        result = self.client.post("/api/encounters", json={"preset": preset})
        self.assertEqual(result.status_code, 201, result.text)
        return result.json()

    def answer(self, snap, value="no", kind="option", question_id=None, expected=200):
        eid=snap["encounterId"]
        if question_id is None:
            question_id=snap["interview"]["question"]["questionId"]
        answer={"type": kind}
        if kind=="option": answer["optionId"]=value
        if kind=="number": answer["value"]=value
        response=self.client.post(f"/api/encounters/{eid}/commands", json={
            "type":"answer_question", "encounterId":eid, "basedOnRevision":snap["revision"],
            "questionId":question_id, "answer":answer})
        self.assertEqual(response.status_code, expected, response.text)
        return response.json()

    def gate_clear(self):
        return self.answer(self.answer(self.create()))

    def test_health_and_catalogue(self):
        self.assertEqual(self.client.get("/api/health").json()["database"], "sqlite")
        rows=self.client.get("/api/catalogue").json()
        self.assertEqual(len(rows),8)
        self.assertTrue(all(r["implementationStatus"]=="planned" for r in rows))

    def test_library_is_read_only_and_matches_catalogue(self):
        url = "/api/clinical-knowledge"
        library = self.client.get(url).json()
        self.assertIs(library["assessmentEnabled"], False)
        self.assertEqual(library["findingStates"], ["present", "absent", "unknown", "not_assessed"])
        rows = self.client.get("/api/catalogue").json()
        self.assertEqual(rows, [dict(conditionId=p["conditionId"], label=p["label"],
                                     reviewStatus="draft", implementationStatus="planned")
                                for p in library["packs"]])
        for pack in library["packs"]:
            self.assertEqual(pack["reviewStatus"], "draft")
            self.assertNotIn("rules", pack)
        for method in ("POST", "PUT", "PATCH", "DELETE"):
            self.assertEqual(self.client.request(method, url).status_code, 405)

    def test_clinical_packs_cannot_enter_synthetic_interview(self):
        drafts = self.client.get("/api/clinical-knowledge").json()["packs"]
        snap = self.gate_clear()
        eid = snap["encounterId"]
        self.assertEqual(len(drafts), 8)
        for draft in drafts:
            with self.subTest(condition=draft["conditionId"]):
                self.assertTrue(draft["findings"] and draft["questions"] and draft["sources"])
                for finding in draft["findings"]:
                    response = self.client.post(f"/api/encounters/{eid}/commands", json={
                        "type": "record_finding", "encounterId": eid, "basedOnRevision": snap["revision"],
                        "findingId": finding["findingId"], "state": "present"})
                    self.assertEqual(response.status_code, 422)
                for question in draft["questions"]:
                    self.answer(snap, question_id=question["questionId"], expected=409)
        self.assertEqual(self.client.get(f"/api/encounters/{eid}").json(), snap)
        while snap["interview"]["state"] == "question_pending":
            self.assertTrue(snap["interview"]["question"]["findingId"].startswith("sample."))
            snap = self.answer(snap, "yes")
        self.assertEqual([s["sourceId"] for s in snap["sources"]], ["synthetic-rulebook"])
        self.assertTrue(all(c["reason"] == "rules_not_available" for c in snap["notAssessed"]))
        self.assertEqual([c["conditionId"] for c in snap["notAssessed"]],
                         [p["conditionId"] for p in drafts])

    def test_creation_and_contract(self):
        s=self.create()
        self.assertEqual(s["contractVersion"],"1.3")
        self.assertEqual(s["dataOrigin"],"sample")
        self.assertEqual(s["revision"],1)
        self.assertEqual(s["provenance"]["reviewStatus"],"draft")
        self.assertEqual(s["differentialGate"]["state"],"paused")
        self.assertEqual(s["conditions"],[])
        self.assertEqual(s["interview"]["question"]["purpose"],"danger_sign")
        self.assertEqual(len(s["notAssessed"]),11)
        self.assertEqual(self.client.get("/api/encounters").json()[0]["encounterId"],s["encounterId"])

    def test_full_interview_and_evidence(self):
        snap=self.gate_clear()
        self.assertEqual(snap["differentialGate"]["state"],"not_paused")
        self.assertEqual(snap["revision"],3)
        self.assertEqual(len(snap["conditions"]),3)
        self.assertEqual(len(snap["notAssessed"]),8)
        while snap["interview"]["state"]=="question_pending":
            snap=self.answer(snap,"yes")
        self.assertEqual(snap["interview"]["state"],"no_further_questions")
        self.assertTrue(any(c["supporting"] for c in snap["conditions"]))
        self.assertTrue(any(c["contradicting"] for c in snap["conditions"]))
        self.assertTrue(all(c["conditionId"].startswith("sample.") for c in snap["conditions"]))
        ids=set(snap["catalogueConditionIds"])
        self.assertEqual(ids,{c["conditionId"] for c in snap["conditions"]+snap["notAssessed"]})
        audit=self.client.get("/api/encounters/"+snap["encounterId"]+"/history").json()
        self.assertEqual(len(audit),snap["revision"])
        self.assertEqual([e["revision"] for e in audit],list(range(1,snap["revision"]+1)))

    def test_danger_gate(self):
        snap=self.answer(self.create(),"yes")
        self.assertEqual(snap["screening"]["outcome"],"danger_sign_present")
        self.assertEqual(snap["conditions"],[])
        snap=self.answer(snap,"no")
        self.assertEqual(snap["interview"]["state"],"paused")
        self.assertEqual(snap["conditions"],[])

    def test_unknown_not_absent(self):
        snap=self.answer(self.create(),kind="unknown")
        snap=self.answer(snap)
        self.assertEqual(snap["screening"]["outcome"],"undetermined")
        self.assertEqual(snap["differentialGate"]["state"],"paused")
        self.assertEqual(snap["recordedFindings"][0]["state"],"unknown")
        self.assertEqual(snap["conditions"],[])

    def test_outside_scope(self):
        snap=self.create("outside_scope")
        self.assertEqual(snap["scope"]["status"],"outside_scope")
        self.assertEqual(snap["interview"]["state"],"unavailable")
        self.assertEqual(snap["conditions"],[])

    def test_stale_revision(self):
        first=self.create()
        second=self.answer(first)
        self.answer(first,expected=409)
        self.assertEqual(self.client.get("/api/encounters/"+first["encounterId"]).json()["revision"],second["revision"])

    def test_invalid_question_and_skip(self):
        first=self.create()
        self.answer(first,question_id="made-up",expected=409)
        self.answer(first,kind="skip",expected=422)
        self.answer(first,kind="number",value=10,expected=422)
        self.answer(first,value="maybe",expected=422)
        self.assertEqual(self.client.get("/api/encounters/"+first["encounterId"]).json()["revision"],1)

    def test_skip_differential_remains_missing(self):
        before=self.gate_clear()
        fid=before["interview"]["question"]["findingId"]
        after=self.answer(before,kind="skip")
        self.assertFalse(any(x["findingId"]==fid for x in after["recordedFindings"]))
        self.assertTrue(any(m["findingId"]==fid and m["state"]=="not_assessed"
                            for c in after["conditions"] for m in c["missing"]))

    def test_persistence_after_api_restart(self):
        snap=self.answer(self.create())
        eid=snap["encounterId"]
        with TestClient(create_app(self.path)) as reopened:
            self.assertEqual(reopened.get("/api/encounters/"+eid).json(),snap)
            self.assertEqual(len(reopened.get("/api/encounters/"+eid+"/history").json()),2)

    def test_blocked_record_and_resume(self):
        snap=self.create()
        base={"encounterId":snap["encounterId"],"basedOnRevision":1}
        url="/api/encounters/"+snap["encounterId"]+"/commands"
        denied=self.client.post(url,json={**base,"type":"record_finding","findingId":"sample.finding-1","state":"present"})
        self.assertEqual(denied.status_code,409)
        denied=self.client.post(url,json={**base,"type":"resume_differential","acknowledgedSignIds":[]})
        self.assertEqual(denied.status_code,403)
        self.assertEqual(self.client.get("/api/encounters/"+snap["encounterId"]).json()["revision"],1)

    def test_reject_real_patient_data_and_missing_encounter(self):
        self.assertEqual(self.client.post("/api/encounters",json={"preset":"standard","patientName":"must reject"}).status_code,422)
        self.assertEqual(self.client.get("/api/encounters/missing").status_code,404)

if __name__ == "__main__":
    unittest.main()
