package solution

import "errors"

var ErrCycle = errors.New("dependency cycle")

// DeployOrder returns services ordered so each comes after its dependencies,
// picking the alphabetically smallest ready service first.
func DeployOrder(deps map[string][]string) ([]string, error) {
	// TODO: implement
	return nil, nil
}
