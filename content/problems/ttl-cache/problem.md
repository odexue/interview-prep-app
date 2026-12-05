# TTL cache

Service discovery clients cache endpoint lists with a time-to-live. Implement a cache where every entry expires `ttl` after it was set.

- `Set(key, value, ttl)` stores or replaces an entry that expires at `now + ttl`.
- `Get(key)` returns the value only if it hasn't expired. An entry expires **at** its deadline, so a `Get` exactly at `now + ttl` misses.
- `Len()` counts only unexpired entries.
- `Purge()` deletes all expired entries and returns how many it removed.
- Expired entries must not be returned, even if `Purge` was never called.
- Must be safe for concurrent use.

**Go**

```go
func NewTTLCache(now func() time.Time) *TTLCache
func (c *TTLCache) Set(key, value string, ttl time.Duration)
func (c *TTLCache) Get(key string) (string, bool)
func (c *TTLCache) Len() int
func (c *TTLCache) Purge() int
```

**Python** (seconds)

```python
class TTLCache:
    def __init__(self, now: Callable[[], float]): ...
    def set(self, key: str, value: str, ttl: float) -> None: ...
    def get(self, key: str) -> str | None: ...
    def __len__(self) -> int: ...
    def purge(self) -> int: ...
```

## Follow-ups

- `Purge` is O(n). How would you expire entries incrementally?
- What goes wrong if thousands of entries expire at the same moment and all callers refetch at once?
