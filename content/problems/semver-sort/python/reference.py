import functools
import re

_SEMVER = re.compile(
    r"^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)"
    r"(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?"
    r"(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$"
)


def _parse(s: str) -> tuple[tuple[int, int, int], list[str]]:
    m = _SEMVER.fullmatch(s)
    if not m:
        raise ValueError(f"invalid version {s!r}")
    pre = m.group(4).split(".") if m.group(4) else []
    for ident in pre:
        if ident.isdigit() and len(ident) > 1 and ident[0] == "0":
            raise ValueError(f"invalid version {s!r}: leading zero in {ident!r}")
    return (int(m.group(1)), int(m.group(2)), int(m.group(3))), pre


def _cmp_ident(a: str, b: str) -> int:
    an, bn = a.isdigit(), b.isdigit()
    if an and bn:
        return (int(a) > int(b)) - (int(a) < int(b))
    if an:
        return -1
    if bn:
        return 1
    return (a > b) - (a < b)


def _cmp(a, b) -> int:
    (ac, ap), (bc, bp) = a, b
    if ac != bc:
        return -1 if ac < bc else 1
    if not ap or not bp:
        return len(bp) - len(ap)
    for x, y in zip(ap, bp):
        c = _cmp_ident(x, y)
        if c:
            return c
    return len(ap) - len(bp)


def sort_versions(versions: list[str]) -> list[str]:
    """Sort by SemVer 2.0 precedence, lowest first. Raise ValueError on invalid input."""
    parsed = [(_parse(v), v) for v in versions]
    parsed.sort(key=functools.cmp_to_key(lambda a, b: _cmp(a[0], b[0])))
    return [v for _, v in parsed]
