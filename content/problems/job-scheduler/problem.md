# Job scheduler with priorities and retries

Build the in-memory core of a CI job queue.

- `Submit(job)` adds a pending job. A job ID that's already known (pending, running or dead) is an error.
- `Next()` returns the pending job with the **highest priority**, FIFO among equal priorities, and marks it running. It returns false/`None` if nothing is pending.
- `Complete(id)` finishes a running job, which is then forgotten.
- `Fail(id)` records a failed run of a running job. If the job has failed **fewer than or equal to** `MaxRetries` times so far, it goes back to pending at the **back** of its priority's queue. Otherwise it moves to the dead-letter list.
  - Example: `MaxRetries = 2` allows 3 runs in total.
- `Complete` or `Fail` on a job that isn't running is an error.
- `DeadLetters()` returns dead job IDs in the order they died. `Pending()` returns the number of pending jobs.
- `Next` should be O(log n).

**Go**

```go
type Job struct {
	ID         string
	Priority   int
	MaxRetries int
}
func NewScheduler() *Scheduler
func (s *Scheduler) Submit(j Job) error
func (s *Scheduler) Next() (Job, bool)
func (s *Scheduler) Complete(id string) error
func (s *Scheduler) Fail(id string) error
func (s *Scheduler) DeadLetters() []string
func (s *Scheduler) Pending() int
```

**Python** (errors raise `ValueError`)

```python
@dataclass
class Job:
    id: str
    priority: int
    max_retries: int

class Scheduler:
    def submit(self, job: Job) -> None: ...
    def next(self) -> Job | None: ...
    def complete(self, job_id: str) -> None: ...
    def fail(self, job_id: str) -> None: ...
    def dead_letters(self) -> list[str]: ...
    def pending(self) -> int: ...
```

## Follow-ups

- A runner crashes mid-job and never calls `Complete` or `Fail`. How do you detect it?
- How do you stop low-priority jobs from starving?
