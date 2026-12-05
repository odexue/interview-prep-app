from typing import Callable


class SlidingWindowLimiter:
    """At most `limit` requests per key in any rolling window. Thread-safe."""

    def __init__(self, limit: int, window_sec: float, now: Callable[[], float]):
        # TODO: implement
        pass

    def allow(self, key: str) -> bool:
        """Report whether key may make a request now, recording it if so."""
        # TODO: implement
        return False

    def tracked(self, key: str) -> int:
        """Number of stored timestamps for key (tests use this to check memory)."""
        # TODO: implement
        return 0
