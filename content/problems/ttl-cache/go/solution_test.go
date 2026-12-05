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

func TestSetGetExpire(t *testing.T) {
	c := newClock()
	cache := NewTTLCache(c.Now)
	cache.Set("svc", "10.0.0.1", 5*time.Second)
	if v, ok := cache.Get("svc"); !ok || v != "10.0.0.1" {
		t.Fatalf("Get = %q, %v", v, ok)
	}
	c.Advance(6 * time.Second)
	if _, ok := cache.Get("svc"); ok {
		t.Fatal("entry should have expired")
	}
}
