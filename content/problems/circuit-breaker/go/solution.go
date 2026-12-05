package solution

import (
	"errors"
	"time"
)

var ErrOpen = errors.New("circuit open")

// Breaker is a circuit breaker. Safe for concurrent use.
type Breaker struct {
	// TODO: add fields
}

func NewBreaker(failureThreshold int, openTimeout time.Duration, now func() time.Time) *Breaker {
	// TODO: implement
	return &Breaker{}
}

// Call runs fn unless the breaker is open.
func (b *Breaker) Call(fn func() error) error {
	// TODO: implement
	return fn()
}

// State returns "closed", "open" or "half-open".
func (b *Breaker) State() string {
	// TODO: implement
	return "closed"
}
