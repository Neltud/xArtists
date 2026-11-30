"""Durable local queue for non-transactional LIA jobs.

SQLite is a single-host deployment option. Caller supplies authenticated principal,
permissions and independently verified review authorization; never expose directly.
"""
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import sqlite3
from uuid import uuid4

from .native_job_policy import Job, JobKind, JobState, authorize_job


class JobStore:
    def __init__(self, path: str | Path):
        if str(path) == ":memory:":
            raise ValueError("Persistent database path required")
        self.path = str(path)
        with self._connection() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS native_jobs (
                    id TEXT PRIMARY KEY, principal TEXT NOT NULL,
                    idem TEXT NOT NULL, kind TEXT NOT NULL, state TEXT NOT NULL,
                    created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
                    UNIQUE(principal, idem)
                );
                CREATE TABLE IF NOT EXISTS native_job_events (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    job_id TEXT NOT NULL REFERENCES native_jobs(id),
                    state TEXT NOT NULL, at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS native_job_results (
                    job_id TEXT PRIMARY KEY REFERENCES native_jobs(id),
                    payload TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS native_jobs_state
                ON native_jobs(state, created_at);
            """)

    @contextmanager
    def _connection(self):
        db = sqlite3.connect(self.path, timeout=5)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys=ON")
        try:
            with db:
                yield db
        finally:
            db.close()

    @staticmethod
    def _now():
        return datetime.now(timezone.utc).isoformat()

    @staticmethod
    def _event(db, job_id, state, now):
        db.execute("INSERT INTO native_job_events(job_id,state,at) VALUES (?,?,?)",
                   (job_id, state, now))

    def submit(self, principal: str, idem: str, kind: str, permissions: set[str]):
        if not principal or not idem or len(principal) > 256 or len(idem) > 128:
            raise ValueError("Invalid identity or idempotency key")
        job = authorize_job(kind, permissions)
        with self._connection() as db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT * FROM native_jobs WHERE principal=? AND idem=?",
                             (principal, idem)).fetchone()
            if row:
                if row["kind"] != kind:
                    raise ValueError("Idempotency key already used for another job kind")
                return dict(row)
            job_id, now = str(uuid4()), self._now()
            db.execute("INSERT INTO native_jobs VALUES (?,?,?,?,?,?,?)",
                       (job_id, principal, idem, job.kind.value, job.state.value, now, now))
            self._event(db, job_id, job.state.value, now)
            return dict(db.execute("SELECT * FROM native_jobs WHERE id=?", (job_id,)).fetchone())

    def get(self, principal: str, job_id: str):
        with self._connection() as db:
            row = db.execute("SELECT * FROM native_jobs WHERE id=? AND principal=?",
                             (job_id, principal)).fetchone()
            if not row:
                raise KeyError("Job not found")
            return dict(row)

    def advance(self, principal: str, job_id: str, expected: JobState,
                target: JobState, *, reviewed: bool = False):
        # Only a trusted worker or reviewer may call this function. No public API.
        with self._connection() as db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT * FROM native_jobs WHERE id=? AND principal=?",
                             (job_id, principal)).fetchone()
            if not row:
                raise KeyError("Job not found")
            if row["state"] != expected.value:
                raise ValueError("Stale job state")
            updated = Job(JobKind(row["kind"]), JobState(row["state"])).advance(target, reviewed=reviewed)
            now = self._now()
            db.execute("UPDATE native_jobs SET state=?,updated_at=? WHERE id=?",
                       (updated.state.value, now, job_id))
            self._event(db, job_id, updated.state.value, now)
            return dict(db.execute("SELECT * FROM native_jobs WHERE id=?", (job_id,)).fetchone())

    def claim(self, permissions: set[str]):
        """Claim one queued job atomically; worker permissions are server-owned."""
        kinds = [kind.value for kind in JobKind if kind.value in permissions]
        if not kinds:
            return None
        with self._connection() as db:
            db.execute("BEGIN IMMEDIATE")
            placeholders = ",".join("?" for _ in kinds)
            row = db.execute("SELECT * FROM native_jobs WHERE state=? AND kind IN (" +
                             placeholders + ") ORDER BY created_at,id LIMIT 1",
                             (JobState.QUEUED.value, *kinds)).fetchone()
            if not row:
                return None
            now = self._now()
            db.execute("UPDATE native_jobs SET state=?,updated_at=? WHERE id=?",
                       (JobState.RUNNING.value, now, row["id"]))
            self._event(db, row["id"], JobState.RUNNING.value, now)
            return dict(db.execute("SELECT * FROM native_jobs WHERE id=?", (row["id"],)).fetchone())

    def complete_claim(self, principal: str, job_id: str, result: dict):
        """Atomically persist a bounded result and leave running state."""
        payload = json.dumps(result, allow_nan=False, ensure_ascii=False)
        if len(payload.encode("utf-8")) > 262144:
            raise ValueError("Result too large")
        with self._connection() as db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT * FROM native_jobs WHERE id=? AND principal=?",
                             (job_id, principal)).fetchone()
            if not row or row["state"] != JobState.RUNNING.value:
                raise ValueError("Job no longer running")
            kind = JobKind(row["kind"])
            target = JobState.REVIEW if kind in {JobKind.EDITORIAL, JobKind.NFT} else JobState.SUCCEEDED
            updated = Job(kind, JobState.RUNNING).advance(target)
            now = self._now()
            db.execute("INSERT INTO native_job_results VALUES (?,?)", (job_id, payload))
            db.execute("UPDATE native_jobs SET state=?,updated_at=? WHERE id=?",
                       (updated.state.value, now, job_id))
            self._event(db, job_id, updated.state.value, now)
            return updated.state.value

    def result(self, principal: str, job_id: str):
        with self._connection() as db:
            row = db.execute("SELECT r.payload FROM native_jobs j "
                             "LEFT JOIN native_job_results r ON r.job_id=j.id "
                             "WHERE j.id=? AND j.principal=?", (job_id, principal)).fetchone()
            if not row:
                raise KeyError("Job not found")
            return json.loads(row["payload"]) if row["payload"] is not None else None

    def fail_stalled(self, max_age_seconds: int = 900):
        """Fail closed on stale claims. Never replay a possibly executed job."""
        if max_age_seconds < 60:
            raise ValueError("Stale timeout must be at least 60 seconds")
        cutoff = (datetime.now(timezone.utc) - timedelta(seconds=max_age_seconds)).isoformat()
        with self._connection() as db:
            db.execute("BEGIN IMMEDIATE")
            rows = db.execute("SELECT id FROM native_jobs WHERE state=? AND updated_at<?",
                              (JobState.RUNNING.value, cutoff)).fetchall()
            now = self._now()
            for row in rows:
                db.execute("UPDATE native_jobs SET state=?,updated_at=? WHERE id=?",
                           (JobState.FAILED.value, now, row["id"]))
                self._event(db, row["id"], JobState.FAILED.value, now)
            return len(rows)
