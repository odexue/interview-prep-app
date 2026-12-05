package solution

// Store runs each idempotency key's operation once and remembers successes.
type Store struct {
	// TODO: add fields
}

func NewStore() *Store {
	// TODO: implement
	return &Store{}
}

func (s *Store) Do(key string, fn func() (string, error)) (string, error) {
	// TODO: implement
	return fn()
}
