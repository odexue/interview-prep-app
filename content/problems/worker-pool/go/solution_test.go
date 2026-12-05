package solution

import (
	"context"
	"reflect"
	"sync/atomic"
	"testing"
	"time"
)

func TestResultsInOrder(t *testing.T) {
	got, err := Process(context.Background(), []int{1, 2, 3, 4, 5}, 2, func(_ context.Context, x int) (int, error) {
		time.Sleep(time.Duration(6-x) * time.Millisecond)
		return x * x, nil
	})
	if err != nil || !reflect.DeepEqual(got, []int{1, 4, 9, 16, 25}) {
		t.Fatalf("got %v, %v", got, err)
	}
}

func TestRespectsLimit(t *testing.T) {
	var active, peak atomic.Int64
	inputs := make([]int, 40)
	_, err := Process(context.Background(), inputs, 4, func(_ context.Context, x int) (int, error) {
		n := active.Add(1)
		for {
			p := peak.Load()
			if n <= p || peak.CompareAndSwap(p, n) {
				break
			}
		}
		time.Sleep(5 * time.Millisecond)
		active.Add(-1)
		return x, nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if peak.Load() > 4 {
		t.Fatalf("peak concurrency %d exceeds limit 4", peak.Load())
	}
	if peak.Load() < 2 {
		t.Fatalf("peak concurrency %d; calls should run in parallel", peak.Load())
	}
}
