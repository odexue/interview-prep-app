import asyncio
import time

import pytest

from solution import process


class Boom(Exception):
    pass


def test_hidden_fail_fast():
    started = 0
    cancelled = 0

    async def fn(x):
        nonlocal started, cancelled
        started += 1
        if x == 3:
            raise Boom()
        try:
            await asyncio.sleep(0.2)
        except asyncio.CancelledError:
            cancelled += 1
            raise
        return x

    t0 = time.perf_counter()
    with pytest.raises(Boom):
        asyncio.run(process(list(range(1000)), 5, fn))
    assert started <= 20, "new work must stop after the first error"
    assert cancelled > 0, "in-flight work should be cancelled"
    assert time.perf_counter() - t0 < 2


def test_hidden_empty():
    async def fn(x):
        raise AssertionError("fn must not be called")

    assert asyncio.run(process([], 4, fn)) == []


def test_hidden_more_workers_than_inputs():
    async def fn(x):
        return x + 1

    assert asyncio.run(process([7, 8], 50, fn)) == [8, 9]


def test_hidden_no_leftover_tasks():
    async def main():
        async def fn(x):
            if x == 2:
                raise Boom()
            await asyncio.sleep(10)
            return x

        with pytest.raises(Boom):
            await process(list(range(8)), 4, fn)
        await asyncio.sleep(0)
        others = [t for t in asyncio.all_tasks() if t is not asyncio.current_task()]
        assert others == [], f"{len(others)} tasks still running after process returned"

    asyncio.run(main())
