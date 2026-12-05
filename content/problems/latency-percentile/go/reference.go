package solution

import (
	"errors"
	"math"
	"sort"
)

// Percentile returns the nearest-rank p-th percentile of values (0 < p <= 100).
// It returns an error for empty input or an invalid p, and must not modify values.
func Percentile(values []float64, p float64) (float64, error) {
	if len(values) == 0 {
		return 0, errors.New("no values")
	}
	if !(p > 0 && p <= 100) {
		return 0, errors.New("p must be in (0, 100]")
	}
	sorted := append([]float64(nil), values...)
	sort.Float64s(sorted)
	rank := int(math.Ceil(p / 100 * float64(len(sorted))))
	if rank < 1 {
		rank = 1
	}
	return sorted[rank-1], nil
}
