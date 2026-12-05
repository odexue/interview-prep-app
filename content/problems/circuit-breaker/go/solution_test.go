package solution

import (
	"errors"
	"sync"
	"testing"
	"time"
)

var errDown = errors.New("dependency down")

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

func fail() error { return errDown }
func ok() error   { return nil }

func TestOpensAfterThreshold(t *testing.T) {
	c := newClock()
	b := NewBreaker(3, 10*time.Second, c.Now)
	for i := 0; i < 3; i++ {
		if err := b.Call(fail); !errors.Is(err, errDown) {
			t.Fatalf("call %d: err = %v, want errDown", i, err)
		}
	}
	if b.State() != "open" {
		t.Fatalf("state = %s, want open", b.State())
	}
	called := false
	err := b.Call(func() error { called = true; return nil })
	if !errors.Is(err, ErrOpen) || called {
		t.Fatalf("open breaker must fail fast without calling fn (err=%v, called=%v)", err, called)
	}
}

func TestHalfOpenThenClose(t *testing.T) {
	c := newClock()
	b := NewBreaker(1, 10*time.Second, c.Now)
	b.Call(fail)
	c.Advance(10 * time.Second)
	if b.State() != "half-open" {
		t.Fatalf("state = %s, want half-open", b.State())
	}
	if err := b.Call(ok); err != nil {
		t.Fatalf("trial call err = %v", err)
	}
	if b.State() != "closed" {
		t.Fatalf("state = %s, want closed", b.State())
	}
}
