package solution

import (
	"hash/crc32"
	"sort"
	"strconv"
)

type vnode struct {
	hash uint32
	node string
}

// Ring is a consistent hashing ring with virtual nodes.
type Ring struct {
	replicas int
	nodes    map[string]bool
	ring     []vnode // sorted by (hash, node)
}

func NewRing(replicas int) *Ring {
	return &Ring{replicas: replicas, nodes: map[string]bool{}}
}

func (r *Ring) Add(node string) {
	if r.nodes[node] {
		return
	}
	r.nodes[node] = true
	for i := 0; i < r.replicas; i++ {
		r.ring = append(r.ring, vnode{crc32.ChecksumIEEE([]byte(node + "#" + strconv.Itoa(i))), node})
	}
	sort.Slice(r.ring, func(i, j int) bool {
		if r.ring[i].hash != r.ring[j].hash {
			return r.ring[i].hash < r.ring[j].hash
		}
		return r.ring[i].node < r.ring[j].node
	})
}

func (r *Ring) Remove(node string) {
	if !r.nodes[node] {
		return
	}
	delete(r.nodes, node)
	kept := r.ring[:0]
	for _, v := range r.ring {
		if v.node != node {
			kept = append(kept, v)
		}
	}
	r.ring = kept
}

// Get returns the node that owns key.
func (r *Ring) Get(key string) (string, bool) {
	if len(r.ring) == 0 {
		return "", false
	}
	h := crc32.ChecksumIEEE([]byte(key))
	i := sort.Search(len(r.ring), func(i int) bool { return r.ring[i].hash >= h })
	if i == len(r.ring) {
		i = 0
	}
	return r.ring[i].node, true
}
