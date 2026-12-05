package solution

import "testing"

func TestCachesSuccess(t *testing.T) {
	s := NewStore()
	calls := 0
	charge := func() (string, error) { calls++; return "charge_123", nil }
	a, err1 := s.Do("key-1", charge)
	b, err2 := s.Do("key-1", charge)
	if err1 != nil || err2 != nil || a != "charge_123" || b != "charge_123" {
		t.Fatalf("got %q/%v and %q/%v", a, err1, b, err2)
	}
	if calls != 1 {
		t.Fatalf("fn ran %d times, want 1", calls)
	}
}

func TestDifferentKeys(t *testing.T) {
	s := NewStore()
	a, _ := s.Do("a", func() (string, error) { return "A", nil })
	b, _ := s.Do("b", func() (string, error) { return "B", nil })
	if a != "A" || b != "B" {
		t.Fatalf("got %q %q", a, b)
	}
}
