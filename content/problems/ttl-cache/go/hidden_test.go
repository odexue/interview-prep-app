package solution

import (
	"fmt"
	"sync"
	"testing"
	"time"
)

func TestHiddenExpiresAtDeadline(t *testing.T) {
	c := newClock()
	cache := NewTTLCache(c.Now)
	cache.Set("k", "v", 5*time.Second)
	c.Advance(5*time.Second - time.Nanosecond)
	if _, ok := cache.Get("k"); !ok {
		t.Fatal("entry should still be valid just before its deadline")
	}
	c.Advance(time.Nanosecond)
	if _, ok := cache.Get("k"); ok {
		t.Fatal("entry expires exactly at its deadline")
	}
}

func TestHiddenOverwriteResetsTTL(t *testing.T) {
	c := newClock()
	cache := NewTTLCache(c.Now)
	cache.Set("k", "old", 5*time.Second)
	c.Advance(4 * time.Second)
	cache.Set("k", "new", 5*time.Second)
	c.Advance(4 * time.Second)
	if v, ok := cache.Get("k"); !ok || v != "new" {
		t.Fatalf("Get = %q, %v; want new, true", v, ok)
	}
}

func TestHiddenLenAndPurge(t *testing.T) {
	c := newClock()
	cache := NewTTLCache(c.Now)
	for i := 0; i < 10; i++ {
		cache.Set(fmt.Sprint(i), "v", time.Duration(i+1)*time.Second)
	}
	c.Advance(4 * time.Second) // keys 0..3 expired
	if n := cache.Len(); n != 6 {
		t.Fatalf("Len = %d, want 6", n)
	}
	if n := cache.Purge(); n != 4 {
		t.Fatalf("Purge removed %d, want 4", n)
	}
	if n := cache.Purge(); n != 0 {
		t.Fatalf("second Purge removed %d, want 0", n)
	}
}

func TestHiddenConcurrent(t *testing.T) {
	c := newClock()
	cache := NewTTLCache(c.Now)
	var wg sync.WaitGroup
	for g := 0; g < 8; g++ {
		wg.Add(1)
		go func(g int) {
			defer wg.Done()
			for i := 0; i < 1000; i++ {
				k := fmt.Sprint(i % 50)
				cache.Set(k, fmt.Sprint(g), time.Second)
				cache.Get(k)
				if i%100 == 0 {
					cache.Purge()
					cache.Len()
					c.Advance(time.Millisecond)
				}
			}
		}(g)
	}
	wg.Wait()
}
