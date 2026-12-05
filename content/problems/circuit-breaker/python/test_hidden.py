import threading

import pytest

from solution import CircuitBreaker, CircuitOpenError
from test_solution import Down, FakeClock, fail, ok


def failing(breaker):
    with pytest.raises(Down):
        breaker.call(fail)


def test_hidden_success_resets_count():
    clock = FakeClock()
    breaker = CircuitBreaker(3, 1, clock.now)
    failing(breaker)
    failing(breaker)
    breaker.call(ok)
    failing(breaker)
    failing(breaker)
    assert breaker.state == "closed"
    failing(breaker)
    assert breaker.state == "open"


def test_hidden_failed_trial_reopens():
    clock = FakeClock()
    breaker = CircuitBreaker(1, 10, clock.now)
    failing(breaker)
    clock.t += 10
    failing(breaker)
    assert breaker.state == "open"
    clock.t += 9
    assert breaker.state == "open", "timeout restarts from the failed trial"
    clock.t += 1
    assert breaker.state == "half-open"


def test_hidden_single_concurrent_trial():
    clock = FakeClock()
    breaker = CircuitBreaker(1, 1, clock.now)
    failing(breaker)
    clock.t += 1

    started = threading.Event()
    release = threading.Event()
    calls = []

    def slow_trial():
        calls.append("trial")
        started.set()
        release.wait(5)
        return "ok"

    t = threading.Thread(target=breaker.call, args=(slow_trial,))
    t.start()
    assert started.wait(5)
    rejected = 0
    for _ in range(20):
        try:
            breaker.call(lambda: calls.append("extra"))
        except CircuitOpenError:
            rejected += 1
    release.set()
    t.join()
    assert calls == ["trial"] and rejected == 20


def test_hidden_closed_after_trial_resets_failures():
    clock = FakeClock()
    breaker = CircuitBreaker(2, 1, clock.now)
    failing(breaker)
    failing(breaker)
    clock.t += 1
    breaker.call(ok)
    failing(breaker)
    assert breaker.state == "closed"
