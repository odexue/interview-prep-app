from typing import Callable


class IdempotencyStore:
    """Runs each key's operation once and remembers successes. Thread-safe."""

    def __init__(self):
        # TODO: implement
        pass

    def do(self, key: str, fn: Callable[[], str]) -> str:
        # TODO: implement
        return fn()
