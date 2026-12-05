package solution

import (
	"reflect"
	"testing"
)

func TestTopOne(t *testing.T) {
	lines := []string{
		"t1 ERROR checkout timeout",
		"t2 ERROR search index missing",
		"t3 WARN checkout slow",
		"t4 ERROR checkout timeout",
	}
	got := TopErrorServices(lines, 1)
	if !reflect.DeepEqual(got, []string{"checkout"}) {
		t.Fatalf("got %v, want [checkout]", got)
	}
}

func TestOrderedByCount(t *testing.T) {
	lines := []string{
		"t ERROR a x", "t ERROR b x", "t ERROR b x", "t ERROR c x", "t ERROR c x", "t ERROR c x",
	}
	got := TopErrorServices(lines, 3)
	if !reflect.DeepEqual(got, []string{"c", "b", "a"}) {
		t.Fatalf("got %v, want [c b a]", got)
	}
}
