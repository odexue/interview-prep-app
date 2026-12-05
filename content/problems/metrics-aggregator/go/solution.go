package solution

import "time"

type Stats struct {
	Count     int
	ErrorRate float64
	P99       float64
}

// Aggregator keeps per-service request metrics over a sliding window.
type Aggregator struct {
	// TODO: add fields
}

func NewAggregator(window time.Duration) *Aggregator {
	// TODO: implement
	return &Aggregator{}
}

func (a *Aggregator) Record(service string, at time.Time, latencyMs float64, isError bool) {
	// TODO: implement
}

func (a *Aggregator) Stats(service string, now time.Time) (Stats, bool) {
	// TODO: implement
	return Stats{}, false
}

// Stored returns how many events are kept for service.
func (a *Aggregator) Stored(service string) int {
	// TODO: implement
	return 0
}
