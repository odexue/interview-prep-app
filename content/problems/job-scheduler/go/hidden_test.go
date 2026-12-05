package solution

import (
	"fmt"
	"reflect"
	"testing"
)

func drain(s *Scheduler) []string {
	var out []string
	for {
		j, ok := s.Next()
		if !ok {
			return out
		}
		out = append(out, j.ID)
		s.Complete(j.ID)
	}
}

func TestHiddenFIFOWithinPriority(t *testing.T) {
	s := NewScheduler()
	for _, id := range []string{"a", "b", "c", "d"} {
		s.Submit(Job{ID: id, Priority: 3})
	}
	if got := drain(s); !reflect.DeepEqual(got, []string{"a", "b", "c", "d"}) {
		t.Fatalf("got %v, want FIFO order", got)
	}
}

func TestHiddenRetryGoesToBack(t *testing.T) {
	s := NewScheduler()
	s.Submit(Job{ID: "a", Priority: 1, MaxRetries: 3})
	s.Submit(Job{ID: "b", Priority: 1})
	s.Submit(Job{ID: "c", Priority: 1})
	j, _ := s.Next()
	s.Fail(j.ID)
	if got := drain(s); !reflect.DeepEqual(got, []string{"b", "c", "a"}) {
		t.Fatalf("got %v; a retried job goes to the back of its priority", got)
	}
}

func TestHiddenExactRetryCount(t *testing.T) {
	s := NewScheduler()
	s.Submit(Job{ID: "x", Priority: 1, MaxRetries: 2})
	runs := 0
	for {
		j, ok := s.Next()
		if !ok {
			break
		}
		runs++
		s.Fail(j.ID)
	}
	if runs != 3 {
		t.Fatalf("job ran %d times; MaxRetries=2 means 3 runs", runs)
	}
}

func TestHiddenZeroRetries(t *testing.T) {
	s := NewScheduler()
	s.Submit(Job{ID: "once", Priority: 1})
	j, _ := s.Next()
	s.Fail(j.ID)
	if s.Pending() != 0 || len(s.DeadLetters()) != 1 {
		t.Fatal("MaxRetries=0 means a single failure dead-letters the job")
	}
}

func TestHiddenErrors(t *testing.T) {
	s := NewScheduler()
	if err := s.Submit(Job{ID: "a"}); err != nil {
		t.Fatal(err)
	}
	if err := s.Submit(Job{ID: "a"}); err == nil {
		t.Fatal("duplicate pending ID should error")
	}
	if err := s.Complete("a"); err == nil {
		t.Fatal("completing a pending job should error")
	}
	if err := s.Fail("nope"); err == nil {
		t.Fatal("failing an unknown job should error")
	}
	j, _ := s.Next()
	if err := s.Submit(Job{ID: j.ID}); err == nil {
		t.Fatal("duplicate running ID should error")
	}
	s.Fail(j.ID)
	if err := s.Submit(Job{ID: j.ID}); err == nil {
		t.Fatal("duplicate dead ID should error")
	}
	if err := s.Complete(j.ID); err == nil {
		t.Fatal("completing a dead job should error")
	}
}

func TestHiddenDeadLetterOrderAndCopy(t *testing.T) {
	s := NewScheduler()
	s.Submit(Job{ID: "first", Priority: 2})
	s.Submit(Job{ID: "second", Priority: 1})
	for i := 0; i < 2; i++ {
		j, _ := s.Next()
		s.Fail(j.ID)
	}
	dl := s.DeadLetters()
	if !reflect.DeepEqual(dl, []string{"first", "second"}) {
		t.Fatalf("dead letters = %v", dl)
	}
	dl[0] = "mutated"
	if s.DeadLetters()[0] != "first" {
		t.Fatal("DeadLetters should return a copy")
	}
}

func TestHiddenLarge(t *testing.T) {
	s := NewScheduler()
	for i := 0; i < 100000; i++ {
		s.Submit(Job{ID: fmt.Sprint(i), Priority: i % 10})
	}
	prev := 10
	count := 0
	for {
		j, ok := s.Next()
		if !ok {
			break
		}
		if j.Priority > prev {
			t.Fatal("priority order violated")
		}
		prev = j.Priority
		count++
		s.Complete(j.ID)
	}
	if count != 100000 {
		t.Fatalf("drained %d jobs", count)
	}
}
