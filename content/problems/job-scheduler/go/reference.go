package solution

import (
	"container/heap"
	"fmt"
)

type Job struct {
	ID         string
	Priority   int
	MaxRetries int
}

type queued struct {
	job Job
	seq int64 // FIFO tie-breaker
}

type jobHeap []queued

func (h jobHeap) Len() int { return len(h) }
func (h jobHeap) Less(i, j int) bool {
	if h[i].job.Priority != h[j].job.Priority {
		return h[i].job.Priority > h[j].job.Priority
	}
	return h[i].seq < h[j].seq
}
func (h jobHeap) Swap(i, j int) { h[i], h[j] = h[j], h[i] }
func (h *jobHeap) Push(x any)   { *h = append(*h, x.(queued)) }
func (h *jobHeap) Pop() any {
	old := *h
	x := old[len(old)-1]
	*h = old[:len(old)-1]
	return x
}

// Scheduler is an in-memory priority job queue with retries.
type Scheduler struct {
	pending  jobHeap
	seq      int64
	state    map[string]string // pending | running | dead
	running  map[string]Job
	failures map[string]int
	dead     []string
}

func NewScheduler() *Scheduler {
	return &Scheduler{state: map[string]string{}, running: map[string]Job{}, failures: map[string]int{}}
}

func (s *Scheduler) enqueue(j Job) {
	s.seq++
	heap.Push(&s.pending, queued{j, s.seq})
	s.state[j.ID] = "pending"
}

func (s *Scheduler) Submit(j Job) error {
	if _, ok := s.state[j.ID]; ok {
		return fmt.Errorf("job %q already exists", j.ID)
	}
	s.enqueue(j)
	return nil
}

func (s *Scheduler) Next() (Job, bool) {
	if s.pending.Len() == 0 {
		return Job{}, false
	}
	q := heap.Pop(&s.pending).(queued)
	s.state[q.job.ID] = "running"
	s.running[q.job.ID] = q.job
	return q.job, true
}

func (s *Scheduler) Complete(id string) error {
	if s.state[id] != "running" {
		return fmt.Errorf("job %q is not running", id)
	}
	delete(s.running, id)
	delete(s.state, id)
	delete(s.failures, id)
	return nil
}

func (s *Scheduler) Fail(id string) error {
	if s.state[id] != "running" {
		return fmt.Errorf("job %q is not running", id)
	}
	j := s.running[id]
	delete(s.running, id)
	s.failures[id]++
	if s.failures[id] <= j.MaxRetries {
		s.enqueue(j)
		return nil
	}
	s.state[id] = "dead"
	s.dead = append(s.dead, id)
	return nil
}

func (s *Scheduler) DeadLetters() []string {
	return append([]string(nil), s.dead...)
}

func (s *Scheduler) Pending() int { return s.pending.Len() }
