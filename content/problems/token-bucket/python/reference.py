import threading
from typing import Callable


class TokenBucket:
    """Token bucket rate limiter. Must be safe to use from multiple threads."""

    def __init__(self, capacity: int, refill_per_sec: float, now: Callable[[], float]):
        self._capacity = float(capacity)
        self._rate = refill_per_sec
        self._tokens = float(capacity)
        self._now = now
        self._last = now()
        self._lock = threading.Lock()

    def allow(self, n: int = 1) -> bool:
        """Take n tokens if they're all available and report whether it did."""
        with self._lock:
            t = self._now()
            elapsed = t - self._last
            if elapsed > 0:
                self._tokens = min(self._capacity, self._tokens + elapsed * self._rate)
                self._last = t
            if n > self._tokens:
                return False
            self._tokens -= n
            return True
