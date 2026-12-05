from solution import Aggregator


def test_basic_stats():
    agg = Aggregator(60)
    for i in range(1, 101):
        agg.record("api", i / 10, float(i), i % 10 == 0)
    s = agg.stats("api", 30)
    assert s is not None and s.count == 100
    assert s.error_rate == 0.1
    assert s.p99 == 99


def test_no_events():
    assert Aggregator(60).stats("api", 0) is None
