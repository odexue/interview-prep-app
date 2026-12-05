package solution

import "sort"

// MergeWindows merges overlapping or touching [start, end] windows and
// returns them sorted by start. It must not modify the input.
func MergeWindows(windows [][2]int) [][2]int {
	out := make([][2]int, 0, len(windows))
	sorted := make([][2]int, len(windows))
	copy(sorted, windows)
	sort.Slice(sorted, func(i, j int) bool { return sorted[i][0] < sorted[j][0] })

	for _, w := range sorted {
		n := len(out)
		if n > 0 && w[0] <= out[n-1][1] {
			if w[1] > out[n-1][1] {
				out[n-1][1] = w[1]
			}
			continue
		}
		out = append(out, w)
	}
	return out
}
