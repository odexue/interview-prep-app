import threading
from typing import Callable


class TTLCache:
    """Values expire ttl seconds after they're set. Thread-safe."""

    def __init__(self, now: Callable[[], float]):
        self._now = now
        self._items: dict[str, tuple[str, float]] = {}
        self._lock = threading.Lock()

    def set(self, key: str, value: str, ttl: float) -> None:
        with self._lock:
            self._items[key] = (value, self._now() + ttl)

    def get(self, key: str) -> str | None:
        with self._lock:
            item = self._items.get(key)
            if item is None or self._now() >= item[1]:
                return None
            return item[0]

    def __len__(self) -> int:
        """Number of unexpired entries."""
        with self._lock:
            now = self._now()
            return sum(1 for _, expires in self._items.values() if now < expires)

    def purge(self) -> int:
        """Delete expired entries and return how many were removed."""
        with self._lock:
            now = self._now()
            expired = [k for k, (_, expires) in self._items.items() if now >= expires]
            for k in expired:
                del self._items[k]
            return len(expired)
