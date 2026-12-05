package solution

import (
	"reflect"
	"testing"
)

func TestHiddenEmpty(t *testing.T) {
	if _, err := Percentile(nil, 50); err == nil {
		t.Fatal("expected an error for empty input")
	}
}

func TestHiddenInvalidP(t *testing.T) {
	for _, p := range []float64{0, -1, 100.5, 1000} {
		if _, err := Percentile([]float64{1, 2, 3}, p); err == nil {
			t.Errorf("expected an error for p=%v", p)
		}
	}
}

func TestHiddenSingleValue(t *testing.T) {
	for _, p := range []float64{0.1, 50, 100} {
		if got, err := Percentile([]float64{42}, p); err != nil || got != 42 {
			t.Errorf("p=%v: got %v, %v", p, got, err)
		}
	}
}

func TestHiddenNoMutation(t *testing.T) {
	in := []float64{5, 1, 4}
	Percentile(in, 50)
	if !reflect.DeepEqual(in, []float64{5, 1, 4}) {
		t.Fatalf("input modified: %v", in)
	}
}

func TestHiddenRankBoundaries(t *testing.T) {
	values := make([]float64, 100)
	for i := range values {
		values[i] = float64(i + 1)
	}
	cases := map[float64]float64{99: 99, 99.5: 100, 1: 1, 0.5: 1, 95: 95}
	for p, want := range cases {
		if got, err := Percentile(values, p); err != nil || got != want {
			t.Errorf("p=%v: got %v, %v; want %v", p, got, err, want)
		}
	}
}
