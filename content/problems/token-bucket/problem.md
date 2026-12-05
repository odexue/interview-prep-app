# Token bucket rate limiter

Implement a token bucket, the rate limiter behind most API gateways.

- The bucket holds at most `capacity` tokens and **starts full**.
- Tokens refill continuously at `refillPerSec` tokens per second (fractional tokens accumulate).
- `AllowN(n)` takes `n` tokens if at least `n` are available and returns true. Otherwise it takes **nothing** and returns false (all or nothing). `Allow()` is `AllowN(1)`.
- Time comes from the injected `now` function, so tests can control the clock. If the clock goes backwards, don't add tokens.
- The bucket must be safe for concurrent use.

**Go**

```go
func NewTokenBucket(capacity int, refillPerSec float64, now func() time.Time) *TokenBucket
func (b *TokenBucket) Allow() bool
func (b *TokenBucket) AllowN(n int) bool
```

**Python** (`now` returns seconds as a float)

```python
class TokenBucket:
    def __init__(self, capacity: int, refill_per_sec: float, now: Callable[[], float]): ...
    def allow(self, n: int = 1) -> bool: ...
```

## Example

Capacity 2, refill 1 token per second, clock at 0s: `Allow()` → true, `Allow()` → true, `Allow()` → false. Advance the clock 1.5s: `Allow()` → true (1.5 tokens available, now 0.5).

## Follow-ups

- How would you enforce this across 50 gateway instances?
- What happens to clients if you set capacity much larger than the refill rate?
