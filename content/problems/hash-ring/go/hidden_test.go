package solution

import (
	"fmt"
	"hash/crc32"
	"strconv"
	"testing"
)

func owners(r *Ring, n int) map[string]string {
	m := map[string]string{}
	for i := 0; i < n; i++ {
		k := fmt.Sprintf("key-%d", i)
		m[k], _ = r.Get(k)
	}
	return m
}

func TestHiddenEmpty(t *testing.T) {
	r := NewRing(10)
	if _, ok := r.Get("x"); ok {
		t.Fatal("empty ring should return false")
	}
	r.Add("a")
	r.Remove("a")
	if _, ok := r.Get("x"); ok {
		t.Fatal("ring with all nodes removed should return false")
	}
}

func TestHiddenRemoveMovesOnlyThatNode(t *testing.T) {
	r := NewRing(100)
	for _, n := range []string{"a", "b", "c", "d"} {
		r.Add(n)
	}
	before := owners(r, 5000)
	r.Remove("c")
	after := owners(r, 5000)
	for k, was := range before {
		if was != "c" && after[k] != was {
			t.Fatalf("key %s moved from %s to %s though %s wasn't removed", k, was, after[k], was)
		}
		if after[k] == "c" {
			t.Fatalf("key %s still maps to removed node c", k)
		}
	}
}

func TestHiddenAddMovesAboutOneNth(t *testing.T) {
	r := NewRing(100)
	for _, n := range []string{"a", "b", "c", "d"} {
		r.Add(n)
	}
	before := owners(r, 10000)
	r.Add("e")
	after := owners(r, 10000)
	moved := 0
	for k := range before {
		if before[k] != after[k] {
			moved++
			if after[k] != "e" {
				t.Fatalf("key %s moved between existing nodes (%s -> %s)", k, before[k], after[k])
			}
		}
	}
	if moved < 1000 || moved > 3200 {
		t.Fatalf("%d of 10000 keys moved; expected roughly 1/5", moved)
	}
}

func TestHiddenBalanced(t *testing.T) {
	r := NewRing(200)
	nodes := []string{"n1", "n2", "n3", "n4", "n5"}
	for _, n := range nodes {
		r.Add(n)
	}
	counts := map[string]int{}
	for _, o := range owners(r, 50000) {
		counts[o]++
	}
	for _, n := range nodes {
		if counts[n] < 6000 || counts[n] > 14000 {
			t.Fatalf("node %s owns %d of 50000 keys; distribution too uneven: %v", n, counts[n], counts)
		}
	}
}

func TestHiddenIdempotent(t *testing.T) {
	r := NewRing(20)
	r.Add("a")
	r.Add("b")
	before := owners(r, 500)
	r.Add("a")
	r.Remove("zzz")
	after := owners(r, 500)
	for k := range before {
		if before[k] != after[k] {
			t.Fatal("adding an existing node or removing a missing one must not change ownership")
		}
	}
}

func TestHiddenExactPlacement(t *testing.T) {
	// One virtual node each, so ownership can be computed by hand.
	r := NewRing(1)
	r.Add("x")
	r.Add("y")
	hx := crc32.ChecksumIEEE([]byte("x#" + strconv.Itoa(0)))
	hy := crc32.ChecksumIEEE([]byte("y#" + strconv.Itoa(0)))
	lo, hi, loNode, hiNode := hx, hy, "x", "y"
	if hy < hx {
		lo, hi, loNode, hiNode = hy, hx, "y", "x"
	}
	for i := 0; i < 2000; i++ {
		k := fmt.Sprintf("k%d", i)
		h := crc32.ChecksumIEEE([]byte(k))
		want := loNode
		if h > lo && h <= hi {
			want = hiNode
		}
		if got, _ := r.Get(k); got != want {
			t.Fatalf("Get(%q) = %s, want %s (check wrap-around and >= comparison)", k, got, want)
		}
	}
}
