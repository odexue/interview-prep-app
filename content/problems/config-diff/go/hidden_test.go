package solution

import (
	"reflect"
	"testing"
)

func TestHiddenRemoved(t *testing.T) {
	got := Diff(map[string]any{"a": 1, "b": 2}, map[string]any{"a": 1})
	want := []Change{{Path: "b", Kind: "removed", Old: 2}}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %+v, want %+v", got, want)
	}
}

func TestHiddenWholeMapAddedAndRemoved(t *testing.T) {
	old := map[string]any{"old": map[string]any{"x": 1, "y": 2}}
	new := map[string]any{"new": map[string]any{"z": 3}}
	got := Diff(old, new)
	want := []Change{
		{Path: "new", Kind: "added", New: map[string]any{"z": 3}},
		{Path: "old", Kind: "removed", Old: map[string]any{"x": 1, "y": 2}},
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %+v, want %+v", got, want)
	}
}

func TestHiddenMapReplacedByScalar(t *testing.T) {
	old := map[string]any{"tls": map[string]any{"enabled": true}}
	new := map[string]any{"tls": false}
	got := Diff(old, new)
	want := []Change{{Path: "tls", Kind: "changed", Old: map[string]any{"enabled": true}, New: false}}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %+v, want %+v", got, want)
	}
}

func TestHiddenListsWhole(t *testing.T) {
	old := map[string]any{"hosts": []any{"a", "b"}, "same": []any{1, 2}}
	new := map[string]any{"hosts": []any{"a", "c"}, "same": []any{1, 2}}
	got := Diff(old, new)
	want := []Change{{Path: "hosts", Kind: "changed", Old: []any{"a", "b"}, New: []any{"a", "c"}}}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %+v, want %+v", got, want)
	}
}

func TestHiddenSortedAndDeep(t *testing.T) {
	old := map[string]any{"z": 1, "a": map[string]any{"b": map[string]any{"c": 1, "d": 1}}, "m": 1}
	new := map[string]any{"z": 2, "a": map[string]any{"b": map[string]any{"c": 2, "d": 1, "e": 1}}, "m": 2}
	got := Diff(old, new)
	var paths []string
	for _, c := range got {
		paths = append(paths, c.Path)
	}
	want := []string{"a.b.c", "a.b.e", "m", "z"}
	if !reflect.DeepEqual(paths, want) {
		t.Fatalf("paths = %v, want %v", paths, want)
	}
}

func TestHiddenIdentical(t *testing.T) {
	cfg := map[string]any{"a": map[string]any{"b": []any{1}}, "c": "x"}
	if got := Diff(cfg, map[string]any{"a": map[string]any{"b": []any{1}}, "c": "x"}); len(got) != 0 {
		t.Fatalf("identical configs should have no changes, got %+v", got)
	}
}
