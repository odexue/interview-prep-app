package solution

type Change struct {
	Path string
	Kind string // "added" | "removed" | "changed"
	Old  any
	New  any
}

// Diff returns the changes from old to new, sorted by path.
func Diff(old, new map[string]any) []Change {
	// TODO: implement
	return nil
}
