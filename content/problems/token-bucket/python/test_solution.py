from solution import TokenBucket


class FakeClock:
    def __init__(self, t: float = 1_700_000_000.0):
        self.t = t

    def now(self) -> float:
        return self.t

    def advance(self, seconds: float) -> None:
        self.t += seconds


def test_starts_full():
    clock = FakeClock()
    bucket = TokenBucket(2, 1, clock.now)
    assert bucket.allow() and bucket.allow()
    assert not bucket.allow()


def test_refills():
    clock = FakeClock()
    bucket = TokenBucket(2, 1, clock.now)
    bucket.allow()
    bucket.allow()
    clock.advance(1.5)
    assert bucket.allow()
    assert not bucket.allow(), "only 0.5 tokens should remain"
