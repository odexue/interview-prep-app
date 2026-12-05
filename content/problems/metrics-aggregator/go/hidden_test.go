package solution

import (
	"fmt"
	"sync"
	"testing"
	"time"
)

func TestHiddenWindowBoundary(t *testing.T) {
	a := NewAggregator(10 * time.Second)
	a.Record("api", at(0), 5, false)
	a.Record("api", at(1), 7, false)
	s, _ := a.Stats("api", at(10))
	if s.Count != 1 || s.P99 != 7 {
		t.Fatalf("at t=10 the t=0 event is outside (now-window, now]; got %+v", s)
	}
}

func TestHiddenFutureEventsExcluded(t *testing.T) {
	a := NewAggregator(10 * time.Second)
	a.Record("api", at(5), 1, false)
	a.Record("api", at(20), 1, false)
	if s, _ := a.Stats("api", at(6)); s.Count != 1 {
		t.Fatalf("events after now must be excluded; got %+v", s)
	}
}

func TestHiddenOutOfOrder(t *testing.T) {
	a := NewAggregator(10 * time.Second)
	a.Record("api", at(9), 30, true)
	a.Record("api", at(3), 10, false)
	a.Record("api", at(6), 20, false)
	s, ok := a.Stats("api", at(9))
	if !ok || s.Count != 3 || s.P99 != 30 {
		t.Fatalf("got %+v", s)
	}
	if s.ErrorRate < 0.333 || s.ErrorRate > 0.334 {
		t.Fatalf("ErrorRate = %v", s.ErrorRate)
	}
}

func TestHiddenPerService(t *testing.T) {
	a := NewAggregator(time.Minute)
	a.Record("a", at(1), 100, true)
	a.Record("b", at(1), 1, false)
	sa, _ := a.Stats("a", at(2))
	sb, _ := a.Stats("b", at(2))
	if sa.ErrorRate != 1 || sb.ErrorRate != 0 || sa.P99 != 100 || sb.P99 != 1 {
		t.Fatalf("services leaked into each other: a=%+v b=%+v", sa, sb)
	}
}

func TestHiddenSmallCountP99(t *testing.T) {
	a := NewAggregator(time.Minute)
	for i, l := range []float64{50, 10, 40, 20, 30} {
		a.Record("api", at(float64(i)), l, false)
	}
	if s, _ := a.Stats("api", at(10)); s.P99 != 50 {
		t.Fatalf("with 5 events p99 is the max; got %v", s.P99)
	}
}

func TestHiddenMemoryBounded(t *testing.T) {
	a := NewAggregator(10 * time.Second)
	for i := 0; i < 5000; i++ {
		a.Record("api", at(float64(i)), 1, false)
		if i%100 == 0 {
			a.Stats("api", at(float64(i)))
		}
	}
	a.Stats("api", at(5000))
	if n := a.Stored("api"); n > 20 {
		t.Fatalf("keeping %d events; old ones should be dropped", n)
	}
}

func TestHiddenConcurrent(t *testing.T) {
	a := NewAggregator(time.Hour)
	var wg sync.WaitGroup
	for g := 0; g < 8; g++ {
		wg.Add(1)
		go func(g int) {
			defer wg.Done()
			for i := 0; i < 500; i++ {
				a.Record(fmt.Sprint("svc", g%2), at(float64(i)), float64(i), i%5 == 0)
				if i%50 == 0 {
					a.Stats("svc0", at(float64(i)))
				}
			}
		}(g)
	}
	wg.Wait()
	s, _ := a.Stats("svc0", at(1000))
	if s.Count != 2000 {
		t.Fatalf("Count = %d, want 2000", s.Count)
	}
}
