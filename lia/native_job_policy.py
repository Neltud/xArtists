"""Native LIA job policy, independent of Vellum and transaction execution."""
from dataclasses import dataclass
from enum import Enum

class JobKind(str, Enum):
    EDITORIAL = "editorial.daily"
    NFT = "nft.prepare"
    MARKET = "market.observe"
    PORTFOLIO = "portfolio.read"

class JobState(str, Enum):
    QUEUED = "queued"
    RUNNING = "running"
    REVIEW = "awaiting_review"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    CANCELLED = "cancelled"

_TRANSITIONS = {
    JobState.QUEUED: {JobState.RUNNING, JobState.CANCELLED},
    JobState.RUNNING: {JobState.REVIEW, JobState.SUCCEEDED, JobState.FAILED, JobState.CANCELLED},
    JobState.REVIEW: {JobState.SUCCEEDED, JobState.FAILED, JobState.CANCELLED},
}
_REVIEW_REQUIRED = {JobKind.EDITORIAL, JobKind.NFT}

@dataclass(frozen=True)
class Job:
    kind: JobKind
    state: JobState = JobState.QUEUED

    def advance(self, target: JobState, *, reviewed: bool = False) -> "Job":
        if target not in _TRANSITIONS.get(self.state, set()):
            raise ValueError("Invalid job transition")
        if self.kind in _REVIEW_REQUIRED and target == JobState.SUCCEEDED:
            if self.state != JobState.REVIEW or not reviewed:
                raise ValueError("Review required")
        return Job(self.kind, target)

def authorize_job(kind: str, permissions: set[str]) -> Job:
    """Permissions must originate from a trusted server identity, never request input."""
    parsed = JobKind(kind)
    if parsed.value not in permissions:
        raise PermissionError("Job permission denied")
    return Job(parsed)
