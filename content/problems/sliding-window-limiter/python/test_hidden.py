import threading

from solution import SlidingWindowLimiter
from test_solution import FakeClock


def test_hidden_boundary_expires():
    clock = FakeClock()
    limiter = SlidingWindowLimiter(1, 10, clock.now)
    limiter.allow("a")
    clock.t = 9.999
    assert not limiter.allow("a")
    clock.t = 10
    assert limiter.allow("a"), "a request at exactly now - window has expired"


def test_hidden_rejected_not_recorded():
    clock = FakeClock()
    limiter = SlidingWindowLimiter(1, 10, clock.now)
    limiter.allow("a")
    for at in (2, 4, 6, 8):
        clock.t = at
        limiter.allow("a")
    clock.t = 10
    assert limiter.allow("a"), "rejected requests must not extend the window"


def test_hidden_independent_keys():
    clock = FakeClock()
    limiter = SlidingWindowLimiter(1, 60, clock.now)
    assert limiter.allow("a") and limiter.allow("b")
    assert not limiter.allow("a")


def test_hidden_memory_bounded():
    clock = FakeClock()
    limiter = SlidingWindowLimiter(5, 1, clock.now)
    for i in range(10_000):
        clock.t = i * 0.1
        limiter.allow("busy")
    assert limiter.tracked("busy") <= 5


def test_hidden_concurrent():
    clock = FakeClock()
    limiter = SlidingWindowLimiter(30, 60, clock.now)
    results = []
    lock = threading.Lock()

    def worker():
        ok = limiter.allow("shared")
        with lock:
            results.append(ok)

    threads = [threading.Thread(target=worker) for _ in range(300)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert sum(results) == 30
