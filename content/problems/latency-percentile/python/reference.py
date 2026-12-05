import math


def percentile(values: list[float], p: float) -> float:
    """Nearest-rank p-th percentile (0 < p <= 100).

    Raise ValueError for empty input or invalid p. Must not modify values.
    """
    if not values:
        raise ValueError("no values")
    if not 0 < p <= 100:
        raise ValueError("p must be in (0, 100]")
    ordered = sorted(values)
    rank = max(1, math.ceil(p / 100 * len(ordered)))
    return ordered[rank - 1]
