# Retry with exponential backoff and jitter

Write the retry helper the platform's client libraries share.

- Call `fn(attempt)` with `attempt` starting at 1. If it succeeds, return its result.
- If it fails, wait and try again, up to `MaxAttempts` calls in total. After the last attempt, return the last error.
- Before retry number `k` (k = 1 for the first retry), compute `d = min(MaxDelay, BaseDelay * Multiplier^(k-1))` and wait `rand() * d`. This is "full jitter", and `rand()` returns a value in `[0, 1)`.
- If `fn` returns a **permanent** error (wrapped with `Permanent(err)` in Go, raised as `PermanentError` in Python), stop immediately and return or raise it without retrying.
- **Go only:** stop as soon as the context is cancelled and return `ctx.Err()`. Check it before each attempt; `sleep` also returns an error if the context ends while it's waiting.
- `sleep` and `rand` are injected so tests can run instantly and deterministically.

**Go**

```go
type Policy struct {
	MaxAttempts int
	BaseDelay   time.Duration
	MaxDelay    time.Duration
	Multiplier  float64
}
func Permanent(err error) error
func Retry(ctx context.Context, p Policy, sleep func(context.Context, time.Duration) error,
	rand func() float64, fn func(attempt int) error) error
```

**Python**

```python
@dataclass
class Policy:
    max_attempts: int
    base_delay: float
    max_delay: float
    multiplier: float

class PermanentError(Exception): ...

def retry(fn: Callable[[int], T], policy: Policy, sleep: Callable[[float], None],
          rand: Callable[[], float]) -> T
```

## Follow-ups

- Why is jitter important when thousands of clients fail at the same moment?
- What's a retry budget, and why might you want one on top of this?
- Which errors should never be retried?
