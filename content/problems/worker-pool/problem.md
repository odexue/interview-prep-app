# Bounded worker pool with cancellation

A migration tool runs an operation against thousands of repositories, but must not hammer the code host. Write a bounded worker pool.

- Apply `fn` to every input with **at most `workers` calls running at once**.
- Return results in **input order**: `results[i]` is `fn(inputs[i])`.
- **Fail fast:** when any call fails, stop starting new calls, cancel the ones in flight, and return or raise that error once the in-flight calls have finished.
  - **Go:** cancel through the `ctx` passed to `fn`. Don't leak goroutines.
  - **Python:** cancel the other asyncio tasks.
- **Go:** if the parent context is cancelled, stop and return `ctx.Err()`.

**Go**

```go
func Process(ctx context.Context, inputs []int, workers int,
	fn func(ctx context.Context, x int) (int, error)) ([]int, error)
```

**Python** (asyncio; `fn` is an async function)

```python
async def process(inputs: list[int], workers: int,
                  fn: Callable[[int], Awaitable[int]]) -> list[int]
```

## Follow-ups

- How would you report partial progress, or let the job continue past failures?
- Why does a fixed pool beat starting one goroutine or task per input?
