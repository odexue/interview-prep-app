package solution

import (
	"reflect"
	"testing"
)

func TestExample(t *testing.T) {
	in := []string{"1.0.0", "1.0.0-rc.1", "1.0.0-alpha", "0.9.12", "1.0.0-alpha.1", "1.0.0-beta.11", "1.0.0-beta.2"}
	want := []string{"0.9.12", "1.0.0-alpha", "1.0.0-alpha.1", "1.0.0-beta.2", "1.0.0-beta.11", "1.0.0-rc.1", "1.0.0"}
	got, err := SortVersions(in)
	if err != nil || !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, %v\nwant %v", got, err, want)
	}
}

func TestNumericCoreComparison(t *testing.T) {
	got, err := SortVersions([]string{"1.10.0", "1.2.0", "1.9.9"})
	if err != nil || !reflect.DeepEqual(got, []string{"1.2.0", "1.9.9", "1.10.0"}) {
		t.Fatalf("got %v, %v", got, err)
	}
}
