import { describe, expect, it } from "vitest";
import { dockerAvailable, parseGoJson, parseJunitXml, runTests } from "@/lib/runner";

// These tests run real code through the runner (Docker if it's up, otherwise
// local go/pytest), using the merge-windows problem's tests as a harness.

const GO_INFINITE = `package solution

func MergeWindows(w [][2]int) [][2]int {
	for {
	}
}
`;

const PY_INFINITE = `def merge_windows(windows):
    while True:
        pass
`;

const GO_RACE = `package solution

import "sync"

var counter int

func MergeWindows(w [][2]int) [][2]int {
	var wg sync.WaitGroup
	for i := 0; i < 10; i++ {
		wg.Add(1)
		go func() { defer wg.Done(); counter++ }()
	}
	wg.Wait()
	return nil
}
`;

const PY_NETWORK = `import socket


def merge_windows(windows):
    socket.create_connection(("1.1.1.1", 80), timeout=3).close()
    return sorted(windows)
`;

const GO_COMPILE_ERROR = `package solution

func MergeWindows(w [][2]int) [][2]int {
	return undefinedThing
}
`;

describe("runner", () => {
  it("kills an infinite loop at the timeout (Go)", async () => {
    const r = await runTests({ slug: "merge-windows", language: "go", code: GO_INFINITE, includeHidden: false, timeoutSec: 8 });
    expect(r.timedOut).toBe(true);
    expect(r.passed).toBe(false);
    expect(r.error).toMatch(/Timed out/);
  });

  it("kills an infinite loop at the timeout (Python)", async () => {
    const r = await runTests({ slug: "merge-windows", language: "python", code: PY_INFINITE, includeHidden: false, timeoutSec: 4 });
    expect(r.timedOut).toBe(true);
    expect(r.passed).toBe(false);
  });

  it("reports a Go data race under -race", async () => {
    const r = await runTests({ slug: "merge-windows", language: "go", code: GO_RACE, includeHidden: false });
    const output = r.tests.map((t) => t.output).join("\n") + (r.error ?? "");
    expect(r.passed).toBe(false);
    expect(output).toMatch(/DATA RACE|race detected/);
  });

  it("reports compile errors instead of test results", async () => {
    const r = await runTests({ slug: "merge-windows", language: "go", code: GO_COMPILE_ERROR, includeHidden: false });
    expect(r.passed).toBe(false);
    expect(r.error).toMatch(/undefined/);
  });

  it("blocks network access inside the Docker sandbox", async (ctx) => {
    if (!(await dockerAvailable())) ctx.skip();
    const r = await runTests({ slug: "merge-windows", language: "python", code: PY_NETWORK, includeHidden: false });
    expect(r.mode).toBe("docker");
    expect(r.passed).toBe(false);
  });
});

describe("output parsing", () => {
  it("parses go test -json events, marking hidden tests", () => {
    const out = [
      '{"Action":"run","Test":"TestA"}',
      '{"Action":"output","Test":"TestA","Output":"    a_test.go:9: got 1, want 2\\n"}',
      '{"Action":"fail","Test":"TestA"}',
      '{"Action":"run","Test":"TestHiddenB"}',
      '{"Action":"pass","Test":"TestHiddenB"}',
      '{"Action":"fail"}',
    ].join("\n");
    const { tests, error } = parseGoJson(out, new Set(["TestHiddenB"]));
    expect(error).toBeNull();
    expect(tests).toEqual([
      { name: "TestA", status: "fail", output: "a_test.go:9: got 1, want 2", hidden: false },
      { name: "TestHiddenB", status: "pass", output: "", hidden: true },
    ]);
  });

  it("parses JUnit XML from pytest, including parametrized tests", () => {
    const xml = `<testsuites><testsuite>
      <testcase classname="test_solution" name="test_ok" time="0.1" />
      <testcase classname="test_hidden" name="test_hidden_p[0]" time="0.1"><failure message="assert 1 == 2">E assert 1 == 2</failure></testcase>
    </testsuite></testsuites>`;
    const { tests } = parseJunitXml(xml, new Set(["test_hidden_p"]));
    expect(tests.map((t) => [t.name, t.status, t.hidden])).toEqual([
      ["test_ok", "pass", false],
      ["test_hidden_p[0]", "fail", true],
    ]);
  });
});
