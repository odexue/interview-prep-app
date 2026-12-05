from typing import Callable


class LeaseManager:
    """Single leader lease with fencing tokens. Thread-safe."""

    def __init__(self, ttl: float, now: Callable[[], float]):
        # TODO: implement
        pass

    def acquire(self, node: str) -> int | None:
        # TODO: implement
        return None

    def renew(self, node: str, token: int) -> bool:
        # TODO: implement
        return False

    def release(self, node: str, token: int) -> bool:
        # TODO: implement
        return False

    def holder(self) -> str | None:
        # TODO: implement
        return None


class StaleTokenError(Exception):
    pass


class Store:
    """Shared storage that rejects writes with stale fencing tokens. Thread-safe."""

    def __init__(self):
        # TODO: implement
        pass

    def write(self, token: int, key: str, value: str) -> None:
        # TODO: implement
        pass

    def get(self, key: str) -> str | None:
        # TODO: implement
        return None
