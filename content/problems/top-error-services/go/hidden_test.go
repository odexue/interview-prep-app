package solution

import (
	"fmt"
	"reflect"
	"testing"
)

func TestHiddenTiesByName(t *testing.T) {
	lines := []string{"t ERROR zeta x", "t ERROR alpha x", "t ERROR mid x"}
	got := TopErrorServices(lines, 2)
	if !reflect.DeepEqual(got, []string{"alpha", "mid"}) {
		t.Fatalf("got %v, want [alpha mid]", got)
	}
}

func TestHiddenMalformedLines(t *testing.T) {
	lines := []string{"", "garbage", "t ERROR", "t ERROR api boom", "   "}
	got := TopErrorServices(lines, 5)
	if !reflect.DeepEqual(got, []string{"api"}) {
		t.Fatalf("got %v, want [api]", got)
	}
}

func TestHiddenKLargerThanServices(t *testing.T) {
	got := TopErrorServices([]string{"t ERROR a x", "t ERROR b x"}, 10)
	if len(got) != 2 {
		t.Fatalf("got %v, want 2 services", got)
	}
}

func TestHiddenKZero(t *testing.T) {
	if got := TopErrorServices([]string{"t ERROR a x"}, 0); len(got) != 0 {
		t.Fatalf("got %v, want none", got)
	}
}

func TestHiddenExactLevel(t *testing.T) {
	lines := []string{"t error a x", "t ERRORS a x", "t Error a x", "t ERROR b x"}
	got := TopErrorServices(lines, 5)
	if !reflect.DeepEqual(got, []string{"b"}) {
		t.Fatalf("got %v, want [b]", got)
	}
}

func TestHiddenLarge(t *testing.T) {
	var lines []string
	for i := 0; i < 200000; i++ {
		lines = append(lines, fmt.Sprintf("t ERROR svc%d boom", i%100))
	}
	lines = append(lines, "t ERROR svc42 extra")
	got := TopErrorServices(lines, 1)
	if !reflect.DeepEqual(got, []string{"svc42"}) {
		t.Fatalf("got %v, want [svc42]", got)
	}
}
