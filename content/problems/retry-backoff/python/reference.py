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
    for attempt in range(1, policy.max_attempts + 1):
        try:
            return fn(attempt)
        except PermanentError:
            raise
        except Exception:
            if attempt == policy.max_attempts:
                raise
        delay = min(policy.max_delay, policy.base_delay * policy.multiplier ** (attempt - 1))
        sleep(rand() * delay)
    raise ValueError("max_attempts must be at least 1")
