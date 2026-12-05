package solution

import (
	"sync"
	"time"
)

// SlidingWindowLimiter allows each key at most limit requests in any rolling
// window. It must be safe for concurrent use.
type SlidingWindowLimiter struct {
	mu     sync.Mutex
	limit  int
	window time.Duration
	now    func() time.Time
	logs   map[string][]time.Time
}

func NewSlidingWindowLimiter(limit int, window time.Duration, now func() time.Time) *SlidingWindowLimiter {
	return &SlidingWindowLimiter{limit: limit, window: window, now: now, logs: map[string][]time.Time{}}
}

// Allow reports whether key may make a request now, recording it if so.
func (l *SlidingWindowLimiter) Allow(key string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()

	t := l.now()
	cutoff := t.Add(-l.window)
	log := l.logs[key]
	i := 0
	for i < len(log) && !log[i].After(cutoff) {
		i++
	}
	log = log[i:]
	if len(log) >= l.limit {
		l.logs[key] = log
		return false
	}
	l.logs[key] = append(log, t)
	return true
}

// tracked returns how many timestamps are stored for key (used by tests to
// check memory stays bounded).
func (l *SlidingWindowLimiter) tracked(key string) int {
	l.mu.Lock()
	defer l.mu.Unlock()
	return len(l.logs[key])
}
