package solution

import (
	"reflect"
	"testing"
)

func TestPriorityOrder(t *testing.T) {
	s := NewScheduler()
	s.Submit(Job{ID: "lint", Priority: 1})
	s.Submit(Job{ID: "deploy", Priority: 10})
	s.Submit(Job{ID: "test", Priority: 5})
	var got []string
	for {
		j, ok := s.Next()
		if !ok {
			break
		}
		got = append(got, j.ID)
	}
	if !reflect.DeepEqual(got, []string{"deploy", "test", "lint"}) {
		t.Fatalf("got %v", got)
	}
}

func TestRetryThenDeadLetter(t *testing.T) {
	s := NewScheduler()
	s.Submit(Job{ID: "flaky", Priority: 1, MaxRetries: 1})
	j, _ := s.Next()
	s.Fail(j.ID) // 1st failure: retry
	j, ok := s.Next()
	if !ok || j.ID != "flaky" {
		t.Fatal("job should be retried once")
	}
	s.Fail(j.ID) // 2nd failure: dead
	if _, ok := s.Next(); ok {
		t.Fatal("job should not be retried again")
	}
	if !reflect.DeepEqual(s.DeadLetters(), []string{"flaky"}) {
		t.Fatalf("dead letters = %v", s.DeadLetters())
	}
}
