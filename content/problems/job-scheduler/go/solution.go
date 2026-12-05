package solution

type Job struct {
	ID         string
	Priority   int
	MaxRetries int
}

// Scheduler is an in-memory priority job queue with retries.
type Scheduler struct {
	// TODO: add fields
}

func NewScheduler() *Scheduler {
	// TODO: implement
	return &Scheduler{}
}

func (s *Scheduler) Submit(j Job) error {
	// TODO: implement
	return nil
}

func (s *Scheduler) Next() (Job, bool) {
	// TODO: implement
	return Job{}, false
}

func (s *Scheduler) Complete(id string) error {
	// TODO: implement
	return nil
}

func (s *Scheduler) Fail(id string) error {
	// TODO: implement
	return nil
}

func (s *Scheduler) DeadLetters() []string {
	// TODO: implement
	return nil
}

func (s *Scheduler) Pending() int {
	// TODO: implement
	return 0
}
