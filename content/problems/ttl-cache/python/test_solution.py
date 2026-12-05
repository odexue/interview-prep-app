from solution import TTLCache


class FakeClock:
    def __init__(self):
        self.t = 1_700_000_000.0

    def now(self) -> float:
        return self.t

    def advance(self, seconds: float) -> None:
        self.t += seconds


def test_set_get_expire():
    clock = FakeClock()
    cache = TTLCache(clock.now)
    cache.set("svc", "10.0.0.1", 5)
    assert cache.get("svc") == "10.0.0.1"
    clock.advance(6)
    assert cache.get("svc") is None
