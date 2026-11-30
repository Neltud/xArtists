import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from lia.native_job_store import JobStore
from lia.native_job_policy import JobState

class NativeJobStoreTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / "jobs.db"
        self.store = JobStore(self.path)
        self.permissions = {"editorial.daily", "portfolio.read"}

    def test_persistence_and_scope(self):
        first = self.store.submit("owner", "daily", "editorial.daily", self.permissions)
        self.assertEqual(JobStore(self.path).get("owner", first["id"]), first)
        self.assertEqual(self.store.submit("owner", "daily", "editorial.daily", self.permissions), first)
        with self.assertRaises(KeyError):
            self.store.get("another", first["id"])
        with self.assertRaises(ValueError):
            self.store.submit("owner", "daily", "portfolio.read", self.permissions)
        with self.assertRaises(PermissionError):
            self.store.submit("owner", "daily", "editorial.daily", set())

    def test_atomic_claim_and_review(self):
        job = self.store.submit("owner", "daily", "editorial.daily", self.permissions)
        self.assertIsNone(self.store.claim({"portfolio.read"}))
        with ThreadPoolExecutor(max_workers=4) as pool:
            claims = list(pool.map(lambda _: self.store.claim(self.permissions), range(4)))
        self.assertEqual(sum(c is not None for c in claims), 1)
        with self.assertRaises(ValueError):
            self.store.advance("owner", job["id"], JobState.QUEUED, JobState.CANCELLED)
        self.store.advance("owner", job["id"], JobState.RUNNING, JobState.REVIEW)
        with self.assertRaises(ValueError):
            self.store.advance("owner", job["id"], JobState.REVIEW, JobState.SUCCEEDED)
        self.store.advance("owner", job["id"], JobState.REVIEW, JobState.SUCCEEDED, reviewed=True)
        self.assertEqual(self.store.get("owner", job["id"])["state"], "succeeded")

if __name__ == "__main__":
    unittest.main()
