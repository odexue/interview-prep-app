package solution

import (
	"errors"
	"sync"
	"time"
)

var ErrOpen = errors.New("circuit open")

// Breaker is a circuit breaker. Safe for concurrent use.
type Breaker struct {
	mu        sync.Mutex
	threshold int
	timeout   time.Duration
	now       func() time.Time

	failures int
	open     bool
	openedAt time.Time
	trial    bool // a half-open trial call is in flight
}

func NewBreaker(failureThreshold int, openTimeout time.Duration, now func() time.Time) *Breaker {
	return &Breaker{threshold: failureThreshold, timeout: openTimeout, now: now}
}

func (b *Breaker) stateLocked() string {
	if !b.open {
		return "closed"
	}
	if b.now().Sub(b.openedAt) >= b.timeout {
		return "half-open"
	}
	return "open"
}

// Call runs fn unless the breaker is open.
func (b *Breaker) Call(fn func() error) error {
	b.mu.Lock()
	isTrial := false
	switch b.stateLocked() {
	case "open":
		b.mu.Unlock()
		return ErrOpen
	case "half-open":
		if b.trial {
			b.mu.Unlock()
			return ErrOpen
		}
		b.trial = true
		isTrial = true
	}
	b.mu.Unlock()

	err := fn()

	b.mu.Lock()
	defer b.mu.Unlock()
	if isTrial {
		b.trial = false
	}
	if err == nil {
		b.failures = 0
		b.open = false
		return nil
	}
	if isTrial {
		b.openedAt = b.now()
		return err
	}
	if !b.open {
		b.failures++
		if b.failures >= b.threshold {
			b.open = true
			b.openedAt = b.now()
		}
	}
	return err
}

// State returns "closed", "open" or "half-open".
func (b *Breaker) State() string {
	b.mu.Lock()
	defer b.mu.Unlock()
	return b.stateLocked()
}
