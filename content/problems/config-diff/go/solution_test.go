package solution

import (
	"reflect"
	"testing"
)

func TestExample(t *testing.T) {
	old := map[string]any{"replicas": 3, "image": "api:1.2", "db": map[string]any{"host": "a", "pool": map[string]any{"max": 10}}}
	new := map[string]any{"replicas": 5, "image": "api:1.2", "db": map[string]any{"host": "a", "pool": map[string]any{"max": 20}}, "debug": true}
	got := Diff(old, new)
	want := []Change{
		{Path: "db.pool.max", Kind: "changed", Old: 10, New: 20},
		{Path: "debug", Kind: "added", New: true},
		{Path: "replicas", Kind: "changed", Old: 3, New: 5},
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got  %+v\nwant %+v", got, want)
	}
}
