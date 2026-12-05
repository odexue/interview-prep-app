# Config diff

Before a config rollout, the deploy tool shows reviewers what changed. Configs are nested maps, like parsed JSON or YAML. Write the diff.

- Walk both maps recursively, describing paths with dots (`db.pool.max`).
- Report `added` (only in new), `removed` (only in old), and `changed` (in both, but different).
- Compare non-map values, including lists, as whole values with deep equality. Don't recurse into lists.
- If a value is a map on one side and something else on the other, report `changed` at that path. Don't recurse.
- An unchanged nested map produces no entries. A nested map that's entirely added produces one `added` entry for its path, not one per leaf.
- Return changes sorted by path.

**Go**

```go
type Change struct {
	Path string
	Kind string // "added" | "removed" | "changed"
	Old  any    // nil for added
	New  any    // nil for removed
}
func Diff(old, new map[string]any) []Change
```

**Python**

```python
@dataclass
class Change:
    path: str
    kind: str
    old: Any = None
    new: Any = None

def diff(old: dict, new: dict) -> list[Change]
```

## Example

```
old = {"replicas": 3, "image": "api:1.2", "db": {"host": "a", "pool": {"max": 10}}}
new = {"replicas": 5, "image": "api:1.2", "db": {"host": "a", "pool": {"max": 20}}, "debug": true}
-> [added debug (true), changed db.pool.max (10 -> 20), changed replicas (3 -> 5)]
```
