# Circuit breaker

Protect callers from a failing dependency with a circuit breaker.

- **Closed** (start state): calls go through. Count *consecutive* failures, and a success resets the count. When failures reach `failureThreshold`, the breaker **opens**.
- **Open**: fail fast. Calls return `ErrOpen` (Go) or raise `CircuitOpenError` (Python) **without calling `fn`**. Once `openTimeout` has passed since opening, the breaker is **half-open**.
- **Half-open**: allow **exactly one** trial call at a time. Any other call made while the trial is running fails fast with the open error. If the trial succeeds, the breaker closes and the failure count resets. If it fails, the breaker opens again and the timeout restarts.
- `State()` returns `"closed"`, `"open"` or `"half-open"`. An open breaker whose timeout has passed reports `"half-open"`.
- `Call` returns `fn`'s error (Go) or `fn`'s return value (Python, re-raising its exception). Must be safe for concurrent use.

**Go**

```go
var ErrOpen = errors.New("circuit open")
func NewBreaker(failureThreshold int, openTimeout time.Duration, now func() time.Time) *Breaker
func (b *Breaker) Call(fn func() error) error
func (b *Breaker) State() string
```

**Python**

```python
class CircuitOpenError(Exception): ...
class CircuitBreaker:
    def __init__(self, failure_threshold: int, open_timeout: float, now: Callable[[], float]): ...
    def call(self, fn: Callable[[], T]) -> T: ...
    @property
    def state(self) -> str: ...
```

## Follow-ups

- Should failures be counted consecutively or as a rate over a window? When does each make sense?
- Which errors (timeouts, 4xx, 5xx) should trip the breaker?
