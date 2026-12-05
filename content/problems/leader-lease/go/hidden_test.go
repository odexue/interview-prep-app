package solution

import (
	"errors"
	"fmt"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func TestHiddenExpiresAtDeadline(t *testing.T) {
	c := newClock()
	m := NewLeaseManager(10*time.Second, c.Now)
	m.Acquire("a")
	c.Advance(10*time.Second - time.Nanosecond)
	if _, ok := m.Acquire("b"); ok {
		t.Fatal("lease still valid just before deadline")
	}
	c.Advance(time.Nanosecond)
	if _, ok := m.Holder(); ok {
		t.Fatal("lease expires exactly at its deadline")
	}
}

func TestHiddenReacquireKeepsTokenAndExtends(t *testing.T) {
	c := newClock()
	m := NewLeaseManager(10*time.Second, c.Now)
	t1, _ := m.Acquire("a")
	c.Advance(8 * time.Second)
	t2, ok := m.Acquire("a")
	if !ok || t2 != t1 {
		t.Fatalf("re-acquire by holder: token %d, want %d", t2, t1)
	}
	c.Advance(8 * time.Second)
	if h, ok := m.Holder(); !ok || h != "a" {
		t.Fatal("re-acquire should extend the lease")
	}
}

func TestHiddenRenewAndReleaseChecks(t *testing.T) {
	c := newClock()
	m := NewLeaseManager(10*time.Second, c.Now)
	tok, _ := m.Acquire("a")
	if m.Renew("a", tok+1) || m.Renew("b", tok) {
		t.Fatal("renew must check node and token")
	}
	c.Advance(9 * time.Second)
	if !m.Renew("a", tok) {
		t.Fatal("holder should be able to renew")
	}
	c.Advance(9 * time.Second)
	if h, _ := m.Holder(); h != "a" {
		t.Fatal("renew should extend to now + ttl")
	}
	if m.Release("b", tok) {
		t.Fatal("only the holder may release")
	}
	if !m.Release("a", tok) {
		t.Fatal("holder release should succeed")
	}
	if _, ok := m.Holder(); ok {
		t.Fatal("no holder after release")
	}
	tok2, ok := m.Acquire("b")
	if !ok || tok2 != tok+1 {
		t.Fatalf("new grant after release: token %d, want %d", tok2, tok+1)
	}
	c.Advance(20 * time.Second)
	if m.Renew("b", tok2) {
		t.Fatal("expired lease cannot be renewed")
	}
}

func TestHiddenFencingRejectsPausedLeader(t *testing.T) {
	c := newClock()
	m := NewLeaseManager(10*time.Second, c.Now)
	s := NewStore()
	tokA, _ := m.Acquire("a")
	if err := s.Write(tokA, "config", "from-a"); err != nil {
		t.Fatal(err)
	}
	c.Advance(15 * time.Second) // a is paused, lease expires
	tokB, ok := m.Acquire("b")
	if !ok || tokB <= tokA {
		t.Fatalf("b token %d should be greater than %d", tokB, tokA)
	}
	if err := s.Write(tokB, "config", "from-b"); err != nil {
		t.Fatal(err)
	}
	if err := s.Write(tokA, "config", "stale-a"); !errors.Is(err, ErrStaleToken) {
		t.Fatalf("stale write err = %v, want ErrStaleToken", err)
	}
	if v, _ := s.Get("config"); v != "from-b" {
		t.Fatalf("config = %q, want from-b", v)
	}
	if err := s.Write(tokB, "other", "x"); err != nil {
		t.Fatal("same token as highest must still be accepted")
	}
}

func TestHiddenConcurrentAcquire(t *testing.T) {
	c := newClock()
	m := NewLeaseManager(time.Minute, c.Now)
	var winners atomic.Int64
	var wg sync.WaitGroup
	for i := 0; i < 50; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			if _, ok := m.Acquire(fmt.Sprintf("node-%d", i)); ok {
				winners.Add(1)
			}
		}(i)
	}
	wg.Wait()
	if winners.Load() != 1 {
		t.Fatalf("%d nodes acquired the lease; want exactly 1", winners.Load())
	}
}
