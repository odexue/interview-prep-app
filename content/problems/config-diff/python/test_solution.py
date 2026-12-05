from solution import Change, diff


def test_example():
    old = {"replicas": 3, "image": "api:1.2", "db": {"host": "a", "pool": {"max": 10}}}
    new = {"replicas": 5, "image": "api:1.2", "db": {"host": "a", "pool": {"max": 20}}, "debug": True}
    assert diff(old, new) == [
        Change("db.pool.max", "changed", 10, 20),
        Change("debug", "added", None, True),
        Change("replicas", "changed", 3, 5),
    ]
