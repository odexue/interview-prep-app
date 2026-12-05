package solution

import (
	"errors"
	"sync"
	"time"
)

// LeaseManager grants a single leader lease with fencing tokens.
type LeaseManager struct {
	mu      sync.Mutex
	ttl     time.Duration
	now     func() time.Time
	holder  string
	token   int64
	expires time.Time
	issued  int64
}

func NewLeaseManager(ttl time.Duration, now func() time.Time) *LeaseManager {
	return &LeaseManager{ttl: ttl, now: now}
}

func (m *LeaseManager) validLocked(t time.Time) bool {
	return m.holder != "" && t.Before(m.expires)
}

func (m *LeaseManager) Acquire(node string) (int64, bool) {
	m.mu.Lock()
	defer m.mu.Unlock()
	t := m.now()
	if m.validLocked(t) {
		if m.holder != node {
			return 0, false
		}
		m.expires = t.Add(m.ttl)
		return m.token, true
	}
	m.issued++
	m.holder, m.token, m.expires = node, m.issued, t.Add(m.ttl)
	return m.token, true
}

func (m *LeaseManager) Renew(node string, token int64) bool {
	m.mu.Lock()
	defer m.mu.Unlock()
	t := m.now()
	if !m.validLocked(t) || m.holder != node || m.token != token {
		return false
	}
	m.expires = t.Add(m.ttl)
	return true
}

func (m *LeaseManager) Release(node string, token int64) bool {
	m.mu.Lock()
	defer m.mu.Unlock()
	if !m.validLocked(m.now()) || m.holder != node || m.token != token {
		return false
	}
	m.holder = ""
	return true
}

func (m *LeaseManager) Holder() (string, bool) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if !m.validLocked(m.now()) {
		return "", false
	}
	return m.holder, true
}

var ErrStaleToken = errors.New("stale fencing token")

// Store is shared storage that rejects writes with stale fencing tokens.
type Store struct {
	mu      sync.Mutex
	highest int64
	data    map[string]string
}

func NewStore() *Store { return &Store{data: map[string]string{}} }

func (s *Store) Write(token int64, key, value string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if token < s.highest {
		return ErrStaleToken
	}
	s.highest = token
	s.data[key] = value
	return nil
}

func (s *Store) Get(key string) (string, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	v, ok := s.data[key]
	return v, ok
}
