# Per-client sliding window limiter

An internal API allows each client at most `limit` requests in any rolling `window`. Implement a **sliding window log** limiter:

- `Allow(key)` returns true if the client `key` has had fewer than `limit` *allowed* requests in the half-open interval `(now - window, now]`, and records this request.
- Rejected requests are not recorded and don't count against the client.
- A request at exactly `now - window` has expired.
- Clients are independent.
- Don't let memory grow without bound for a busy client: drop timestamps once they've expired.
- Must be safe for concurrent use.

**Go**

```go
func NewSlidingWindowLimiter(limit int, window time.Duration, now func() time.Time) *SlidingWindowLimiter
func (l *SlidingWindowLimiter) Allow(key string) bool
```

**Python** (`window_sec` and `now()` in seconds)

```python
class SlidingWindowLimiter:
    def __init__(self, limit: int, window_sec: float, now: Callable[[], float]): ...
    def allow(self, key: str) -> bool: ...
```

## Example

`limit=2, window=10s`. Client `a` at t=0 → allowed, t=1 → allowed, t=5 → rejected, t=10 → allowed (the t=0 request expired), t=10.5 → rejected (t=1 and t=10 are still in the window).

## Follow-ups

- Compare this with a fixed-window counter and a token bucket. What does each cost in memory, and where is each inaccurate?
- How would you share limits across many API servers?
