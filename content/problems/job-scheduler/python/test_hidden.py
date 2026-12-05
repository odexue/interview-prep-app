import pytest

from solution import Job, Scheduler
from test_solution import drain


def test_hidden_fifo_within_priority():
    s = Scheduler()
    for job_id in "abcd":
        s.submit(Job(job_id, 3))
    assert drain(s) == ["a", "b", "c", "d"]


def test_hidden_retry_goes_to_back():
    s = Scheduler()
    s.submit(Job("a", 1, max_retries=3))
    s.submit(Job("b", 1))
    s.submit(Job("c", 1))
    s.fail(s.next().id)
    assert drain(s) == ["b", "c", "a"]


def test_hidden_exact_retry_count():
    s = Scheduler()
    s.submit(Job("x", 1, max_retries=2))
    runs = 0
    while (job := s.next()) is not None:
        runs += 1
        s.fail(job.id)
    assert runs == 3


def test_hidden_zero_retries():
    s = Scheduler()
    s.submit(Job("once", 1))
    s.fail(s.next().id)
    assert s.pending() == 0 and s.dead_letters() == ["once"]


def test_hidden_errors():
    s = Scheduler()
    s.submit(Job("a", 0))
    with pytest.raises(ValueError):
        s.submit(Job("a", 0))
    with pytest.raises(ValueError):
        s.complete("a")
    with pytest.raises(ValueError):
        s.fail("nope")
    job = s.next()
    with pytest.raises(ValueError):
        s.submit(Job(job.id, 0))
    s.fail(job.id)
    with pytest.raises(ValueError):
        s.submit(Job(job.id, 0))
    with pytest.raises(ValueError):
        s.complete(job.id)


def test_hidden_dead_letter_order_and_copy():
    s = Scheduler()
    s.submit(Job("first", 2))
    s.submit(Job("second", 1))
    s.fail(s.next().id)
    s.fail(s.next().id)
    dl = s.dead_letters()
    assert dl == ["first", "second"]
    dl[0] = "mutated"
    assert s.dead_letters()[0] == "first"


def test_hidden_large():
    s = Scheduler()
    for i in range(100_000):
        s.submit(Job(str(i), i % 10))
    prev, count = 10, 0
    while (job := s.next()) is not None:
        assert job.priority <= prev
        prev = job.priority
        count += 1
        s.complete(job.id)
    assert count == 100_000
