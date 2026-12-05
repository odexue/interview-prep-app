import threading

from solution import TokenBucket
from test_solution import FakeClock


def test_hidden_fractional_accumulates():
    clock = FakeClock()
    bucket = TokenBucket(1, 1, clock.now)
    bucket.allow()
    for _ in range(3):
        clock.advance(0.25)
        assert not bucket.allow()
    clock.advance(0.25)
    assert bucket.allow(), "fractional refills should add up to a full token"


def test_hidden_caps_at_capacity():
    clock = FakeClock()
    bucket = TokenBucket(3, 10, clock.now)
    clock.advance(3600)
    assert sum(bucket.allow() for _ in range(10)) == 3


def test_hidden_allow_n_all_or_nothing():
    clock = FakeClock()
    bucket = TokenBucket(5, 1, clock.now)
    assert bucket.allow(3)
    assert not bucket.allow(3)
    assert bucket.allow(2), "a failed allow(n) must not consume tokens"


def test_hidden_larger_than_capacity():
    clock = FakeClock()
    bucket = TokenBucket(5, 100, clock.now)
    clock.advance(3600)
    assert not bucket.allow(6)


def test_hidden_clock_backwards():
    clock = FakeClock()
    bucket = TokenBucket(1, 1, clock.now)
    bucket.allow()
    clock.advance(-10)
    assert not bucket.allow()
    clock.advance(10.5)
    assert not bucket.allow(), "only 0.5s has passed since the last real refill"


def test_hidden_concurrent_no_over_admit():
    clock = FakeClock()
    bucket = TokenBucket(50, 0, clock.now)
    results = []
    lock = threading.Lock()

    def worker():
        ok = bucket.allow()
        with lock:
            results.append(ok)

    threads = [threading.Thread(target=worker) for _ in range(200)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert sum(results) == 50
