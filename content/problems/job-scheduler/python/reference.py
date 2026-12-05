import heapq
import itertools
from dataclasses import dataclass


@dataclass
class Job:
    id: str
    priority: int
    max_retries: int = 0


class Scheduler:
    """In-memory priority job queue with retries. Errors raise ValueError."""

    def __init__(self):
        self._heap: list[tuple[int, int, Job]] = []
        self._seq = itertools.count()
        self._state: dict[str, str] = {}
        self._running: dict[str, Job] = {}
        self._failures: dict[str, int] = {}
        self._dead: list[str] = []

    def _enqueue(self, job: Job) -> None:
        heapq.heappush(self._heap, (-job.priority, next(self._seq), job))
        self._state[job.id] = "pending"

    def submit(self, job: Job) -> None:
        if job.id in self._state:
            raise ValueError(f"job {job.id!r} already exists")
        self._enqueue(job)

    def next(self) -> Job | None:
        if not self._heap:
            return None
        _, _, job = heapq.heappop(self._heap)
        self._state[job.id] = "running"
        self._running[job.id] = job
        return job

    def _require_running(self, job_id: str) -> Job:
        if self._state.get(job_id) != "running":
            raise ValueError(f"job {job_id!r} is not running")
        return self._running.pop(job_id)

    def complete(self, job_id: str) -> None:
        self._require_running(job_id)
        del self._state[job_id]
        self._failures.pop(job_id, None)

    def fail(self, job_id: str) -> None:
        job = self._require_running(job_id)
        self._failures[job_id] = self._failures.get(job_id, 0) + 1
        if self._failures[job_id] <= job.max_retries:
            self._enqueue(job)
        else:
            self._state[job_id] = "dead"
            self._dead.append(job_id)

    def dead_letters(self) -> list[str]:
        return list(self._dead)

    def pending(self) -> int:
        return len(self._heap)
