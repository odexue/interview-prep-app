import threading
from typing import Callable


class LeaseManager:
    """Single leader lease with fencing tokens. Thread-safe."""

    def __init__(self, ttl: float, now: Callable[[], float]):
        self._ttl = ttl
        self._now = now
        self._lock = threading.Lock()
        self._holder: str | None = None
        self._token = 0
        self._expires = 0.0
        self._issued = 0

    def _valid(self, t: float) -> bool:
        return self._holder is not None and t < self._expires

    def acquire(self, node: str) -> int | None:
        with self._lock:
            t = self._now()
            if self._valid(t):
                if self._holder != node:
                    return None
                self._expires = t + self._ttl
                return self._token
            self._issued += 1
            self._holder, self._token, self._expires = node, self._issued, t + self._ttl
            return self._token

    def renew(self, node: str, token: int) -> bool:
        with self._lock:
            t = self._now()
            if not self._valid(t) or self._holder != node or self._token != token:
                return False
            self._expires = t + self._ttl
            return True

    def release(self, node: str, token: int) -> bool:
        with self._lock:
            if not self._valid(self._now()) or self._holder != node or self._token != token:
                return False
            self._holder = None
            return True

    def holder(self) -> str | None:
        with self._lock:
            return self._holder if self._valid(self._now()) else None


class StaleTokenError(Exception):
    pass


class Store:
    """Shared storage that rejects writes with stale fencing tokens. Thread-safe."""

    def __init__(self):
        self._lock = threading.Lock()
        self._highest = 0
        self._data: dict[str, str] = {}

    def write(self, token: int, key: str, value: str) -> None:
        with self._lock:
            if token < self._highest:
                raise StaleTokenError(f"token {token} < {self._highest}")
            self._highest = token
            self._data[key] = value

    def get(self, key: str) -> str | None:
        with self._lock:
            return self._data.get(key)
