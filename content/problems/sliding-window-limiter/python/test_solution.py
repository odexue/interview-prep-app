from solution import SlidingWindowLimiter


class FakeClock:
    def __init__(self):
        self.t = 0.0

    def now(self) -> float:
        return self.t


def test_example_sequence():
    clock = FakeClock()
    limiter = SlidingWindowLimiter(2, 10, clock.now)
    for at, want in [(0, True), (1, True), (5, False), (10, True), (10.5, False)]:
        clock.t = at
        assert limiter.allow("a") is want, f"t={at}"
