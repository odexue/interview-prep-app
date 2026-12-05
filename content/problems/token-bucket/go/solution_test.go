package solution

import (
	"testing"
	"time"
)

type fakeClock struct{ t time.Time }

func (c *fakeClock) Now() time.Time          { return c.t }
func (c *fakeClock) Advance(d time.Duration) { c.t = c.t.Add(d) }

func newClock() *fakeClock { return &fakeClock{t: time.Unix(1_700_000_000, 0)} }

func TestStartsFull(t *testing.T) {
	c := newClock()
	b := NewTokenBucket(2, 1, c.Now)
	if !b.Allow() || !b.Allow() {
		t.Fatal("expected two requests to be allowed from a full bucket of 2")
	}
	if b.Allow() {
		t.Fatal("expected the third request to be rejected")
	}
}

func TestRefills(t *testing.T) {
	c := newClock()
	b := NewTokenBucket(2, 1, c.Now)
	b.Allow()
	b.Allow()
	c.Advance(1500 * time.Millisecond)
	if !b.Allow() {
		t.Fatal("expected a token after 1.5s")
	}
	if b.Allow() {
		t.Fatal("only 0.5 tokens should remain")
	}
}
