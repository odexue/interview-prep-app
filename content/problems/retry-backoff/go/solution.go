package solution

import (
	"context"
	"time"
)

type Policy struct {
	MaxAttempts int
	BaseDelay   time.Duration
	MaxDelay    time.Duration
	Multiplier  float64
}

type permanentError struct{ err error }

func (p permanentError) Error() string { return p.err.Error() }
func (p permanentError) Unwrap() error { return p.err }

// Permanent marks err as not worth retrying.
func Permanent(err error) error { return permanentError{err} }

// Retry calls fn until it succeeds, returns a permanent error, the context
// ends, or MaxAttempts calls have been made.
func Retry(ctx context.Context, p Policy, sleep func(context.Context, time.Duration) error,
	rand func() float64, fn func(attempt int) error) error {
	// TODO: implement
	return fn(1)
}
