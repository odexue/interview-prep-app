from typing import Callable, TypeVar

T = TypeVar("T")


class CircuitOpenError(Exception):
    pass


class CircuitBreaker:
    """Circuit breaker: closed -> open -> half-open. Thread-safe."""

    def __init__(self, failure_threshold: int, open_timeout: float, now: Callable[[], float]):
        # TODO: implement
        pass

    def call(self, fn: Callable[[], T]) -> T:
        # TODO: implement
        return fn()

    @property
    def state(self) -> str:
        # TODO: implement
        return "closed"
