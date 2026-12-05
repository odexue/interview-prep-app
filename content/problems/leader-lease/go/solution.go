package solution

import (
	"errors"
	"time"
)

// LeaseManager grants a single leader lease with fencing tokens.
type LeaseManager struct {
	// TODO: add fields
}

func NewLeaseManager(ttl time.Duration, now func() time.Time) *LeaseManager {
	// TODO: implement
	return &LeaseManager{}
}

func (m *LeaseManager) Acquire(node string) (int64, bool) {
	// TODO: implement
	return 0, false
}

func (m *LeaseManager) Renew(node string, token int64) bool {
	// TODO: implement
	return false
}

func (m *LeaseManager) Release(node string, token int64) bool {
	// TODO: implement
	return false
}

func (m *LeaseManager) Holder() (string, bool) {
	// TODO: implement
	return "", false
}

var ErrStaleToken = errors.New("stale fencing token")

// Store is shared storage that rejects writes with stale fencing tokens.
type Store struct {
	// TODO: add fields
}

func NewStore() *Store {
	// TODO: implement
	return &Store{}
}

func (s *Store) Write(token int64, key, value string) error {
	// TODO: implement
	return nil
}

func (s *Store) Get(key string) (string, bool) {
	// TODO: implement
	return "", false
}
