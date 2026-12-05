from typing import Callable


class TokenBucket:
    """Token bucket rate limiter. Must be safe to use from multiple threads."""

    def __init__(self, capacity: int, refill_per_sec: float, now: Callable[[], float]):
        # TODO: implement
        pass

    def allow(self, n: int = 1) -> bool:
        """Take n tokens if they're all available and report whether it did."""
        # TODO: implement
        return False
