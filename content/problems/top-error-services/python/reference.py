from collections import Counter


def top_error_services(lines: list[str], k: int) -> list[str]:
    """Return the k services with the most ERROR lines, highest first, ties by name."""
    counts: Counter[str] = Counter()
    for line in lines:
        fields = line.split()
        if len(fields) >= 3 and fields[1] == "ERROR":
            counts[fields[2]] += 1
    ranked = sorted(counts, key=lambda name: (-counts[name], name))
    return ranked[:k]
