import threading
import time

from solution import LRUCache


def test_hidden_capacity_one():
    cache = LRUCache(1)
    cache.put("a", 1)
    cache.put("b", 2)
    assert cache.get("a") is None
    assert cache.get("b") == 2


def test_hidden_update_refreshes_recency():
    cache = LRUCache(2)
    cache.put("a", 1)
    cache.put("b", 2)
    cache.put("a", 10)
    cache.put("c", 3)
    assert cache.get("b") is None
    assert cache.get("a") == 10
    assert len(cache) == 2


def test_hidden_eviction_order_after_reads():
    cache = LRUCache(3)
    for k, v in (("a", 1), ("b", 2), ("c", 3)):
        cache.put(k, v)
    cache.get("a")
    cache.get("b")
    cache.put("d", 4)
    assert cache.get("c") is None
    assert all(cache.get(k) is not None for k in ("a", "b", "d"))


def test_hidden_large_scale():
    cache = LRUCache(10_000)
    start = time.perf_counter()
    for i in range(200_000):
        cache.put(f"k{i}", i)
        cache.get(f"k{i // 2}")
    assert time.perf_counter() - start < 6, "get/put should be O(1)"
    assert len(cache) == 10_000


def test_hidden_concurrent():
    cache = LRUCache(100)

    def worker(g: int):
        for i in range(2000):
            k = f"k{(i * g) % 250}"
            cache.put(k, i)
            cache.get(k)

    threads = [threading.Thread(target=worker, args=(g,)) for g in range(8)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert len(cache) <= 100
