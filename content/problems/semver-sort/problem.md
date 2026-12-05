# Semantic version sort

The release tool lists artifact versions in order. Sort version strings by [SemVer 2.0](https://semver.org) precedence, lowest first.

- Format: `MAJOR.MINOR.PATCH[-PRERELEASE][+BUILD]`, with an optional leading `v`.
  - MAJOR, MINOR and PATCH are non-negative integers without leading zeros (`0` is fine, `01` is not).
- Pre-release: dot-separated identifiers of `[0-9A-Za-z-]`, none empty. Numeric identifiers can't have leading zeros.
- Build metadata: dot-separated non-empty `[0-9A-Za-z-]` identifiers. It's **ignored** for ordering.
- Precedence:
  1. Compare MAJOR, then MINOR, then PATCH numerically.
  2. A version with a pre-release is **lower** than the same version without one (`1.0.0-alpha < 1.0.0`).
  3. Compare pre-release identifiers left to right. Numeric identifiers compare numerically, alphanumeric ones in ASCII order, and numeric is lower than alphanumeric. If every compared identifier is equal, the version with fewer identifiers is lower.
- Versions with equal precedence (they differ only in build metadata or the `v` prefix) keep their input order (stable sort).
- Return the original strings. If any string is invalid, return an error (Go) or raise `ValueError` (Python).

**Go**

```go
func SortVersions(versions []string) ([]string, error)
```

**Python**

```python
def sort_versions(versions: list[str]) -> list[str]
```

## Example

`["1.0.0", "1.0.0-rc.1", "1.0.0-alpha", "0.9.12", "1.0.0-alpha.1", "1.0.0-beta.11", "1.0.0-beta.2"]`
→ `["0.9.12", "1.0.0-alpha", "1.0.0-alpha.1", "1.0.0-beta.2", "1.0.0-beta.11", "1.0.0-rc.1", "1.0.0"]`
