import pytest

from solution import Policy, retry


class Flaky(Exception):
    pass


def almost_one() -> float:
    return 0.999999999


def test_succeeds_after_retries():
    delays = []
    calls = []

    def fn(attempt):
        calls.append(attempt)
        if attempt < 3:
            raise Flaky()
        return "ok"

    policy = Policy(max_attempts=5, base_delay=0.1, max_delay=10, multiplier=2)
    assert retry(fn, policy, delays.append, almost_one) == "ok"
    assert calls == [1, 2, 3]
    assert len(delays) == 2


def test_gives_up_with_last_error():
    def fn(attempt):
        raise Flaky(f"attempt {attempt}")

    policy = Policy(max_attempts=3, base_delay=0.001, max_delay=1, multiplier=2)
    with pytest.raises(Flaky, match="attempt 3"):
        retry(fn, policy, lambda _: None, almost_one)
