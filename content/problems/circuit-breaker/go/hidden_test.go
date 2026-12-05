package solution

import (
	"errors"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func TestHiddenSuccessResetsCount(t *testing.T) {
	c := newClock()
	b := NewBreaker(3, time.Second, c.Now)
	b.Call(fail)
	b.Call(fail)
	b.Call(ok)
	b.Call(fail)
	b.Call(fail)
	if b.State() != "closed" {
		t.Fatal("failures must be consecutive; a success resets the count")
	}
	b.Call(fail)
	if b.State() != "open" {
		t.Fatal("three consecutive failures should open the breaker")
	}
}

func TestHiddenFailedTrialReopens(t *testing.T) {
	c := newClock()
	b := NewBreaker(1, 10*time.Second, c.Now)
	b.Call(fail)
	c.Advance(10 * time.Second)
	if err := b.Call(fail); !errors.Is(err, errDown) {
		t.Fatalf("trial should run fn and return its error, got %v", err)
	}
	if b.State() != "open" {
		t.Fatalf("state = %s, want open after failed trial", b.State())
	}
	c.Advance(9 * time.Second)
	if b.State() != "open" {
		t.Fatal("timeout must restart from the failed trial")
	}
	c.Advance(time.Second)
	if b.State() != "half-open" {
		t.Fatalf("state = %s, want half-open", b.State())
	}
}

func TestHiddenSingleConcurrentTrial(t *testing.T) {
	c := newClock()
	b := NewBreaker(1, time.Second, c.Now)
	b.Call(fail)
	c.Advance(time.Second)

	release := make(chan struct{})
	started := make(chan struct{})
	var calls atomic.Int64
	go b.Call(func() error {
		calls.Add(1)
		close(started)
		<-release
		return nil
	})
	<-started

	var wg sync.WaitGroup
	var rejected atomic.Int64
	for i := 0; i < 20; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if errors.Is(b.Call(func() error { calls.Add(1); return nil }), ErrOpen) {
				rejected.Add(1)
			}
		}()
	}
	wg.Wait()
	close(release)
	if calls.Load() != 1 || rejected.Load() != 20 {
		t.Fatalf("half-open must allow exactly one trial: fn ran %d times, %d rejected", calls.Load(), rejected.Load())
	}
}

func TestHiddenClosedAfterTrialResetsFailures(t *testing.T) {
	c := newClock()
	b := NewBreaker(2, time.Second, c.Now)
	b.Call(fail)
	b.Call(fail)
	c.Advance(time.Second)
	b.Call(ok)
	b.Call(fail)
	if b.State() != "closed" {
		t.Fatal("closing must reset the failure count")
	}
}

func TestHiddenConcurrentClosed(t *testing.T) {
	c := newClock()
	b := NewBreaker(1000, time.Second, c.Now)
	var wg sync.WaitGroup
	for i := 0; i < 50; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			for j := 0; j < 100; j++ {
				if (i+j)%2 == 0 {
					b.Call(ok)
				} else {
					b.Call(fail)
				}
				b.State()
			}
		}(i)
	}
	wg.Wait()
}
