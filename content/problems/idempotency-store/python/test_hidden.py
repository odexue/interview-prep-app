import threading
import time

import pytest

from solution import IdempotencyStore


def run_threads(n, target):
    threads = [threading.Thread(target=target) for _ in range(n)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()


def test_hidden_concurrent_duplicates_run_once():
    store = IdempotencyStore()
    calls, results = [], []
    lock = threading.Lock()

    def fn():
        calls.append(1)
        time.sleep(0.05)
        return "done"

    def worker():
        r = store.do("same", fn)
        with lock:
            results.append(r)

    run_threads(30, worker)
    assert len(calls) == 1 and results == ["done"] * 30


def test_hidden_waiters_get_error():
    store = IdempotencyStore()
    calls, errors = [], []
    lock = threading.Lock()

    def fn():
        calls.append(1)
        time.sleep(0.05)
        raise ValueError("card declined")

    def worker():
        try:
            store.do("k", fn)
        except ValueError:
            with lock:
                errors.append(1)

    run_threads(10, worker)
    assert len(calls) == 1 and len(errors) == 10


def test_hidden_errors_not_cached():
    store = IdempotencyStore()
    calls = []

    def fn():
        calls.append(1)
        if len(calls) == 1:
            raise TimeoutError()
        return "ok"

    with pytest.raises(TimeoutError):
        store.do("k", fn)
    assert store.do("k", fn) == "ok"
    store.do("k", fn)
    assert len(calls) == 2


def test_hidden_keys_dont_block():
    store = IdempotencyStore()
    release = threading.Event()
    slow = threading.Thread(target=store.do, args=("slow", lambda: release.wait(5) and "x"))
    slow.start()
    time.sleep(0.02)
    done = threading.Event()

    def fast():
        store.do("fast", lambda: "x")
        done.set()

    threading.Thread(target=fast).start()
    assert done.wait(1), "a slow key blocked an unrelated key"
    release.set()
    slow.join()
