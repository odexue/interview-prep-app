package solution

import "sync"

type call struct {
	done   chan struct{}
	result string
	err    error
}

// Store runs each idempotency key's operation once and remembers successes.
type Store struct {
	mu       sync.Mutex
	inflight map[string]*call
	results  map[string]string
}

func NewStore() *Store {
	return &Store{inflight: map[string]*call{}, results: map[string]string{}}
}

func (s *Store) Do(key string, fn func() (string, error)) (string, error) {
	s.mu.Lock()
	if r, ok := s.results[key]; ok {
		s.mu.Unlock()
		return r, nil
	}
	if c, ok := s.inflight[key]; ok {
		s.mu.Unlock()
		<-c.done
		return c.result, c.err
	}
	c := &call{done: make(chan struct{})}
	s.inflight[key] = c
	s.mu.Unlock()

	c.result, c.err = fn()

	s.mu.Lock()
	delete(s.inflight, key)
	if c.err == nil {
		s.results[key] = c.result
	}
	s.mu.Unlock()
	close(c.done)
	return c.result, c.err
}
