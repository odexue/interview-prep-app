package solution

import (
	"errors"
	"reflect"
	"testing"
)

func TestExample(t *testing.T) {
	got, err := DeployOrder(map[string][]string{
		"checkout":  {"payments", "inventory"},
		"payments":  {"auth"},
		"inventory": {},
	})
	want := []string{"auth", "inventory", "payments", "checkout"}
	if err != nil || !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, %v; want %v", got, err, want)
	}
}

func TestCycle(t *testing.T) {
	_, err := DeployOrder(map[string][]string{"a": {"b"}, "b": {"a"}})
	if !errors.Is(err, ErrCycle) {
		t.Fatalf("err = %v, want ErrCycle", err)
	}
}
