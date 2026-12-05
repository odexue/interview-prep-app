from typing import Awaitable, Callable


async def process(inputs: list[int], workers: int, fn: Callable[[int], Awaitable[int]]) -> list[int]:
    """Apply async fn to every input, at most `workers` at once, results in input order.

    The first exception cancels the remaining work and is re-raised.
    """
    # TODO: implement (this sequential version ignores the limit)
    return [await fn(x) for x in inputs]
