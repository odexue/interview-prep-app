import threading

from solution import TTLCache
from test_solution import FakeClock


def test_hidden_expires_at_deadline():
    clock = FakeClock()
    clock.t = 1000.0
    cache = TTLCache(clock.now)
    cache.set("k", "v", 5)
    clock.t = 1004.999
    assert cache.get("k") == "v"
    clock.t = 1005.0
    assert cache.get("k") is None, "entries expire exactly at their deadline"


def test_hidden_overwrite_resets_ttl():
    clock = FakeClock()
    cache = TTLCache(clock.now)
    cache.set("k", "old", 5)
    clock.advance(4)
    cache.set("k", "new", 5)
    clock.advance(4)
    assert cache.get("k") == "new"


def test_hidden_len_and_purge():
    clock = FakeClock()
    cache = TTLCache(clock.now)
    for i in range(10):
        cache.set(str(i), "v", i + 1)
    clock.advance(4)
    assert len(cache) == 6
    assert cache.purge() == 4
    assert cache.purge() == 0


def test_hidden_concurrent():
    clock = FakeClock()
    cache = TTLCache(clock.now)

    def worker(g: int):
        for i in range(1000):
            k = str(i % 50)
            cache.set(k, str(g), 1)
            cache.get(k)
            if i % 100 == 0:
                cache.purge()
                len(cache)

    threads = [threading.Thread(target=worker, args=(g,)) for g in range(8)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert len(cache) <= 50
