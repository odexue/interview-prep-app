package solution

import (
	"reflect"
	"testing"
)

func TestHiddenNumericBeforeAlpha(t *testing.T) {
	got, _ := SortVersions([]string{"1.0.0-alpha.beta", "1.0.0-alpha.1", "1.0.0-1", "1.0.0-alpha"})
	want := []string{"1.0.0-1", "1.0.0-alpha", "1.0.0-alpha.1", "1.0.0-alpha.beta"}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, want %v", got, want)
	}
}

func TestHiddenBuildIgnoredStable(t *testing.T) {
	in := []string{"1.0.0+build.2", "v1.0.0", "1.0.0+build.1", "0.1.0"}
	got, err := SortVersions(in)
	want := []string{"0.1.0", "1.0.0+build.2", "v1.0.0", "1.0.0+build.1"}
	if err != nil || !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, %v; want %v", got, err, want)
	}
}

func TestHiddenLargeNumbers(t *testing.T) {
	got, _ := SortVersions([]string{"1.0.0-rc.10", "1.0.0-rc.9", "10.0.0", "9.99.999"})
	want := []string{"1.0.0-rc.9", "1.0.0-rc.10", "9.99.999", "10.0.0"}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, want %v", got, want)
	}
}

func TestHiddenInvalid(t *testing.T) {
	for _, bad := range []string{"1.0", "01.0.0", "1.0.0-", "1.0.0-alpha..1", "1.0.0-01", "1.0.0+", "a.b.c", "1.0.0 ", "", "vv1.0.0"} {
		if _, err := SortVersions([]string{"1.0.0", bad}); err == nil {
			t.Errorf("expected an error for %q", bad)
		}
	}
}

func TestHiddenValidEdgeCases(t *testing.T) {
	in := []string{"0.0.0", "1.0.0-0.3.7", "1.0.0-x.7.z.92", "1.0.0-x-y-z.--", "1.0.0-alpha+001"}
	if _, err := SortVersions(in); err != nil {
		t.Fatalf("valid versions rejected: %v", err)
	}
}
