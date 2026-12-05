package solution

import (
	"sort"
	"strings"
)

// TopErrorServices returns the k services with the most ERROR log lines,
// highest count first, ties broken by name.
func TopErrorServices(lines []string, k int) []string {
	counts := map[string]int{}
	for _, line := range lines {
		f := strings.Fields(line)
		if len(f) < 3 || f[1] != "ERROR" {
			continue
		}
		counts[f[2]]++
	}
	names := make([]string, 0, len(counts))
	for n := range counts {
		names = append(names, n)
	}
	sort.Slice(names, func(i, j int) bool {
		if counts[names[i]] != counts[names[j]] {
			return counts[names[i]] > counts[names[j]]
		}
		return names[i] < names[j]
	})
	if k < len(names) {
		names = names[:k]
	}
	return names
}
