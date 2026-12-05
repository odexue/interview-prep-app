# Top error-producing services

The platform's log pipeline gives you raw log lines in this format:

```
<timestamp> <LEVEL> <service> <message...>
```

for example `2026-03-01T12:00:00Z ERROR checkout payment provider timeout`.

Return the names of the `k` services with the most `ERROR` lines, highest count first. Break ties by service name in ascending order. Skip malformed lines (fewer than three fields). `LEVEL` must be exactly `ERROR`; other levels such as `WARN` don't count. If fewer than `k` services have errors, return all of them.

**Go**

```go
func TopErrorServices(lines []string, k int) []string
```

**Python**

```python
def top_error_services(lines: list[str], k: int) -> list[str]
```

## Example

```
lines = [
  "t1 ERROR checkout timeout",
  "t2 ERROR search index missing",
  "t3 WARN checkout slow",
  "t4 ERROR checkout timeout",
]
k = 1  ->  ["checkout"]
```

## Constraints

- Up to 1,000,000 lines; aim for O(n + s log s) where s is the number of services.
- `k >= 0`.
