# Deploy order

A release orchestrator deploys services in dependency order: if `checkout` depends on `payments`, then `payments` deploys first.

You get a map from each service to the services it depends on. Return an order that deploys every service after all of its dependencies.

- Include services that appear only as dependencies.
- The output must be **deterministic**: whenever several services are ready, deploy the alphabetically smallest first.
- If the dependencies contain a cycle, return an error that wraps `ErrCycle` (Go) or raise `CycleError` (Python).

**Go**

```go
var ErrCycle = errors.New("dependency cycle")
func DeployOrder(deps map[string][]string) ([]string, error)
```

**Python**

```python
class CycleError(Exception): ...
def deploy_order(deps: dict[str, list[str]]) -> list[str]
```

## Example

```
deps = {
  "checkout": ["payments", "inventory"],
  "payments": ["auth"],
  "inventory": [],
}
-> ["auth", "inventory", "payments", "checkout"]
```

## Follow-ups

- How would you deploy independent services in parallel waves?
- If one service fails to deploy, what should happen to the services that depend on it?
