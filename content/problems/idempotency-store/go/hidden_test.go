package solution

import (
	"errors"
	"fmt"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func TestHiddenConcurrentDuplicatesRunOnce(t *testing.T) {
	s := NewStore()
	var calls atomic.Int64
	var wg sync.WaitGroup
	results := make([]string, 50)
	for i := 0; i < 50; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			results[i], _ = s.Do("same", func() (string, error) {
				calls.Add(1)
				time.Sleep(50 * time.Millisecond)
				return "done", nil
			})
		}(i)
	}
	wg.Wait()
	if calls.Load() != 1 {
		t.Fatalf("fn ran %d times for concurrent duplicates, want 1", calls.Load())
	}
	for _, r := range results {
		if r != "done" {
			t.Fatalf("a waiter got %q", r)
		}
	}
}

func TestHiddenWaitersGetError(t *testing.T) {
	s := NewStore()
	errDecline := errors.New("card declined")
	var wg sync.WaitGroup
	var sawErr atomic.Int64
	var calls atomic.Int64
	for i := 0; i < 10; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, err := s.Do("k", func() (string, error) {
				calls.Add(1)
				time.Sleep(50 * time.Millisecond)
				return "", errDecline
			})
			if errors.Is(err, errDecline) {
				sawErr.Add(1)
			}
		}()
	}
	wg.Wait()
	if calls.Load() != 1 || sawErr.Load() != 10 {
		t.Fatalf("calls=%d errors=%d; concurrent waiters should share the one failed result", calls.Load(), sawErr.Load())
	}
}

func TestHiddenErrorsNotCached(t *testing.T) {
	s := NewStore()
	calls := 0
	fn := func() (string, error) {
		calls++
		if calls == 1 {
			return "", errors.New("timeout")
		}
		return "ok", nil
	}
	if _, err := s.Do("k", fn); err == nil {
		t.Fatal("first call should fail")
	}
	if r, err := s.Do("k", fn); err != nil || r != "ok" {
		t.Fatalf("retry after a failure should run fn again; got %q, %v", r, err)
	}
	s.Do("k", fn)
	if calls != 2 {
		t.Fatalf("fn ran %d times, want 2", calls)
	}
}

func TestHiddenKeysDontBlock(t *testing.T) {
	s := NewStore()
	release := make(chan struct{})
	go s.Do("slow", func() (string, error) { <-release; return "", nil })
	time.Sleep(20 * time.Millisecond)
	done := make(chan struct{})
	go func() {
		s.Do("fast", func() (string, error) { return "x", nil })
		close(done)
	}()
	select {
	case <-done:
	case <-time.After(time.Second):
		t.Fatal("a slow key blocked an unrelated key")
	}
	close(release)
}

func TestHiddenManyKeys(t *testing.T) {
	s := NewStore()
	var calls atomic.Int64
	var wg sync.WaitGroup
	for g := 0; g < 8; g++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := 0; i < 200; i++ {
				k := fmt.Sprint(i)
				r, _ := s.Do(k, func() (string, error) { calls.Add(1); return "v" + k, nil })
				if r != "v"+k {
					t.Errorf("key %s got %q", k, r)
				}
			}
		}()
	}
	wg.Wait()
	if calls.Load() != 200 {
		t.Fatalf("fn ran %d times for 200 keys", calls.Load())
	}
}
