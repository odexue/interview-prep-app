# Consistent hashing ring

A distributed cache shards keys across nodes. Adding or removing a node should move as few keys as possible, so you'll use a consistent hashing ring with virtual nodes.

- Each node is placed on the ring `replicas` times, at positions `hash(node + "#" + i)` for `i = 0..replicas-1`.
- A key is owned by the first virtual node at or after `hash(key)` going clockwise; past the end, wrap around to the start.
- `hash` is CRC-32 (IEEE): `crc32.ChecksumIEEE` in Go, `zlib.crc32` in Python.
- If two virtual nodes have the same hash, order them by node name.
- Adding a node that's already present, or removing one that isn't, does nothing.
- `Get` on an empty ring returns `("", false)` in Go or `None` in Python.

**Go**

```go
func NewRing(replicas int) *Ring
func (r *Ring) Add(node string)
func (r *Ring) Remove(node string)
func (r *Ring) Get(key string) (string, bool)
```

**Python**

```python
class Ring:
    def __init__(self, replicas: int): ...
    def add(self, node: str) -> None: ...
    def remove(self, node: str) -> None: ...
    def get(self, key: str) -> str | None: ...
```

`Get` should be O(log n) in the number of virtual nodes.

## Follow-ups

- Why do virtual nodes improve balance?
- How would you give a bigger machine more keys?
- What happens to a cache's hit rate during a node failure, and how could you soften it?
