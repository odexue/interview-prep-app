import threading

import pytest

from solution import Aggregator


def test_hidden_window_boundary():
    agg = Aggregator(10)
    agg.record("api", 0, 5, False)
    agg.record("api", 1, 7, False)
    s = agg.stats("api", 10)
    assert s.count == 1 and s.p99 == 7


def test_hidden_future_events_excluded():
    agg = Aggregator(10)
    agg.record("api", 5, 1, False)
    agg.record("api", 20, 1, False)
    assert agg.stats("api", 6).count == 1


def test_hidden_out_of_order():
    agg = Aggregator(10)
    agg.record("api", 9, 30, True)
    agg.record("api", 3, 10, False)
    agg.record("api", 6, 20, False)
    s = agg.stats("api", 9)
    assert s.count == 3 and s.p99 == 30
    assert s.error_rate == pytest.approx(1 / 3)


def test_hidden_per_service():
    agg = Aggregator(60)
    agg.record("a", 1, 100, True)
    agg.record("b", 1, 1, False)
    sa, sb = agg.stats("a", 2), agg.stats("b", 2)
    assert (sa.error_rate, sa.p99, sb.error_rate, sb.p99) == (1, 100, 0, 1)


def test_hidden_small_count_p99():
    agg = Aggregator(60)
    for i, latency in enumerate([50, 10, 40, 20, 30]):
        agg.record("api", i, latency, False)
    assert agg.stats("api", 10).p99 == 50


def test_hidden_memory_bounded():
    agg = Aggregator(10)
    for i in range(5000):
        agg.record("api", i, 1, False)
        if i % 100 == 0:
            agg.stats("api", i)
    agg.stats("api", 5000)
    assert agg.stored("api") <= 20


def test_hidden_concurrent():
    agg = Aggregator(3600)

    def worker(g):
        for i in range(500):
            agg.record(f"svc{g % 2}", i, i, i % 5 == 0)
            if i % 50 == 0:
                agg.stats("svc0", i)

    threads = [threading.Thread(target=worker, args=(g,)) for g in range(8)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert agg.stats("svc0", 1000).count == 2000
