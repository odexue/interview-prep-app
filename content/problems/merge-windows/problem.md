# Merge maintenance windows

Teams schedule maintenance windows on a shared cluster. Each window is a pair `[start, end]` in minutes since midnight, with `start <= end`. Before publishing the schedule, the platform merges windows that overlap **or touch**, so `[60, 120]` and `[120, 180]` become `[60, 180]`. Windows with a gap between them, like `[60, 120]` and `[121, 180]`, stay separate.

Return the merged windows sorted by start time. Don't modify the input.

**Go**

```go
func MergeWindows(windows [][2]int) [][2]int
```

**Python**

```python
def merge_windows(windows: list[tuple[int, int]]) -> list[tuple[int, int]]
```

## Examples

| Input | Output |
|---|---|
| `[[1,3],[2,6],[8,10]]` | `[[1,6],[8,10]]` |
| `[[5,7],[1,5]]` | `[[1,7]]` |
| `[]` | `[]` |

## Constraints

- Up to 100,000 windows.
- Input is not sorted.
