import pytest

from solution import PermanentError, Policy, retry
from test_solution import Flaky, almost_one


def always_fail(attempt):
    raise Flaky()


def test_hidden_delay_sequence_capped():
    delays = []
    policy = Policy(max_attempts=6, base_delay=0.1, max_delay=0.5, multiplier=2)
    with pytest.raises(Flaky):
        retry(always_fail, policy, delays.append, almost_one)
    assert delays == pytest.approx([0.1, 0.2, 0.4, 0.5, 0.5], abs=1e-6)


def test_hidden_jitter_scales():
    delays = []
    policy = Policy(max_attempts=3, base_delay=1, max_delay=60, multiplier=3)
    with pytest.raises(Flaky):
        retry(always_fail, policy, delays.append, lambda: 0.5)
    assert delays == pytest.approx([0.5, 1.5])


def test_hidden_permanent_stops():
    delays = []
    calls = []

    def fn(attempt):
        calls.append(attempt)
        raise PermanentError("400 bad request")

    policy = Policy(max_attempts=5, base_delay=0.001, max_delay=1, multiplier=2)
    with pytest.raises(PermanentError):
        retry(fn, policy, delays.append, almost_one)
    assert calls == [1] and delays == []


def test_hidden_single_attempt():
    delays = []
    policy = Policy(max_attempts=1, base_delay=1, max_delay=1, multiplier=2)
    with pytest.raises(Flaky):
        retry(always_fail, policy, delays.append, almost_one)
    assert delays == [], "no sleeping after the final attempt"


def test_hidden_no_sleep_after_last_attempt():
    delays = []
    policy = Policy(max_attempts=4, base_delay=1, max_delay=100, multiplier=2)
    with pytest.raises(Flaky):
        retry(always_fail, policy, delays.append, almost_one)
    assert len(delays) == 3
