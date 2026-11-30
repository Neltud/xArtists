import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch, MagicMock
from lia.native_job_store import JobStore
from lia.native_worker import run_once, observe_portfolio, ACCOUNT_URL, LIA_PUBLIC_ADDRESS

class NativeWorkerTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "jobs.db"
        self.store = JobStore(self.path)

    def submit(self, kind="portfolio.read", key="one"):
        return self.store.submit("owner", key, kind, {kind})

    def test_persist_result(self):
        job = self.submit()
        result = run_once(self.store, {"portfolio.read": lambda: {"balance_atomic": "0"}})
        self.assertEqual(result["state"], "succeeded")
        self.assertEqual(JobStore(self.path).result("owner", job["id"]), {"balance_atomic": "0"})
        with self.assertRaises(KeyError):
            self.store.result("other", job["id"])
        self.assertIsNone(run_once(self.store, {"portfolio.read": lambda: {}}))

    def test_unimplemented_job_not_claimed(self):
        job = self.submit("editorial.daily")
        self.assertIsNone(run_once(self.store, {"portfolio.read": lambda: {}}))
        self.assertEqual(self.store.get("owner", job["id"])["state"], "queued")

    def test_fail_closed_and_no_replay(self):
        job = self.submit()
        self.store.claim({"portfolio.read"})
        with sqlite3.connect(self.path) as db:
            db.execute("UPDATE native_jobs SET updated_at='2000-01-01T00:00:00+00:00'")
        self.assertIsNone(run_once(self.store, {"portfolio.read": lambda: {}}))
        self.assertEqual(self.store.get("owner", job["id"])["state"], "failed")
        with self.assertRaises(ValueError):
            self.store.complete_claim("owner", job["id"], {})

    def test_upstream_error_no_result(self):
        job = self.submit()
        def failure():
            raise OSError("private error")
        self.assertEqual(run_once(self.store, {"portfolio.read": failure})["state"], "failed")
        self.assertIsNone(self.store.result("owner", job["id"]))

    @patch("lia.native_worker.urlopen")
    def test_account_identity_and_zero(self, opener):
        import json
        response = MagicMock()
        response.geturl.return_value = ACCOUNT_URL
        response.read.return_value = json.dumps({"address": LIA_PUBLIC_ADDRESS, "balance": "0", "nonce": 0}).encode()
        opener.return_value.__enter__.return_value = response
        self.assertEqual(observe_portfolio()["balance_atomic"], "0")
        response.read.return_value = b'{"address":"other","balance":"0","nonce":0}'
        with self.assertRaises(ValueError):
            observe_portfolio()

if __name__ == "__main__":
    unittest.main()
