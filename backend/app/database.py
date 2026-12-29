"""Transactional SQLite repository; state, immutable revisions and audit rows."""
import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4
from .engine import apply_command, new_state, now, snapshot, CommandRejected

DEFAULT_DB = Path(__file__).resolve().parents[1] / "data" / "medical_opus.sqlite3"

class Repository:
    def __init__(self, path=None):
        self.path = Path(path or os.environ.get("MEDICAL_OPUS_DB_PATH", DEFAULT_DB)).resolve()
        self.path.parent.mkdir(parents=True, exist_ok=True)

    @contextmanager
    def connection(self):
        conn = sqlite3.connect(self.path, timeout=15)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys=ON")
        try:
            yield conn
            conn.commit()
        except BaseException:
            conn.rollback()
            raise
        finally:
            conn.close()

    def initialize(self):
        with self.connection() as conn:
            conn.execute("PRAGMA journal_mode=WAL")
            conn.executescript("""
            CREATE TABLE IF NOT EXISTS encounter(
                id TEXT PRIMARY KEY, revision INTEGER NOT NULL CHECK (revision >= 1),
                preset TEXT NOT NULL, state_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS assessment_revision(
                encounter_id TEXT NOT NULL REFERENCES encounter(id),
                revision INTEGER NOT NULL, snapshot_json TEXT NOT NULL, created_at TEXT NOT NULL,
                PRIMARY KEY(encounter_id, revision)
            );
            CREATE TABLE IF NOT EXISTS command_audit(
                encounter_id TEXT NOT NULL REFERENCES encounter(id),
                revision INTEGER NOT NULL, command_json TEXT NOT NULL, created_at TEXT NOT NULL,
                PRIMARY KEY(encounter_id, revision),
                FOREIGN KEY(encounter_id, revision) REFERENCES assessment_revision(encounter_id, revision)
            );
            """)

    def create(self, preset):
        eid = "SAMPLE-ENC-" + uuid4().hex
        state = new_state(preset)
        snap = snapshot(eid, 1, state)
        stamp = now()
        with self.connection() as conn:
            conn.execute("INSERT INTO encounter VALUES (?,?,?,?,?,?)",
                         (eid, 1, preset, json.dumps(state), stamp, stamp))
            conn.execute("INSERT INTO assessment_revision VALUES (?,?,?,?)", (eid, 1, json.dumps(snap), stamp))
            conn.execute("INSERT INTO command_audit VALUES (?,?,?,?)",
                         (eid, 1, json.dumps({"type": "create_encounter", "preset": preset}), stamp))
        return snap

    def current(self, eid):
        with self.connection() as conn:
            row = conn.execute("""SELECT snapshot_json FROM assessment_revision r JOIN encounter e
                ON r.encounter_id=e.id AND r.revision=e.revision WHERE e.id=?""", (eid,)).fetchone()
        if not row:
            raise CommandRejected("Encounter not found.", 404)
        return json.loads(row["snapshot_json"])

    def list(self):
        with self.connection() as conn:
            rows = conn.execute("SELECT id, revision, preset, created_at, updated_at FROM encounter ORDER BY updated_at DESC").fetchall()
        return [{"encounterId": r["id"], "revision": r["revision"], "preset": r["preset"],
                 "createdAt": r["created_at"], "updatedAt": r["updated_at"]} for r in rows]

    def history(self, eid):
        self.current(eid)
        with self.connection() as conn:
            rows = conn.execute("SELECT revision, command_json, created_at FROM command_audit WHERE encounter_id=? ORDER BY revision", (eid,)).fetchall()
        return [{"revision": r["revision"], "command": json.loads(r["command_json"]), "createdAt": r["created_at"]} for r in rows]

    def command(self, eid, command):
        if command["encounterId"] != eid:
            raise CommandRejected("Command encounter does not match request URL.", 409)
        with self.connection() as conn:
            # Lock before reading the revision; concurrent writes cannot overwrite an accepted command.
            conn.execute("BEGIN IMMEDIATE")
            row = conn.execute("SELECT state_json, revision FROM encounter WHERE id=?", (eid,)).fetchone()
            if not row:
                raise CommandRejected("Encounter not found.", 404)
            if row["revision"] != command["basedOnRevision"]:
                raise CommandRejected("Stale encounter revision. Reload the latest snapshot before submitting.", 409)
            revision = row["revision"] + 1
            state = apply_command(json.loads(row["state_json"]), command)
            snap = snapshot(eid, revision, state)
            stamp = now()
            conn.execute("UPDATE encounter SET state_json=?, revision=?, updated_at=? WHERE id=?",
                         (json.dumps(state), revision, stamp, eid))
            conn.execute("INSERT INTO assessment_revision VALUES (?,?,?,?)", (eid, revision, json.dumps(snap), stamp))
            conn.execute("INSERT INTO command_audit VALUES (?,?,?,?)", (eid, revision, json.dumps(command), stamp))
        return snap
