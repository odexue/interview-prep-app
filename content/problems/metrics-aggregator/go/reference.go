package solution

import (
	"math"
	"sort"
	"sync"
	"time"
)

type Stats struct {
	Count     int
	ErrorRate float64
	P99       float64
}

type event struct {
	at      time.Time
	latency float64
	isError bool
}

// Aggregator keeps per-service request metrics over a sliding window.
type Aggregator struct {
	mu      sync.Mutex
	window  time.Duration
	events  map[string][]event
	horizon time.Time // events at or before this can never be in a window again
}

func NewAggregator(window time.Duration) *Aggregator {
	return &Aggregator{window: window, events: map[string][]event{}}
}

func (a *Aggregator) Record(service string, at time.Time, latencyMs float64, isError bool) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if !a.horizon.IsZero() && !at.After(a.horizon) {
		return
	}
	a.events[service] = append(a.events[service], event{at, latencyMs, isError})
}

func (a *Aggregator) Stats(service string, now time.Time) (Stats, bool) {
	a.mu.Lock()
	defer a.mu.Unlock()
	cutoff := now.Add(-a.window)
	if cutoff.After(a.horizon) {
		a.horizon = cutoff
		for svc, evs := range a.events {
			kept := evs[:0]
			for _, e := range evs {
				if e.at.After(cutoff) {
					kept = append(kept, e)
				}
			}
			a.events[svc] = kept
		}
	}

	var lat []float64
	errs := 0
	for _, e := range a.events[service] {
		if e.at.After(cutoff) && !e.at.After(now) {
			lat = append(lat, e.latency)
			if e.isError {
				errs++
			}
		}
	}
	if len(lat) == 0 {
		return Stats{}, false
	}
	sort.Float64s(lat)
	rank := int(math.Ceil(0.99 * float64(len(lat))))
	return Stats{Count: len(lat), ErrorRate: float64(errs) / float64(len(lat)), P99: lat[rank-1]}, true
}

// Stored returns how many events are kept for service.
func (a *Aggregator) Stored(service string) int {
	a.mu.Lock()
	defer a.mu.Unlock()
	return len(a.events[service])
}
