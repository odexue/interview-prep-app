import json, re, sys, os
OUT = sys.argv[1]

# Each diff marks planted-issue lines with a trailing "  #!<id>" marker,
# which is stripped; the marker's line number (1-based) is recorded.
reviews = [
 dict(id="deploy-webhook", title="Add deploy webhook handler", language="go",
  description="Adds an HTTP handler that the CI system calls when a build finishes. It records the deploy and notifies the release service.",
  issues={"secret-log": ("critical", "Logs the full Authorization header (a bearer token) on every request."),
          "no-timeout": ("major", "Outbound call to the release service uses http.Get with the default client, which has no timeout, so a slow dependency hangs handler goroutines forever."),
          "body-unbounded": ("major", "Reads the request body with no size limit (io.ReadAll on r.Body), so a huge payload can exhaust memory."),
          "non-idempotent": ("major", "CI retries webhooks; the handler inserts a new deploy row on every delivery with no idempotency check on build ID, creating duplicates."),
          "resp-leak": ("minor", "The response body from the release service is never closed, leaking connections.")},
  diff='''diff --git a/internal/deploy/webhook.go b/internal/deploy/webhook.go
new file mode 100644
--- /dev/null
+++ b/internal/deploy/webhook.go
@@ -0,0 +1,52 @@
+package deploy
+
+import (
+	"encoding/json"
+	"io"
+	"log"
+	"net/http"
+)
+
+type BuildEvent struct {
+	BuildID string `json:"build_id"`
+	Service string `json:"service"`
+	Commit  string `json:"commit"`
+	Status  string `json:"status"`
+}
+
+type Handler struct {
+	DB         *DB
+	ReleaseURL string
+}
+
+func (h *Handler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
+	log.Printf("webhook from %s auth=%s", r.RemoteAddr, r.Header.Get("Authorization"))  #!secret-log
+	if !h.authorized(r) {
+		http.Error(w, "unauthorized", http.StatusUnauthorized)
+		return
+	}
+
+	body, err := io.ReadAll(r.Body)  #!body-unbounded
+	if err != nil {
+		http.Error(w, "bad body", http.StatusBadRequest)
+		return
+	}
+	var ev BuildEvent
+	if err := json.Unmarshal(body, &ev); err != nil {
+		http.Error(w, "bad json", http.StatusBadRequest)
+		return
+	}
+	if ev.Status != "success" {
+		w.WriteHeader(http.StatusNoContent)
+		return
+	}
+
+	if err := h.DB.InsertDeploy(ev.Service, ev.Commit, ev.BuildID); err != nil {  #!non-idempotent
+		http.Error(w, "db error", http.StatusInternalServerError)
+		return
+	}
+	resp, err := http.Get(h.ReleaseURL + "/notify?service=" + ev.Service)  #!no-timeout
+	if err != nil {
+		log.Printf("notify failed: %v", err)
+	}
+	_ = resp  #!resp-leak
+	w.WriteHeader(http.StatusAccepted)
+}
'''),
 dict(id="metrics-cache", title="Cache service metadata in memory", language="go",
  description="Adds an in-process cache for service metadata so the platform API stops querying the catalog on every request. A background goroutine refreshes entries.",
  issues={"data-race": ("critical", "The map is read in Get and written by the refresh goroutine with no mutex, which is a data race (and concurrent map writes can crash the process)."),
          "goroutine-leak": ("major", "The refresh goroutine loops forever with no way to stop it (no context or stop channel), so every NewCache call leaks a goroutine and its ticker."),
          "ignored-error": ("major", "Errors from the catalog fetch are ignored and the entry is overwritten with an empty value, so a catalog outage blanks the cache."),
          "thundering-herd": ("minor", "On a miss every concurrent caller fetches from the catalog at once; there's no single-flight, so a cold start stampedes the catalog.")},
  diff='''diff --git a/internal/catalog/cache.go b/internal/catalog/cache.go
new file mode 100644
--- /dev/null
+++ b/internal/catalog/cache.go
@@ -0,0 +1,44 @@
+package catalog
+
+import "time"
+
+type Metadata struct {
+	Owner string
+	Tier  int
+}
+
+type Cache struct {
+	client  *Client
+	entries map[string]Metadata
+}
+
+func NewCache(client *Client) *Cache {
+	c := &Cache{client: client, entries: map[string]Metadata{}}
+	go c.refreshLoop()  #!goroutine-leak
+	return c
+}
+
+func (c *Cache) Get(name string) (Metadata, error) {
+	if m, ok := c.entries[name]; ok {  #!data-race
+		return m, nil
+	}
+	m, err := c.client.Fetch(name)  #!thundering-herd
+	if err != nil {
+		return Metadata{}, err
+	}
+	c.entries[name] = m
+	return m, nil
+}
+
+func (c *Cache) refreshLoop() {
+	ticker := time.NewTicker(30 * time.Second)
+	for range ticker.C {
+		for name := range c.entries {
+			m, _ := c.client.Fetch(name)  #!ignored-error
+			c.entries[name] = m
+		}
+	}
+}
'''),
 dict(id="retry-client", title="Add retries to the inventory client", language="python",
  description="Wraps calls to the inventory service with retries so transient failures stop paging the on-call.",
  issues={"unbounded-retry": ("critical", "The while True loop retries forever with no max attempts or deadline, so an outage turns into infinite retries."),
          "no-backoff": ("major", "Retries use a fixed 0.1s sleep with no exponential backoff or jitter, so every client retries in lockstep and amplifies load during an outage (retry storm)."),
          "retries-4xx": ("major", "All exceptions are retried, including 4xx client errors like 400/404 that will never succeed."),
          "non-idempotent-post": ("major", "reserve() is a POST that creates a reservation; retrying it after a timeout can double-reserve because there's no idempotency key."),
          "no-timeout": ("minor", "requests calls have no timeout, so a hung connection blocks forever and the retry never triggers.")},
  diff='''diff --git a/inventory/client.py b/inventory/client.py
--- a/inventory/client.py
+++ b/inventory/client.py
@@ -1,20 +1,38 @@
 import time
 
 import requests
 
 
 class InventoryClient:
     def __init__(self, base_url: str):
         self.base_url = base_url
 
+    def _with_retries(self, fn):
+        while True:  #!unbounded-retry
+            try:
+                resp = fn()
+                resp.raise_for_status()
+                return resp.json()
+            except Exception:  #!retries-4xx
+                time.sleep(0.1)  #!no-backoff
+
     def get_stock(self, sku: str) -> int:
-        resp = requests.get(f"{self.base_url}/stock/{sku}")
-        resp.raise_for_status()
-        return resp.json()["count"]
+        data = self._with_retries(lambda: requests.get(f"{self.base_url}/stock/{sku}"))  #!no-timeout
+        return data["count"]
 
     def reserve(self, sku: str, qty: int) -> str:
-        resp = requests.post(f"{self.base_url}/reservations", json={"sku": sku, "qty": qty})
-        resp.raise_for_status()
-        return resp.json()["id"]
+        data = self._with_retries(  #!non-idempotent-post
+            lambda: requests.post(f"{self.base_url}/reservations", json={"sku": sku, "qty": qty})
+        )
+        return data["id"]
'''),
 dict(id="cleanup-job", title="Nightly cleanup of stale preview environments", language="python",
  description="Adds a cron job that deletes preview environments whose pull requests closed more than 3 days ago.",
  issues={"wrong-comparison": ("critical", "The age check is inverted: it deletes environments closed LESS than 3 days ago (closed_at > cutoff), including ones just closed."),
          "no-dry-run": ("major", "Destructive bulk deletion with no dry-run mode, no cap on how many environments are deleted per run, and no confirmation, so a bug wipes everything."),
          "open-prs": ("critical", "Environments with closed_at = None (PR still open) are treated as closed because None falls through to the delete branch via `not env.closed_at or ...`."),
          "swallow-errors": ("minor", "Exceptions from delete are swallowed with a bare except/pass and the job still reports success, hiding partial failures."),
          "n-plus-one": ("minor", "Fetches each environment's PR individually inside the loop (N+1 API calls), which hits rate limits with many environments.")},
  diff='''diff --git a/jobs/cleanup_previews.py b/jobs/cleanup_previews.py
new file mode 100644
--- /dev/null
+++ b/jobs/cleanup_previews.py
@@ -0,0 +1,31 @@
+import datetime as dt
+import logging
+
+from platform_sdk import github, previews
+
+log = logging.getLogger(__name__)
+MAX_AGE = dt.timedelta(days=3)
+
+
+def run() -> None:
+    cutoff = dt.datetime.now(dt.timezone.utc) - MAX_AGE
+    deleted = 0
+    for env in previews.list_all():
+        pr = github.get_pull_request(env.repo, env.pr_number)  #!n-plus-one
+        env.closed_at = pr.closed_at
+        if not env.closed_at or env.closed_at > cutoff:  #!wrong-comparison,open-prs
+            try:
+                previews.delete(env.id)  #!no-dry-run
+                deleted += 1
+            except Exception:  #!swallow-errors
+                pass
+    log.info("cleanup finished, deleted %d environments", deleted)
+
+
+if __name__ == "__main__":
+    run()
'''),
 dict(id="tenant-quota", title="Per-tenant namespace quota admission check", language="go",
  description="Adds a check to the platform's admission service that rejects pods when a tenant namespace would exceed its CPU quota.",
  issues={"toctou": ("major", "Check-then-act race: usage is read, compared, and the pod admitted without any reservation or lock, so concurrent admissions can all pass and exceed the quota."),
          "fail-open": ("critical", "If fetching the quota fails, the error is logged and the pod is admitted (fail-open) for every tenant, silently disabling the guardrail during outages."),
          "int-overflow": ("minor", "Millicores are summed into an int32, which overflows for large namespaces (int32 max is about 2.1M millicores)."),
          "limits-not-requests": ("major", "Quota is compared against container limits, but the scheduler and ResourceQuota account CPU by requests; pods without limits are counted as zero.")},
  diff='''diff --git a/admission/quota.go b/admission/quota.go
new file mode 100644
--- /dev/null
+++ b/admission/quota.go
@@ -0,0 +1,39 @@
+package admission
+
+import (
+	"context"
+	"log"
+
+	corev1 "k8s.io/api/core/v1"
+)
+
+type QuotaChecker struct {
+	store QuotaStore
+}
+
+func (q *QuotaChecker) Admit(ctx context.Context, pod *corev1.Pod) (bool, string) {
+	quota, err := q.store.QuotaMillicores(ctx, pod.Namespace)
+	if err != nil {
+		log.Printf("quota lookup failed for %s: %v", pod.Namespace, err)
+		return true, ""  #!fail-open
+	}
+	used, err := q.store.UsedMillicores(ctx, pod.Namespace)
+	if err != nil {
+		return false, "could not read usage"
+	}
+	var requested int32  #!int-overflow
+	for _, c := range pod.Spec.Containers {
+		requested += int32(c.Resources.Limits.Cpu().MilliValue())  #!limits-not-requests
+	}
+	if int64(used)+int64(requested) > quota {  #!toctou
+		return false, "namespace CPU quota exceeded"
+	}
+	return true, ""
+}
'''),
 dict(id="log-shipper", title="Batch log shipping to the observability pipeline", language="python",
  description="Changes the log shipper agent to buffer lines and send them in batches to cut request volume.",
  issues={"unbounded-buffer": ("critical", "The buffer grows without limit when the collector is down (failed batches are re-added with no cap), so the agent eventually OOMs the host."),
          "lost-on-shutdown": ("major", "Buffered lines are never flushed on shutdown (no close/atexit/signal handling), so up to a batch of logs is lost on every deploy."),
          "lock-held-io": ("major", "The network send happens while holding the lock, so every logging call in the app blocks behind a slow collector."),
          "cardinality": ("minor", "Adds the full request path as a metric label, which explodes metric cardinality (paths contain IDs).")},
  diff='''diff --git a/agent/shipper.py b/agent/shipper.py
--- a/agent/shipper.py
+++ b/agent/shipper.py
@@ -1,18 +1,40 @@
 import threading
 
 import requests
 
+from agent.metrics import counter
+
+BATCH_SIZE = 500
+
 
 class Shipper:
     def __init__(self, url: str):
         self.url = url
+        self.buffer: list[str] = []
+        self.lock = threading.Lock()
 
-    def ship(self, line: str) -> None:
-        requests.post(self.url, data=line, timeout=2)
+    def ship(self, line: str, path: str) -> None:
+        counter("log_lines_total", labels={"path": path}).inc()  #!cardinality
+        with self.lock:
+            self.buffer.append(line)
+            if len(self.buffer) >= BATCH_SIZE:  #!lost-on-shutdown
+                batch, self.buffer = self.buffer, []
+                try:
+                    requests.post(self.url, data="\\n".join(batch), timeout=2)  #!lock-held-io
+                except requests.RequestException:
+                    self.buffer = batch + self.buffer  #!unbounded-buffer
'''),
]

for r in reviews:
    lines, planted = [], []
    for i, raw in enumerate(r["diff"].rstrip("\n").split("\n"), start=1):
        m = re.search(r"\s+#!([a-z0-9,-]+)$", raw)
        if m:
            for issue_id in m.group(1).split(","):
                sev, summary = r["issues"][issue_id]
                planted.append({"id": issue_id, "line": i, "severity": sev, "summary": summary})
            raw = raw[: m.start()]
        lines.append(raw)
    assert {p["id"] for p in planted} == set(r["issues"]), r["id"]
    out = {k: r[k] for k in ("id", "title", "language", "description")}
    out["diff"] = "\n".join(lines)
    out["plantedIssues"] = planted
    with open(os.path.join(OUT, r["id"] + ".json"), "w") as f:
        json.dump(out, f, indent=2)
        f.write("\n")
    print(r["id"], [(p["id"], p["line"]) for p in planted])
