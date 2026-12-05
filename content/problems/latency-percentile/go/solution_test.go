package solution

import "testing"

func TestExamples(t *testing.T) {
	values := []float64{15, 20, 35, 40, 50}
	cases := []struct {
		p    float64
		want float64
	}{{30, 20}, {100, 50}, {50, 35}}
	for _, c := range cases {
		got, err := Percentile(values, c.p)
		if err != nil || got != c.want {
			t.Errorf("Percentile(%v, %v) = %v, %v; want %v", values, c.p, got, err, c.want)
		}
	}
}

func TestUnsortedInput(t *testing.T) {
	got, err := Percentile([]float64{3, 1, 2}, 50)
	if err != nil || got != 2 {
		t.Fatalf("got %v, %v; want 2", got, err)
	}
}
