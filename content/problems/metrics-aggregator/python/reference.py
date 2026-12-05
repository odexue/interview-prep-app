import math
import threading
from dataclasses import dataclass


@dataclass
class Stats:
    count: int
    error_rate: float
    p99: float


class Aggregator:
    """Per-service request metrics over a sliding window. Thread-safe."""

    def __init__(self, window_sec: float):
        self._window = window_sec
        self._events: dict[str, list[tuple[float, float, bool]]] = {}
        self._horizon: float | None = None
        self._lock = threading.Lock()

    def record(self, service: str, at: float, latency_ms: float, is_error: bool) -> None:
        with self._lock:
            if self._horizon is not None and at <= self._horizon:
                return
            self._events.setdefault(service, []).append((at, latency_ms, is_error))

    def stats(self, service: str, now: float) -> Stats | None:
        with self._lock:
            cutoff = now - self._window
            if self._horizon is None or cutoff > self._horizon:
                self._horizon = cutoff
                for svc, evs in self._events.items():
                    self._events[svc] = [e for e in evs if e[0] > cutoff]
            window = [e for e in self._events.get(service, []) if cutoff < e[0] <= now]
        if not window:
            return None
        latencies = sorted(e[1] for e in window)
        errors = sum(1 for e in window if e[2])
        rank = math.ceil(0.99 * len(latencies))
        return Stats(len(window), errors / len(window), latencies[rank - 1])

    def stored(self, service: str) -> int:
        with self._lock:
            return len(self._events.get(service, []))
