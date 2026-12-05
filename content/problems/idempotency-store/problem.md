# Idempotency store

Payment-style APIs accept an `Idempotency-Key` header so clients can retry safely. Build the store behind it.

- `Do(key, fn)` runs `fn` the first time it sees `key` and returns its result.
- If `fn` succeeded, later calls with the same key return the **cached** result without running `fn` again.
- If several callers use the same key **at the same time**, `fn` must run **once**. The others wait and get the same result or error.
- Errors are **not** cached. Once a failed call finishes, the next `Do` with that key runs `fn` again.
- Different keys don't block each other: a slow `fn` for one key must not delay another key.
- Must be safe for concurrent use.

**Go**

```go
func NewStore() *Store
func (s *Store) Do(key string, fn func() (string, error)) (string, error)
```

**Python** (thread-based; exceptions from `fn` propagate to every waiting caller)

```python
class IdempotencyStore:
    def do(self, key: str, fn: Callable[[], str]) -> str: ...
```

## Follow-ups

- The API runs on 20 instances. Where does this state live, and what happens if an instance dies mid-request?
- How long should results be kept, and what should a request with the same key but a different body do?
