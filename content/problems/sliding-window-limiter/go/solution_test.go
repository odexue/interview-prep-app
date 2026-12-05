package solution

import (
	"testing"
	"time"
)

type fakeClock struct{ t time.Time }

func (c *fakeClock) Now() time.Time       { return c.t }
func (c *fakeClock) Set(sec float64)      { c.t = time.Unix(1_700_000_000, 0).Add(time.Duration(sec * float64(time.Second))) }
func newClock() *fakeClock                { c := &fakeClock{}; c.Set(0); return c }

func TestExampleSequence(t *testing.T) {
	c := newClock()
	l := NewSlidingWindowLimiter(2, 10*time.Second, c.Now)
	steps := []struct {
		at   float64
		want bool
	}{{0, true}, {1, true}, {5, false}, {10, true}, {10.5, false}}
	for _, s := range steps {
		c.Set(s.at)
		if got := l.Allow("a"); got != s.want {
			t.Fatalf("t=%v: Allow = %v, want %v", s.at, got, s.want)
		}
	}
}
