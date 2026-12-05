from dataclasses import dataclass
from typing import Callable, TypeVar

T = TypeVar("T")


@dataclass
class Policy:
    max_attempts: int
    base_delay: float
    max_delay: float
    multiplier: float


class PermanentError(Exception):
    """Raise (or wrap) to signal an error that must not be retried."""


def retry(fn: Callable[[int], T], policy: Policy, sleep: Callable[[float], None], rand: Callable[[], float]) -> T:
    """Call fn(attempt) with exponential backoff and full jitter between attempts."""
    # TODO: implement
    return fn(1)
