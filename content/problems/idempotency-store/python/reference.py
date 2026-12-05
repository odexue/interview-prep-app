import threading
from typing import Callable


class _Call:
    def __init__(self):
        self.done = threading.Event()
        self.result: str | None = None
        self.error: BaseException | None = None


class IdempotencyStore:
    """Runs each key's operation once and remembers successes. Thread-safe."""

    def __init__(self):
        self._lock = threading.Lock()
        self._inflight: dict[str, _Call] = {}
        self._results: dict[str, str] = {}

    def do(self, key: str, fn: Callable[[], str]) -> str:
        with self._lock:
            if key in self._results:
                return self._results[key]
            call = self._inflight.get(key)
            owner = call is None
            if owner:
                call = _Call()
                self._inflight[key] = call
        if not owner:
            call.done.wait()
            if call.error is not None:
                raise call.error
            return call.result

        try:
            call.result = fn()
        except BaseException as e:
            call.error = e
        with self._lock:
            del self._inflight[key]
            if call.error is None:
                self._results[key] = call.result
        call.done.set()
        if call.error is not None:
            raise call.error
        return call.result
