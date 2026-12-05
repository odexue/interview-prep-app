import threading
from collections import deque
from typing import Callable


class SlidingWindowLimiter:
    """At most `limit` requests per key in any rolling window. Thread-safe."""

    def __init__(self, limit: int, window_sec: float, now: Callable[[], float]):
        self._limit = limit
        self._window = window_sec
        self._now = now
        self._logs: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def allow(self, key: str) -> bool:
        """Report whether key may make a request now, recording it if so."""
        with self._lock:
            t = self._now()
            log = self._logs.setdefault(key, deque())
            cutoff = t - self._window
            while log and log[0] <= cutoff:
                log.popleft()
            if len(log) >= self._limit:
                return False
            log.append(t)
            return True

    def tracked(self, key: str) -> int:
        """Number of stored timestamps for key (tests use this to check memory)."""
        with self._lock:
            return len(self._logs.get(key, ()))
