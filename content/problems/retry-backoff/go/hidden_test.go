package solution

import (
	"context"
	"errors"
	"testing"
	"time"
)

func approx(a, b time.Duration) bool {
	diff := a - b
	if diff < 0 {
		diff = -diff
	}
	return diff <= time.Millisecond
}

func TestHiddenDelaySequenceCapped(t *testing.T) {
	var r recorder
	p := Policy{MaxAttempts: 6, BaseDelay: 100 * time.Millisecond, MaxDelay: 500 * time.Millisecond, Multiplier: 2}
	Retry(context.Background(), p, r.sleep, one, func(int) error { return errFlaky })
	want := []time.Duration{100, 200, 400, 500, 500}
	if len(r.delays) != len(want) {
		t.Fatalf("delays = %v, want %d of them", r.delays, len(want))
	}
	for i, w := range want {
		if !approx(r.delays[i], w*time.Millisecond) {
			t.Fatalf("delay %d = %v, want ~%vms (all: %v)", i, r.delays[i], w, r.delays)
		}
	}
}

func TestHiddenJitterScales(t *testing.T) {
	var r recorder
	p := Policy{MaxAttempts: 3, BaseDelay: time.Second, MaxDelay: time.Minute, Multiplier: 3}
	Retry(context.Background(), p, r.sleep, func() float64 { return 0.5 }, func(int) error { return errFlaky })
	if len(r.delays) != 2 || !approx(r.delays[0], 500*time.Millisecond) || !approx(r.delays[1], 1500*time.Millisecond) {
		t.Fatalf("delays = %v, want [500ms 1.5s]", r.delays)
	}
}

func TestHiddenPermanentStops(t *testing.T) {
	var r recorder
	errBad := errors.New("400 bad request")
	p := Policy{MaxAttempts: 5, BaseDelay: time.Millisecond, MaxDelay: time.Second, Multiplier: 2}
	calls := 0
	err := Retry(context.Background(), p, r.sleep, one, func(int) error {
		calls++
		return Permanent(errBad)
	})
	if calls != 1 || len(r.delays) != 0 {
		t.Fatalf("calls=%d sleeps=%d; a permanent error must not be retried", calls, len(r.delays))
	}
	if !errors.Is(err, errBad) {
		t.Fatalf("err = %v, want the underlying error", err)
	}
}

func TestHiddenContextCancelledDuringSleep(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	p := Policy{MaxAttempts: 10, BaseDelay: time.Millisecond, MaxDelay: time.Second, Multiplier: 2}
	calls := 0
	sleep := func(ctx context.Context, d time.Duration) error {
		cancel()
		return ctx.Err()
	}
	err := Retry(ctx, p, sleep, one, func(int) error { calls++; return errFlaky })
	if !errors.Is(err, context.Canceled) || calls != 1 {
		t.Fatalf("err=%v calls=%d; want context.Canceled after 1 call", err, calls)
	}
}

func TestHiddenAlreadyCancelled(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	var r recorder
	calls := 0
	err := Retry(ctx, Policy{MaxAttempts: 3, BaseDelay: 1, MaxDelay: 1, Multiplier: 2}, r.sleep, one,
		func(int) error { calls++; return nil })
	if !errors.Is(err, context.Canceled) || calls != 0 {
		t.Fatalf("err=%v calls=%d; check the context before calling fn", err, calls)
	}
}

func TestHiddenSingleAttempt(t *testing.T) {
	var r recorder
	err := Retry(context.Background(), Policy{MaxAttempts: 1, BaseDelay: time.Second, MaxDelay: time.Second, Multiplier: 2},
		r.sleep, one, func(int) error { return errFlaky })
	if !errors.Is(err, errFlaky) || len(r.delays) != 0 {
		t.Fatalf("err=%v sleeps=%d; MaxAttempts=1 means no retries and no sleeping", err, len(r.delays))
	}
}
