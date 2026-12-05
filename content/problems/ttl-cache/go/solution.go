package solution

import "time"

// TTLCache stores values that expire after a per-entry TTL. Safe for concurrent use.
type TTLCache struct {
	// TODO: add fields
}

func NewTTLCache(now func() time.Time) *TTLCache {
	// TODO: implement
	return &TTLCache{}
}

func (c *TTLCache) Set(key, value string, ttl time.Duration) {
	// TODO: implement
}

func (c *TTLCache) Get(key string) (string, bool) {
	// TODO: implement
	return "", false
}

// Len returns the number of unexpired entries.
func (c *TTLCache) Len() int {
	// TODO: implement
	return 0
}

// Purge deletes expired entries and returns how many were removed.
func (c *TTLCache) Purge() int {
	// TODO: implement
	return 0
}
