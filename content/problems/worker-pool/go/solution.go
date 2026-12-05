package solution

import "context"

// Process applies fn to every input with at most workers concurrent calls,
// returning results in input order. The first error cancels the rest.
func Process(ctx context.Context, inputs []int, workers int,
	fn func(ctx context.Context, x int) (int, error)) ([]int, error) {
	// TODO: implement (this sequential version ignores the limits)
	out := make([]int, len(inputs))
	for i, x := range inputs {
		v, err := fn(ctx, x)
		if err != nil {
			return nil, err
		}
		out[i] = v
	}
	return out, nil
}
