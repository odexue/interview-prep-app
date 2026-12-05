package solution

import (
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func TestHiddenBoundaryExpires(t *testing.T) {
	c := newClock()
	l := NewSlidingWindowLimiter(1, 10*time.Second, c.Now)
	l.Allow("a")
	c.Set(9.999)
	if l.Allow("a") {
		t.Fatal("request at t=0 is still inside the window at t=9.999")
	}
	c.Set(10)
	if !l.Allow("a") {
		t.Fatal("request at exactly now-window should have expired")
	}
}

func TestHiddenRejectedNotRecorded(t *testing.T) {
	c := newClock()
	l := NewSlidingWindowLimiter(1, 10*time.Second, c.Now)
	l.Allow("a") // t=0 allowed
	for _, at := range []float64{2, 4, 6, 8} {
		c.Set(at)
		l.Allow("a") // all rejected
	}
	c.Set(10)
	if !l.Allow("a") {
		t.Fatal("rejected requests must not extend the client's window")
	}
}

func TestHiddenIndependentKeys(t *testing.T) {
	c := newClock()
	l := NewSlidingWindowLimiter(1, time.Minute, c.Now)
	if !l.Allow("a") || !l.Allow("b") {
		t.Fatal("different clients have separate limits")
	}
	if l.Allow("a") {
		t.Fatal("client a is over its limit")
	}
}

func TestHiddenMemoryBounded(t *testing.T) {
	c := newClock()
	l := NewSlidingWindowLimiter(5, time.Second, c.Now)
	for i := 0; i < 10000; i++ {
		c.Set(float64(i) * 0.1)
		l.Allow("busy")
	}
	if n := l.tracked("busy"); n > 5 {
		t.Fatalf("storing %d timestamps; expired ones should be dropped (expect at most 5)", n)
	}
}

func TestHiddenConcurrent(t *testing.T) {
	c := newClock()
	l := NewSlidingWindowLimiter(30, time.Minute, c.Now)
	var ok atomic.Int64
	var wg sync.WaitGroup
	for i := 0; i < 300; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if l.Allow("shared") {
				ok.Add(1)
			}
		}()
	}
	wg.Wait()
	if ok.Load() != 30 {
		t.Fatalf("allowed %d, want exactly 30", ok.Load())
	}
}
