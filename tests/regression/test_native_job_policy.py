import unittest
from lia.native_job_policy import authorize_job, JobState

class NativeJobPolicyTest(unittest.TestCase):
    def test_denied(self):
        with self.assertRaises(PermissionError):
            authorize_job("portfolio.read", set())
        with self.assertRaises(ValueError):
            authorize_job("wallet.transfer", {"wallet.transfer"})

    def test_editorial_review(self):
        job = authorize_job("editorial.daily", {"editorial.daily"}).advance(JobState.RUNNING)
        with self.assertRaises(ValueError):
            job.advance(JobState.SUCCEEDED, reviewed=True)
        job = job.advance(JobState.REVIEW)
        with self.assertRaises(ValueError):
            job.advance(JobState.SUCCEEDED)
        self.assertEqual(job.advance(JobState.SUCCEEDED, reviewed=True).state, JobState.SUCCEEDED)

    def test_terminal(self):
        job = authorize_job("portfolio.read", {"portfolio.read"}).advance(JobState.CANCELLED)
        with self.assertRaises(ValueError):
            job.advance(JobState.RUNNING)

if __name__ == "__main__":
    unittest.main()
