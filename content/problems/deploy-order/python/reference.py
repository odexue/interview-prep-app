import heapq
from collections import defaultdict


class CycleError(Exception):
    pass


def deploy_order(deps: dict[str, list[str]]) -> list[str]:
    """Order services so each comes after its dependencies (alphabetical ties)."""
    indegree: dict[str, int] = {}
    dependents: dict[str, list[str]] = defaultdict(list)
    for svc, ds in deps.items():
        indegree.setdefault(svc, 0)
        for d in set(ds):
            indegree.setdefault(d, 0)
            indegree[svc] += 1
            dependents[d].append(svc)

    ready = [svc for svc, n in indegree.items() if n == 0]
    heapq.heapify(ready)
    order = []
    while ready:
        svc = heapq.heappop(ready)
        order.append(svc)
        for nxt in dependents[svc]:
            indegree[nxt] -= 1
            if indegree[nxt] == 0:
                heapq.heappush(ready, nxt)
    if len(order) != len(indegree):
        raise CycleError(f"cycle among {len(indegree) - len(order)} services")
    return order
