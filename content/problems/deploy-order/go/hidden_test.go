package solution

import (
	"errors"
	"fmt"
	"reflect"
	"testing"
)

func TestHiddenAlphabeticalTies(t *testing.T) {
	got, err := DeployOrder(map[string][]string{"zeta": {}, "alpha": {}, "mid": {"alpha"}, "beta": {}})
	want := []string{"alpha", "beta", "mid", "zeta"}
	if err != nil || !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, want %v", got, want)
	}
}

func TestHiddenDependencyOnlyServices(t *testing.T) {
	got, err := DeployOrder(map[string][]string{"api": {"db", "cache"}})
	want := []string{"cache", "db", "api"}
	if err != nil || !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, want %v", got, want)
	}
}

func TestHiddenSelfDependency(t *testing.T) {
	if _, err := DeployOrder(map[string][]string{"a": {"a"}}); !errors.Is(err, ErrCycle) {
		t.Fatalf("err = %v, want ErrCycle", err)
	}
}

func TestHiddenPartialCycle(t *testing.T) {
	_, err := DeployOrder(map[string][]string{"ok": {}, "x": {"y"}, "y": {"z"}, "z": {"x"}, "w": {"ok"}})
	if !errors.Is(err, ErrCycle) {
		t.Fatalf("err = %v, want ErrCycle", err)
	}
}

func TestHiddenDuplicateDeps(t *testing.T) {
	got, err := DeployOrder(map[string][]string{"a": {"b", "b"}, "b": {}})
	if err != nil || !reflect.DeepEqual(got, []string{"b", "a"}) {
		t.Fatalf("got %v, %v; want [b a]", got, err)
	}
}

func TestHiddenLargeChain(t *testing.T) {
	deps := map[string][]string{}
	for i := 1; i < 20000; i++ {
		deps[fmt.Sprintf("s%05d", i)] = []string{fmt.Sprintf("s%05d", i-1)}
	}
	got, err := DeployOrder(deps)
	if err != nil || len(got) != 20000 || got[0] != "s00000" || got[19999] != "s19999" {
		t.Fatalf("unexpected result for a 20,000-service chain (err=%v, len=%d)", err, len(got))
	}
}

func TestHiddenEmpty(t *testing.T) {
	got, err := DeployOrder(map[string][]string{})
	if err != nil || len(got) != 0 {
		t.Fatalf("got %v, %v; want empty", got, err)
	}
}
