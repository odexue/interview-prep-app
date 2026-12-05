package solution

import (
	"container/heap"
	"errors"
	"fmt"
)

var ErrCycle = errors.New("dependency cycle")

type minHeap []string

func (h minHeap) Len() int           { return len(h) }
func (h minHeap) Less(i, j int) bool { return h[i] < h[j] }
func (h minHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *minHeap) Push(x any)        { *h = append(*h, x.(string)) }
func (h *minHeap) Pop() any {
	old := *h
	x := old[len(old)-1]
	*h = old[:len(old)-1]
	return x
}

// DeployOrder returns services ordered so each comes after its dependencies,
// picking the alphabetically smallest ready service first.
func DeployOrder(deps map[string][]string) ([]string, error) {
	indegree := map[string]int{}
	dependents := map[string][]string{}
	for svc, ds := range deps {
		if _, ok := indegree[svc]; !ok {
			indegree[svc] = 0
		}
		seen := map[string]bool{}
		for _, d := range ds {
			if seen[d] {
				continue
			}
			seen[d] = true
			if _, ok := indegree[d]; !ok {
				indegree[d] = 0
			}
			indegree[svc]++
			dependents[d] = append(dependents[d], svc)
		}
	}

	ready := &minHeap{}
	for svc, n := range indegree {
		if n == 0 {
			*ready = append(*ready, svc)
		}
	}
	heap.Init(ready)

	order := make([]string, 0, len(indegree))
	for ready.Len() > 0 {
		svc := heap.Pop(ready).(string)
		order = append(order, svc)
		for _, next := range dependents[svc] {
			indegree[next]--
			if indegree[next] == 0 {
				heap.Push(ready, next)
			}
		}
	}
	if len(order) != len(indegree) {
		return nil, fmt.Errorf("%w among %d services", ErrCycle, len(indegree)-len(order))
	}
	return order, nil
}
