package solution

import (
	"context"
	"errors"
	"runtime"
	"sync/atomic"
	"testing"
	"time"
)

var errBoom = errors.New("boom")

func TestHiddenFailFast(t *testing.T) {
	var started atomic.Int64
	var cancelled atomic.Int64
	inputs := make([]int, 1000)
	for i := range inputs {
		inputs[i] = i
	}
	start := time.Now()
	_, err := Process(context.Background(), inputs, 5, func(ctx context.Context, x int) (int, error) {
		started.Add(1)
		if x == 3 {
			return 0, errBoom
		}
		select {
		case <-time.After(200 * time.Millisecond):
			return x, nil
		case <-ctx.Done():
			cancelled.Add(1)
			return 0, ctx.Err()
		}
	})
	if !errors.Is(err, errBoom) {
		t.Fatalf("err = %v, want the first error (errBoom)", err)
	}
	if started.Load() > 20 {
		t.Fatalf("%d calls started; new work must stop after the first error", started.Load())
	}
	if cancelled.Load() == 0 {
		t.Fatal("in-flight calls should see their context cancelled")
	}
	if time.Since(start) > 2*time.Second {
		t.Fatal("took too long; cancellation isn't working")
	}
}

func TestHiddenParentCancel(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	go func() { time.Sleep(20 * time.Millisecond); cancel() }()
	inputs := make([]int, 500)
	_, err := Process(ctx, inputs, 3, func(ctx context.Context, x int) (int, error) {
		select {
		case <-time.After(10 * time.Millisecond):
			return x, nil
		case <-ctx.Done():
			return 0, ctx.Err()
		}
	})
	if !errors.Is(err, context.Canceled) {
		t.Fatalf("err = %v, want context.Canceled", err)
	}
}

func TestHiddenNoGoroutineLeak(t *testing.T) {
	before := runtime.NumGoroutine()
	for i := 0; i < 20; i++ {
		Process(context.Background(), []int{1, 2, 3, 4, 5, 6, 7, 8}, 4, func(ctx context.Context, x int) (int, error) {
			if x == 2 {
				return 0, errBoom
			}
			<-ctx.Done()
			return 0, ctx.Err()
		})
	}
	time.Sleep(50 * time.Millisecond)
	if after := runtime.NumGoroutine(); after > before+2 {
		t.Fatalf("goroutines grew from %d to %d; workers are leaking", before, after)
	}
}

func TestHiddenEmpty(t *testing.T) {
	got, err := Process(context.Background(), nil, 4, func(context.Context, int) (int, error) {
		t.Fatal("fn must not be called")
		return 0, nil
	})
	if err != nil || len(got) != 0 {
		t.Fatalf("got %v, %v", got, err)
	}
}

func TestHiddenMoreWorkersThanInputs(t *testing.T) {
	got, err := Process(context.Background(), []int{7, 8}, 50, func(_ context.Context, x int) (int, error) { return x + 1, nil })
	if err != nil || len(got) != 2 || got[0] != 8 || got[1] != 9 {
		t.Fatalf("got %v, %v", got, err)
	}
}
