package solution

import (
	"sync"
	"testing"
	"time"
)

type fakeClock struct {
	mu sync.Mutex
	t  time.Time
}

func (c *fakeClock) Now() time.Time {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.t
}

func (c *fakeClock) Advance(d time.Duration) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.t = c.t.Add(d)
}

func newClock() *fakeClock { return &fakeClock{t: time.Unix(1_700_000_000, 0)} }

func TestSingleLeader(t *testing.T) {
	c := newClock()
	m := NewLeaseManager(10*time.Second, c.Now)
	tok, ok := m.Acquire("a")
	if !ok || tok != 1 {
		t.Fatalf("Acquire(a) = %d, %v; want 1, true", tok, ok)
	}
	if _, ok := m.Acquire("b"); ok {
		t.Fatal("b must not acquire while a holds the lease")
	}
	if h, ok := m.Holder(); !ok || h != "a" {
		t.Fatalf("Holder = %q, %v", h, ok)
	}
}

func TestExpiryAllowsTakeover(t *testing.T) {
	c := newClock()
	m := NewLeaseManager(10*time.Second, c.Now)
	m.Acquire("a")
	c.Advance(11 * time.Second)
	tok, ok := m.Acquire("b")
	if !ok || tok != 2 {
		t.Fatalf("Acquire(b) after expiry = %d, %v; want 2, true", tok, ok)
	}
}
