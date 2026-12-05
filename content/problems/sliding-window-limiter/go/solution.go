package solution

import "time"

// SlidingWindowLimiter allows each key at most limit requests in any rolling
// window. It must be safe for concurrent use.
type SlidingWindowLimiter struct {
	// TODO: add fields
}

func NewSlidingWindowLimiter(limit int, window time.Duration, now func() time.Time) *SlidingWindowLimiter {
	// TODO: implement
	return &SlidingWindowLimiter{}
}

// Allow reports whether key may make a request now, recording it if so.
func (l *SlidingWindowLimiter) Allow(key string) bool {
	// TODO: implement
	return false
}

// tracked returns how many timestamps are stored for key (used by tests to
// check memory stays bounded).
func (l *SlidingWindowLimiter) tracked(key string) int {
	// TODO: return the number of stored timestamps for key
	return 0
}
