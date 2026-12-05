import threading
from typing import Callable, TypeVar

T = TypeVar("T")


class CircuitOpenError(Exception):
    pass


class CircuitBreaker:
    """Circuit breaker: closed -> open -> half-open. Thread-safe."""

    def __init__(self, failure_threshold: int, open_timeout: float, now: Callable[[], float]):
        self._threshold = failure_threshold
        self._timeout = open_timeout
        self._now = now
        self._lock = threading.Lock()
        self._failures = 0
        self._open = False
        self._opened_at = 0.0
        self._trial = False

    def _state(self) -> str:
        if not self._open:
            return "closed"
        return "half-open" if self._now() - self._opened_at >= self._timeout else "open"

    def call(self, fn: Callable[[], T]) -> T:
        with self._lock:
            state = self._state()
            is_trial = False
            if state == "open" or (state == "half-open" and self._trial):
                raise CircuitOpenError()
            if state == "half-open":
                self._trial = is_trial = True
        try:
            result = fn()
        except Exception:
            with self._lock:
                if is_trial:
                    self._trial = False
                    self._opened_at = self._now()
                elif not self._open:
                    self._failures += 1
                    if self._failures >= self._threshold:
                        self._open = True
                        self._opened_at = self._now()
            raise
        with self._lock:
            if is_trial:
                self._trial = False
            self._failures = 0
            self._open = False
        return result

    @property
    def state(self) -> str:
        with self._lock:
            return self._state()
