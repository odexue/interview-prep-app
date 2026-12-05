# LRU cache

Build the in-memory LRU (least recently used) cache an artifact proxy uses for hot metadata.

- `Get(key)` returns the value and marks the key as most recently used.
- `Put(key, value)` inserts or updates. Updating an existing key also marks it most recently used.
- When inserting a new key would exceed `capacity`, evict the least recently used key first.
- `Len()` returns the number of entries.
- `Get` and `Put` must be **O(1)**, and the cache must be safe for concurrent use.

**Go**

```go
func NewLRU(capacity int) *LRU
func (c *LRU) Get(key string) (int, bool)
func (c *LRU) Put(key string, value int)
func (c *LRU) Len() int
```

**Python**

```python
class LRUCache:
    def __init__(self, capacity: int): ...
    def get(self, key: str) -> int | None: ...
    def put(self, key: str, value: int) -> None: ...
    def __len__(self) -> int: ...
```

## Example

Capacity 2: `put(a,1)`, `put(b,2)`, `get(a)` → 1, `put(c,3)` evicts `b`, `get(b)` → missing.

## Follow-ups

- What would you change to cap memory by bytes instead of entry count?
- One global lock is a bottleneck at high QPS. How would you reduce contention?
