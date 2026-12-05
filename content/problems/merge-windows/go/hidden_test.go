package solution

import (
	"math/rand"
	"reflect"
	"testing"
)

func TestHiddenEmpty(t *testing.T) {
	if got := MergeWindows(nil); len(got) != 0 {
		t.Fatalf("expected no windows, got %v", got)
	}
}

func TestHiddenContained(t *testing.T) {
	got := MergeWindows([][2]int{{1, 10}, {2, 3}, {4, 5}, {9, 12}})
	want := [][2]int{{1, 12}}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, want %v", got, want)
	}
}

func TestHiddenDoesNotMutateInput(t *testing.T) {
	in := [][2]int{{5, 7}, {1, 5}}
	MergeWindows(in)
	if !reflect.DeepEqual(in, [][2]int{{5, 7}, {1, 5}}) {
		t.Fatalf("input was modified: %v", in)
	}
}

func TestHiddenLargeRandom(t *testing.T) {
	r := rand.New(rand.NewSource(7))
	var in [][2]int
	covered := make([]bool, 20001)
	for i := 0; i < 50000; i++ {
		s := r.Intn(20000)
		e := s + r.Intn(3)
		if e > 20000 {
			e = 20000
		}
		in = append(in, [2]int{s, e})
	}
	got := MergeWindows(in)
	// Every input window must lie inside exactly one output window, and output
	// windows must be sorted with real gaps between them.
	for i := 1; i < len(got); i++ {
		if got[i][0] <= got[i-1][1] {
			t.Fatalf("windows %v and %v should have been merged", got[i-1], got[i])
		}
	}
	for _, w := range got {
		for x := w[0]; x <= w[1]; x++ {
			covered[x] = true
		}
	}
	for _, w := range in {
		if !covered[w[0]] || !covered[w[1]] {
			t.Fatalf("input window %v not covered", w)
		}
	}
}
