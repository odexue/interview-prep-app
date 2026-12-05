package solution

import (
	"context"
	"errors"
	"math"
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
	var last error
	for attempt := 1; attempt <= p.MaxAttempts; attempt++ {
		if err := ctx.Err(); err != nil {
			return err
		}
		last = fn(attempt)
		if last == nil {
			return nil
		}
		var perm permanentError
		if errors.As(last, &perm) {
			return perm.err
		}
		if attempt == p.MaxAttempts {
			break
		}
		d := float64(p.BaseDelay) * math.Pow(p.Multiplier, float64(attempt-1))
		if d > float64(p.MaxDelay) {
			d = float64(p.MaxDelay)
		}
		if err := sleep(ctx, time.Duration(rand()*d)); err != nil {
			return err
		}
	}
	return last
}
