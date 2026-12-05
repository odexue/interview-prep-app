package solution

// Ring is a consistent hashing ring with virtual nodes.
type Ring struct {
	// TODO: add fields
}

func NewRing(replicas int) *Ring {
	// TODO: implement
	return &Ring{}
}

func (r *Ring) Add(node string) {
	// TODO: implement
}

func (r *Ring) Remove(node string) {
	// TODO: implement
}

// Get returns the node that owns key.
func (r *Ring) Get(key string) (string, bool) {
	// TODO: implement
	return "", false
}
