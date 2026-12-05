import asyncio
from typing import Awaitable, Callable


async def process(inputs: list[int], workers: int, fn: Callable[[int], Awaitable[int]]) -> list[int]:
    """Apply async fn to every input, at most `workers` at once, results in input order.

    The first exception cancels the remaining work and is re-raised.
    """
    results: list[int] = [0] * len(inputs)
    queue: asyncio.Queue[int] = asyncio.Queue()
    for i in range(len(inputs)):
        queue.put_nowait(i)

    async def worker() -> None:
        while True:
            try:
                i = queue.get_nowait()
            except asyncio.QueueEmpty:
                return
            results[i] = await fn(inputs[i])

    tasks = [asyncio.create_task(worker()) for _ in range(max(1, min(workers, len(inputs))))]
    try:
        await asyncio.gather(*tasks)
    except BaseException:
        for t in tasks:
            t.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        raise
    return results
