# Latency percentile

SLO dashboards report latency percentiles such as p50, p95 and p99. Implement the **nearest-rank** percentile: sort the values, then return the value at rank `ceil(p / 100 * n)`, counting ranks from 1.

- `p` must satisfy `0 < p <= 100`.
- Return an error (Go) or raise `ValueError` (Python) for an empty input or an invalid `p`.
- Don't modify the input.

**Go**

```go
func Percentile(values []float64, p float64) (float64, error)
```

**Python**

```python
def percentile(values: list[float], p: float) -> float
```

## Examples

| values | p | result |
|---|---|---|
| `[15, 20, 35, 40, 50]` | 30 | 20 |
| `[15, 20, 35, 40, 50]` | 100 | 50 |
| `[3, 1, 2]` | 50 | 2 |

## Follow-up to think about

How would you compute p99 over a stream of millions of requests per second without storing every value?
