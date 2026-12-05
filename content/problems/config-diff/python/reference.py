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
    out: list[Change] = []
    _walk("", old, new, out)
    return sorted(out, key=lambda c: c.path)


def _walk(prefix: str, old: dict, new: dict, out: list[Change]) -> None:
    def join(k: str) -> str:
        return f"{prefix}.{k}" if prefix else k

    for k, ov in old.items():
        if k not in new:
            out.append(Change(join(k), "removed", old=ov))
            continue
        nv = new[k]
        if isinstance(ov, dict) and isinstance(nv, dict):
            _walk(join(k), ov, nv, out)
        elif ov != nv or type(ov) is not type(nv):
            out.append(Change(join(k), "changed", old=ov, new=nv))
    for k, nv in new.items():
        if k not in old:
            out.append(Change(join(k), "added", new=nv))
