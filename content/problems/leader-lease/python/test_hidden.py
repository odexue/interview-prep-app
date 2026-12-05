import threading

import pytest

from solution import LeaseManager, StaleTokenError, Store
from test_solution import FakeClock


def test_hidden_expires_at_deadline():
    clock = FakeClock()
    m = LeaseManager(10, clock.now)
    m.acquire("a")
    clock.t = 1009.999
    assert m.acquire("b") is None
    clock.t = 1010.0
    assert m.holder() is None


def test_hidden_reacquire_keeps_token_and_extends():
    clock = FakeClock()
    m = LeaseManager(10, clock.now)
    t1 = m.acquire("a")
    clock.t += 8
    assert m.acquire("a") == t1
    clock.t += 8
    assert m.holder() == "a"


def test_hidden_renew_and_release_checks():
    clock = FakeClock()
    m = LeaseManager(10, clock.now)
    tok = m.acquire("a")
    assert not m.renew("a", tok + 1) and not m.renew("b", tok)
    clock.t += 9
    assert m.renew("a", tok)
    clock.t += 9
    assert m.holder() == "a"
    assert not m.release("b", tok)
    assert m.release("a", tok)
    assert m.holder() is None
    tok2 = m.acquire("b")
    assert tok2 == tok + 1
    clock.t += 20
    assert not m.renew("b", tok2)


def test_hidden_fencing_rejects_paused_leader():
    clock = FakeClock()
    m = LeaseManager(10, clock.now)
    store = Store()
    tok_a = m.acquire("a")
    store.write(tok_a, "config", "from-a")
    clock.t += 15
    tok_b = m.acquire("b")
    assert tok_b > tok_a
    store.write(tok_b, "config", "from-b")
    with pytest.raises(StaleTokenError):
        store.write(tok_a, "config", "stale-a")
    assert store.get("config") == "from-b"
    store.write(tok_b, "other", "x")


def test_hidden_concurrent_acquire():
    clock = FakeClock()
    m = LeaseManager(60, clock.now)
    results = []
    lock = threading.Lock()

    def worker(i):
        tok = m.acquire(f"node-{i}")
        with lock:
            results.append(tok)

    threads = [threading.Thread(target=worker, args=(i,)) for i in range(50)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert sum(r is not None for r in results) == 1
