import asyncio

from solution import process


def test_results_in_order():
    async def square(x):
        await asyncio.sleep((6 - x) / 1000)
        return x * x

    assert asyncio.run(process([1, 2, 3, 4, 5], 2, square)) == [1, 4, 9, 16, 25]


def test_respects_limit():
    active = 0
    peak = 0

    async def fn(x):
        nonlocal active, peak
        active += 1
        peak = max(peak, active)
        await asyncio.sleep(0.005)
        active -= 1
        return x

    asyncio.run(process(list(range(40)), 4, fn))
    assert 2 <= peak <= 4
