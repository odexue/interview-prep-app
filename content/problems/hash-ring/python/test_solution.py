from solution import Ring


def make_ring():
    ring = Ring(50)
    for n in ("cache-a", "cache-b", "cache-c"):
        ring.add(n)
    return ring


def test_same_key_same_node():
    ring = make_ring()
    for i in range(100):
        k = f"user:{i}"
        assert ring.get(k) is not None and ring.get(k) == ring.get(k)


def test_uses_all_nodes():
    ring = make_ring()
    assert {ring.get(f"user:{i}") for i in range(1000)} == {"cache-a", "cache-b", "cache-c"}
