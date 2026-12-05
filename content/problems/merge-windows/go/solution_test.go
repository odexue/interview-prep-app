package solution

import (
	"reflect"
	"testing"
)

func TestMergesOverlapping(t *testing.T) {
	got := MergeWindows([][2]int{{1, 3}, {2, 6}, {8, 10}})
	want := [][2]int{{1, 6}, {8, 10}}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, want %v", got, want)
	}
}

func TestMergesTouching(t *testing.T) {
	got := MergeWindows([][2]int{{60, 120}, {120, 180}})
	want := [][2]int{{60, 180}}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, want %v", got, want)
	}
}

func TestKeepsGapsAndSorts(t *testing.T) {
	got := MergeWindows([][2]int{{121, 180}, {60, 120}})
	want := [][2]int{{60, 120}, {121, 180}}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, want %v", got, want)
	}
}
