package solution

import (
	"fmt"
	"sync"
	"testing"
	"time"
)

func TestHiddenCapacityOne(t *testing.T) {
	c := NewLRU(1)
	c.Put("a", 1)
	c.Put("b", 2)
	if _, ok := c.Get("a"); ok {
		t.Fatal("a should be evicted")
	}
	if v, _ := c.Get("b"); v != 2 {
		t.Fatal("b should be present")
	}
}

func TestHiddenUpdateRefreshesRecency(t *testing.T) {
	c := NewLRU(2)
	c.Put("a", 1)
	c.Put("b", 2)
	c.Put("a", 10) // a is now most recent
	c.Put("c", 3)  // evicts b
	if _, ok := c.Get("b"); ok {
		t.Fatal("b should be evicted after a was updated")
	}
	if v, _ := c.Get("a"); v != 10 {
		t.Fatalf("a = %v, want 10", v)
	}
	if c.Len() != 2 {
		t.Fatalf("Len = %d, want 2", c.Len())
	}
}

func TestHiddenEvictionOrderAfterReads(t *testing.T) {
	c := NewLRU(3)
	c.Put("a", 1)
	c.Put("b", 2)
	c.Put("c", 3)
	c.Get("a")
	c.Get("b")
	c.Put("d", 4) // evicts c
	if _, ok := c.Get("c"); ok {
		t.Fatal("c was least recently used and should be evicted")
	}
	for _, k := range []string{"a", "b", "d"} {
		if _, ok := c.Get(k); !ok {
			t.Fatalf("%s should still be cached", k)
		}
	}
}

func TestHiddenLargeScale(t *testing.T) {
	c := NewLRU(10000)
	start := time.Now()
	for i := 0; i < 300000; i++ {
		c.Put(fmt.Sprintf("k%d", i), i)
		c.Get(fmt.Sprintf("k%d", i/2))
	}
	if d := time.Since(start); d > 5*time.Second {
		t.Fatalf("300k operations took %v; Get/Put should be O(1)", d)
	}
	if c.Len() != 10000 {
		t.Fatalf("Len = %d, want 10000", c.Len())
	}
}

func TestHiddenConcurrent(t *testing.T) {
	c := NewLRU(100)
	var wg sync.WaitGroup
	for g := 0; g < 8; g++ {
		wg.Add(1)
		go func(g int) {
			defer wg.Done()
			for i := 0; i < 2000; i++ {
				k := fmt.Sprintf("k%d", (i*g)%250)
				c.Put(k, i)
				c.Get(k)
			}
		}(g)
	}
	wg.Wait()
	if c.Len() > 100 {
		t.Fatalf("Len = %d exceeds capacity", c.Len())
	}
}
