package solution

import (
	"sync"
	"time"
)

type item struct {
	value   string
	expires time.Time
}

// TTLCache stores values that expire after a per-entry TTL. Safe for concurrent use.
type TTLCache struct {
	mu    sync.RWMutex
	now   func() time.Time
	items map[string]item
}

func NewTTLCache(now func() time.Time) *TTLCache {
	return &TTLCache{now: now, items: map[string]item{}}
}

func (c *TTLCache) Set(key, value string, ttl time.Duration) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.items[key] = item{value: value, expires: c.now().Add(ttl)}
}

func (c *TTLCache) Get(key string) (string, bool) {
	c.mu.RLock()
	defer c.mu.RUnlock()
	it, ok := c.items[key]
	if !ok || !c.now().Before(it.expires) {
		return "", false
	}
	return it.value, true
}

// Len returns the number of unexpired entries.
func (c *TTLCache) Len() int {
	c.mu.RLock()
	defer c.mu.RUnlock()
	now := c.now()
	n := 0
	for _, it := range c.items {
		if now.Before(it.expires) {
			n++
		}
	}
	return n
}

// Purge deletes expired entries and returns how many were removed.
func (c *TTLCache) Purge() int {
	c.mu.Lock()
	defer c.mu.Unlock()
	now := c.now()
	removed := 0
	for k, it := range c.items {
		if !now.Before(it.expires) {
			delete(c.items, k)
			removed++
		}
	}
	return removed
}
