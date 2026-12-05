from dataclasses import dataclass


@dataclass
class Job:
    id: str
    priority: int
    max_retries: int = 0


class Scheduler:
    """In-memory priority job queue with retries. Errors raise ValueError."""

    def __init__(self):
        # TODO: implement
        pass

    def submit(self, job: Job) -> None:
        # TODO: implement
        pass

    def next(self) -> Job | None:
        # TODO: implement
        return None

    def complete(self, job_id: str) -> None:
        # TODO: implement
        pass

    def fail(self, job_id: str) -> None:
        # TODO: implement
        pass

    def dead_letters(self) -> list[str]:
        # TODO: implement
        return []

    def pending(self) -> int:
        # TODO: implement
        return 0
