import bisect
import zlib


def _hash(s: str) -> int:
    return zlib.crc32(s.encode())


class Ring:
    """Consistent hashing ring with virtual nodes (CRC-32 via zlib.crc32)."""

    def __init__(self, replicas: int):
        self._replicas = replicas
        self._nodes: set[str] = set()
        self._ring: list[tuple[int, str]] = []  # sorted (hash, node)

    def add(self, node: str) -> None:
        if node in self._nodes:
            return
        self._nodes.add(node)
        for i in range(self._replicas):
            bisect.insort(self._ring, (_hash(f"{node}#{i}"), node))

    def remove(self, node: str) -> None:
        if node not in self._nodes:
            return
        self._nodes.discard(node)
        self._ring = [v for v in self._ring if v[1] != node]

    def get(self, key: str) -> str | None:
        if not self._ring:
            return None
        i = bisect.bisect_left(self._ring, (_hash(key), ""))
        if i == len(self._ring):
            i = 0
        return self._ring[i][1]
