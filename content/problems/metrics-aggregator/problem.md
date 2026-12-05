# Sliding-window service metrics

An SLO dashboard shows each service's request count, error rate and p99 latency over the last `window`. Build the aggregator.

- `Record(service, at, latencyMs, isError)` adds one request. Events may arrive slightly out of order.
- `Stats(service, now)` covers events with `at` in the half-open interval `(now - window, now]`.
  - It returns the count, the error rate (errors / count), and p99 latency using **nearest rank**: sort the latencies and take the value at rank `ceil(0.99 * n)`, counting from 1.
  - Return false/`None` if the service has no events in the window.
- Events that are older than `now - window` for the **latest** `now` seen by `Stats` can never be needed again. Drop them so memory stays bounded.

**Go**

```go
type Stats struct {
	Count     int
	ErrorRate float64
	P99       float64
}
func NewAggregator(window time.Duration) *Aggregator
func (a *Aggregator) Record(service string, at time.Time, latencyMs float64, isError bool)
func (a *Aggregator) Stats(service string, now time.Time) (Stats, bool)
```

**Python** (times in seconds)

```python
@dataclass
class Stats:
    count: int
    error_rate: float
    p99: float

class Aggregator:
    def __init__(self, window_sec: float): ...
    def record(self, service: str, at: float, latency_ms: float, is_error: bool) -> None: ...
    def stats(self, service: str, now: float) -> Stats | None: ...
```

Both must be safe for concurrent use. Also implement `stored(service)` / `Stored(service)`, which returns how many events are kept for a service. Tests use it to check memory.

## Follow-ups

- Exact percentiles need every value. What would you use at a million events per second (histograms, t-digest, HDR)?
- How would you merge percentiles from 200 hosts?
