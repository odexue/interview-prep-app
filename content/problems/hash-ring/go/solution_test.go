package solution

import (
	"fmt"
	"testing"
)

func TestSameKeySameNode(t *testing.T) {
	r := NewRing(50)
	for _, n := range []string{"cache-a", "cache-b", "cache-c"} {
		r.Add(n)
	}
	for i := 0; i < 100; i++ {
		k := fmt.Sprintf("user:%d", i)
		a, ok1 := r.Get(k)
		b, ok2 := r.Get(k)
		if !ok1 || !ok2 || a != b {
			t.Fatalf("Get(%q) is not stable: %q vs %q", k, a, b)
		}
	}
}

func TestUsesAllNodes(t *testing.T) {
	r := NewRing(50)
	for _, n := range []string{"cache-a", "cache-b", "cache-c"} {
		r.Add(n)
	}
	seen := map[string]bool{}
	for i := 0; i < 1000; i++ {
		n, _ := r.Get(fmt.Sprintf("user:%d", i))
		seen[n] = true
	}
	if len(seen) != 3 {
		t.Fatalf("keys landed on %d nodes, want 3", len(seen))
	}
}
