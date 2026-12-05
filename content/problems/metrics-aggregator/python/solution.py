from dataclasses import dataclass


@dataclass
class Stats:
    count: int
    error_rate: float
    p99: float


class Aggregator:
    """Per-service request metrics over a sliding window. Thread-safe."""

    def __init__(self, window_sec: float):
        # TODO: implement
        pass

    def record(self, service: str, at: float, latency_ms: float, is_error: bool) -> None:
        # TODO: implement
        pass

    def stats(self, service: str, now: float) -> Stats | None:
        # TODO: implement
        return None

    def stored(self, service: str) -> int:
        """Number of events kept for service (tests use this to check memory)."""
        # TODO: implement
        return 0
