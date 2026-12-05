import pytest

from solution import CircuitBreaker, CircuitOpenError


class Down(Exception):
    pass


class FakeClock:
    def __init__(self):
        self.t = 1_700_000_000.0

    def now(self) -> float:
        return self.t


def fail():
    raise Down()


def ok():
    return "ok"


def test_opens_after_threshold():
    clock = FakeClock()
    breaker = CircuitBreaker(3, 10, clock.now)
    for _ in range(3):
        with pytest.raises(Down):
            breaker.call(fail)
    assert breaker.state == "open"
    called = []
    with pytest.raises(CircuitOpenError):
        breaker.call(lambda: called.append(1))
    assert called == [], "an open breaker must not call fn"


def test_half_open_then_close():
    clock = FakeClock()
    breaker = CircuitBreaker(1, 10, clock.now)
    with pytest.raises(Down):
        breaker.call(fail)
    clock.t += 10
    assert breaker.state == "half-open"
    assert breaker.call(ok) == "ok"
    assert breaker.state == "closed"
