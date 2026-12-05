import zlib

from solution import Ring


def owners(ring, n):
    return {f"key-{i}": ring.get(f"key-{i}") for i in range(n)}


def test_hidden_empty():
    ring = Ring(10)
    assert ring.get("x") is None
    ring.add("a")
    ring.remove("a")
    assert ring.get("x") is None


def test_hidden_remove_moves_only_that_node():
    ring = Ring(100)
    for n in "abcd":
        ring.add(n)
    before = owners(ring, 5000)
    ring.remove("c")
    after = owners(ring, 5000)
    for k, was in before.items():
        if was != "c":
            assert after[k] == was
        assert after[k] != "c"


def test_hidden_add_moves_about_one_nth():
    ring = Ring(100)
    for n in "abcd":
        ring.add(n)
    before = owners(ring, 10000)
    ring.add("e")
    after = owners(ring, 10000)
    moved = [k for k in before if before[k] != after[k]]
    assert all(after[k] == "e" for k in moved), "keys must only move to the new node"
    assert 1000 <= len(moved) <= 3200


def test_hidden_balanced():
    ring = Ring(200)
    nodes = ["n1", "n2", "n3", "n4", "n5"]
    for n in nodes:
        ring.add(n)
    counts = {n: 0 for n in nodes}
    for o in owners(ring, 50000).values():
        counts[o] += 1
    assert all(6000 <= c <= 14000 for c in counts.values()), counts


def test_hidden_idempotent():
    ring = Ring(20)
    ring.add("a")
    ring.add("b")
    before = owners(ring, 500)
    ring.add("a")
    ring.remove("zzz")
    assert owners(ring, 500) == before


def test_hidden_exact_placement():
    ring = Ring(1)
    ring.add("x")
    ring.add("y")
    hx, hy = zlib.crc32(b"x#0"), zlib.crc32(b"y#0")
    (lo, lo_node), (hi, hi_node) = sorted([(hx, "x"), (hy, "y")])
    for i in range(2000):
        k = f"k{i}"
        h = zlib.crc32(k.encode())
        want = hi_node if lo < h <= hi else lo_node
        assert ring.get(k) == want, "check wrap-around and the >= comparison"
