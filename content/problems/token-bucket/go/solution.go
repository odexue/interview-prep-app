package solution

import "time"

// TokenBucket is a rate limiter. It must be safe for concurrent use.
type TokenBucket struct {
	// TODO: add fields
}

// NewTokenBucket returns a full bucket holding up to capacity tokens that
// refills at refillPerSec tokens per second, using now as its clock.
func NewTokenBucket(capacity int, refillPerSec float64, now func() time.Time) *TokenBucket {
	// TODO: implement
	return &TokenBucket{}
}

// Allow is AllowN(1).
func (b *TokenBucket) Allow() bool {
	return b.AllowN(1)
}

// AllowN takes n tokens if they're all available and reports whether it did.
func (b *TokenBucket) AllowN(n int) bool {
	// TODO: implement
	return false
}
