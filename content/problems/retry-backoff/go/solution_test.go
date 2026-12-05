package solution

import (
	"context"
	"errors"
	"testing"
	"time"
)

var errFlaky = errors.New("flaky")

type recorder struct{ delays []time.Duration }

func (r *recorder) sleep(ctx context.Context, d time.Duration) error {
	r.delays = append(r.delays, d)
	return ctx.Err()
}

func one() float64 { return 0.999999999 } // ~no jitter, keeps delays easy to read

func TestSucceedsAfterRetries(t *testing.T) {
	var r recorder
	p := Policy{MaxAttempts: 5, BaseDelay: 100 * time.Millisecond, MaxDelay: 10 * time.Second, Multiplier: 2}
	calls := 0
	err := Retry(context.Background(), p, r.sleep, one, func(attempt int) error {
		calls++
		if attempt < 3 {
			return errFlaky
		}
		return nil
	})
	if err != nil || calls != 3 {
		t.Fatalf("err=%v calls=%d; want nil, 3", err, calls)
	}
	if len(r.delays) != 2 {
		t.Fatalf("slept %d times, want 2", len(r.delays))
	}
}

func TestGivesUpWithLastError(t *testing.T) {
	var r recorder
	p := Policy{MaxAttempts: 3, BaseDelay: time.Millisecond, MaxDelay: time.Second, Multiplier: 2}
	err := Retry(context.Background(), p, r.sleep, one, func(int) error { return errFlaky })
	if !errors.Is(err, errFlaky) {
		t.Fatalf("err = %v, want errFlaky", err)
	}
}
