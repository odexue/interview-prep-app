from solution import IdempotencyStore


def test_caches_success():
    store = IdempotencyStore()
    calls = []

    def charge():
        calls.append(1)
        return "charge_123"

    assert store.do("key-1", charge) == "charge_123"
    assert store.do("key-1", charge) == "charge_123"
    assert len(calls) == 1


def test_different_keys():
    store = IdempotencyStore()
    assert store.do("a", lambda: "A") == "A"
    assert store.do("b", lambda: "B") == "B"
