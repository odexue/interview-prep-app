package solution

import (
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func TestHiddenFractionalAccumulates(t *testing.T) {
	c := newClock()
	b := NewTokenBucket(1, 1, c.Now)
	b.Allow()
	for i := 0; i < 3; i++ {
		c.Advance(250 * time.Millisecond)
		if b.Allow() {
			t.Fatalf("allowed after only %dms", (i+1)*250)
		}
	}
	c.Advance(250 * time.Millisecond) // 1.0s total
	if !b.Allow() {
		t.Fatal("fractional refills should add up to a full token")
	}
}

func TestHiddenCapsAtCapacity(t *testing.T) {
	c := newClock()
	b := NewTokenBucket(3, 10, c.Now)
	c.Advance(time.Hour)
	allowed := 0
	for i := 0; i < 10; i++ {
		if b.Allow() {
			allowed++
		}
	}
	if allowed != 3 {
		t.Fatalf("allowed %d, want 3 (capacity)", allowed)
	}
}

func TestHiddenAllowNAllOrNothing(t *testing.T) {
	c := newClock()
	b := NewTokenBucket(5, 1, c.Now)
	if !b.AllowN(3) {
		t.Fatal("AllowN(3) should succeed on a full bucket of 5")
	}
	if b.AllowN(3) {
		t.Fatal("AllowN(3) should fail with 2 tokens left")
	}
	if !b.AllowN(2) {
		t.Fatal("a failed AllowN must not consume tokens")
	}
}

func TestHiddenLargerThanCapacity(t *testing.T) {
	c := newClock()
	b := NewTokenBucket(5, 100, c.Now)
	c.Advance(time.Hour)
	if b.AllowN(6) {
		t.Fatal("a request larger than capacity can never succeed")
	}
}

func TestHiddenClockBackwards(t *testing.T) {
	c := newClock()
	b := NewTokenBucket(1, 1, c.Now)
	b.Allow()
	c.Advance(-10 * time.Second)
	if b.Allow() {
		t.Fatal("clock going backwards must not add tokens")
	}
	c.Advance(10*time.Second + 500*time.Millisecond)
	if b.Allow() {
		t.Fatal("only 0.5s has passed since the last real refill")
	}
}

func TestHiddenConcurrentNoOverAdmit(t *testing.T) {
	c := newClock()
	b := NewTokenBucket(50, 0, c.Now)
	var ok atomic.Int64
	var wg sync.WaitGroup
	for i := 0; i < 200; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if b.Allow() {
				ok.Add(1)
			}
		}()
	}
	wg.Wait()
	if ok.Load() != 50 {
		t.Fatalf("allowed %d concurrent requests, want exactly 50", ok.Load())
	}
}
