package solution

import (
	"sync"
	"time"
)

// TokenBucket is a rate limiter. It must be safe for concurrent use.
type TokenBucket struct {
	mu       sync.Mutex
	capacity float64
	rate     float64
	tokens   float64
	last     time.Time
	now      func() time.Time
}

// NewTokenBucket returns a full bucket holding up to capacity tokens that
// refills at refillPerSec tokens per second, using now as its clock.
func NewTokenBucket(capacity int, refillPerSec float64, now func() time.Time) *TokenBucket {
	return &TokenBucket{
		capacity: float64(capacity),
		rate:     refillPerSec,
		tokens:   float64(capacity),
		last:     now(),
		now:      now,
	}
}

// Allow is AllowN(1).
func (b *TokenBucket) Allow() bool {
	return b.AllowN(1)
}

// AllowN takes n tokens if they're all available and reports whether it did.
func (b *TokenBucket) AllowN(n int) bool {
	b.mu.Lock()
	defer b.mu.Unlock()

	t := b.now()
	if elapsed := t.Sub(b.last).Seconds(); elapsed > 0 {
		b.tokens = min(b.capacity, b.tokens+elapsed*b.rate)
		b.last = t
	}
	if float64(n) > b.tokens {
		return false
	}
	b.tokens -= float64(n)
	return true
}
