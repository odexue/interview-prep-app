# Leader lease with fencing tokens

Several replicas of a controller compete to be leader. Only the leader may write to shared storage. Leadership is granted through a **lease**.

**LeaseManager**
- `Acquire(node)`: if there's no holder, or the current lease has expired, grant a new lease to `node` with a **new fencing token**. Tokens start at 1 and increase by 1 for every new grant. If `node` already holds an unexpired lease, extend it and return the *same* token. Otherwise, fail.
- `Renew(node, token)`: extend the lease to `now + ttl` only if `node` holds an unexpired lease with that token.
- `Release(node, token)`: give up the lease under the same condition. Afterwards anyone may acquire.
- `Holder()`: the current unexpired holder, if any.
- A lease expires **at** `grantedOrRenewedAt + ttl`.

**Store** (shared storage that enforces fencing)
- `Write(token, key, value)`: reject with `ErrStaleToken` (Go) or `StaleTokenError` (Python) if `token` is lower than the highest token the store has accepted. Otherwise write and remember the token.
- `Get(key)`.

Fencing protects against a paused old leader. Suppose a GC pause makes leader A's lease expire, B acquires with token 2 and writes, and then A wakes up and writes with token 1. The store must reject A's write.

**Go**

```go
func NewLeaseManager(ttl time.Duration, now func() time.Time) *LeaseManager
func (m *LeaseManager) Acquire(node string) (int64, bool)
func (m *LeaseManager) Renew(node string, token int64) bool
func (m *LeaseManager) Release(node string, token int64) bool
func (m *LeaseManager) Holder() (string, bool)

var ErrStaleToken = errors.New("stale fencing token")
func NewStore() *Store
func (s *Store) Write(token int64, key, value string) error
func (s *Store) Get(key string) (string, bool)
```

**Python** (`ttl` and `now()` in seconds; `acquire` returns the token or `None`; `holder` returns the node or `None`)

```python
class LeaseManager:
    def __init__(self, ttl: float, now: Callable[[], float]): ...
    def acquire(self, node: str) -> int | None: ...
    def renew(self, node: str, token: int) -> bool: ...
    def release(self, node: str, token: int) -> bool: ...
    def holder(self) -> str | None: ...

class StaleTokenError(Exception): ...
class Store:
    def write(self, token: int, key: str, value: str) -> None: ...
    def get(self, key: str) -> str | None: ...
```

Both classes must be safe for concurrent use.
