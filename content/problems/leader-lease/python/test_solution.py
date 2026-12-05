from solution import LeaseManager


class FakeClock:
    def __init__(self):
        self.t = 1000.0

    def now(self) -> float:
        return self.t


def test_single_leader():
    clock = FakeClock()
    m = LeaseManager(10, clock.now)
    assert m.acquire("a") == 1
    assert m.acquire("b") is None
    assert m.holder() == "a"


def test_expiry_allows_takeover():
    clock = FakeClock()
    m = LeaseManager(10, clock.now)
    m.acquire("a")
    clock.t += 11
    assert m.acquire("b") == 2
