package solution

import (
	"reflect"
	"sort"
)

type Change struct {
	Path string
	Kind string // "added" | "removed" | "changed"
	Old  any
	New  any
}

// Diff returns the changes from old to new, sorted by path.
func Diff(old, new map[string]any) []Change {
	var out []Change
	walk("", old, new, &out)
	sort.Slice(out, func(i, j int) bool { return out[i].Path < out[j].Path })
	return out
}

func walk(prefix string, old, new map[string]any, out *[]Change) {
	join := func(k string) string {
		if prefix == "" {
			return k
		}
		return prefix + "." + k
	}
	for k, ov := range old {
		nv, ok := new[k]
		if !ok {
			*out = append(*out, Change{Path: join(k), Kind: "removed", Old: ov})
			continue
		}
		om, oIsMap := ov.(map[string]any)
		nm, nIsMap := nv.(map[string]any)
		if oIsMap && nIsMap {
			walk(join(k), om, nm, out)
		} else if !reflect.DeepEqual(ov, nv) {
			*out = append(*out, Change{Path: join(k), Kind: "changed", Old: ov, New: nv})
		}
	}
	for k, nv := range new {
		if _, ok := old[k]; !ok {
			*out = append(*out, Change{Path: join(k), Kind: "added", New: nv})
		}
	}
}
