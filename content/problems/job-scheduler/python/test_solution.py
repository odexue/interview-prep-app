from solution import Job, Scheduler


def drain(s):
    out = []
    while (job := s.next()) is not None:
        out.append(job.id)
        s.complete(job.id)
    return out


def test_priority_order():
    s = Scheduler()
    s.submit(Job("lint", 1))
    s.submit(Job("deploy", 10))
    s.submit(Job("test", 5))
    assert drain(s) == ["deploy", "test", "lint"]


def test_retry_then_dead_letter():
    s = Scheduler()
    s.submit(Job("flaky", 1, max_retries=1))
    s.fail(s.next().id)
    job = s.next()
    assert job is not None and job.id == "flaky"
    s.fail(job.id)
    assert s.next() is None
    assert s.dead_letters() == ["flaky"]
