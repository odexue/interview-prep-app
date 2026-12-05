from dataclasses import dataclass
from typing import Any


@dataclass
class Change:
    path: str
    kind: str  # "added" | "removed" | "changed"
    old: Any = None
    new: Any = None


def diff(old: dict, new: dict) -> list[Change]:
    """Return changes from old to new, sorted by dotted path."""
    # TODO: implement
    return []
