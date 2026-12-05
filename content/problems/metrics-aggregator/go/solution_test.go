package solution

import (
	"testing"
	"time"
)

var t0 = time.Unix(1_700_000_000, 0)

func at(sec float64) time.Time { return t0.Add(time.Duration(sec * float64(time.Second))) }

func TestBasicStats(t *testing.T) {
	a := NewAggregator(time.Minute)
	for i := 1; i <= 100; i++ {
		a.Record("api", at(float64(i)/10), float64(i), i%10 == 0)
	}
	s, ok := a.Stats("api", at(30))
	if !ok || s.Count != 100 {
		t.Fatalf("Stats = %+v, %v; want 100 events", s, ok)
	}
	if s.ErrorRate != 0.1 {
		t.Fatalf("ErrorRate = %v, want 0.1", s.ErrorRate)
	}
	if s.P99 != 99 {
		t.Fatalf("P99 = %v, want 99", s.P99)
	}
}

func TestNoEvents(t *testing.T) {
	a := NewAggregator(time.Minute)
	if _, ok := a.Stats("api", at(0)); ok {
		t.Fatal("no events should return false")
	}
}
