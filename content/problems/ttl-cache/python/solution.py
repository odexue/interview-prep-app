from typing import Callable


class TTLCache:
    """Values expire ttl seconds after they're set. Thread-safe."""

    def __init__(self, now: Callable[[], float]):
        # TODO: implement
        pass

    def set(self, key: str, value: str, ttl: float) -> None:
        # TODO: implement
        pass

    def get(self, key: str) -> str | None:
        # TODO: implement
        return None

    def __len__(self) -> int:
        """Number of unexpired entries."""
        # TODO: implement
        return 0

    def purge(self) -> int:
        """Delete expired entries and return how many were removed."""
        # TODO: implement
        return 0
