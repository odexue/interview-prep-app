import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { LANG_FILES, readProblemFile, type Language } from "./content";

// Runs a candidate's solution against a problem's tests, inside Docker when it's
// available (no network, capped memory/CPU/processes, read-only filesystem) and
// as a plain local process with a timeout otherwise.

export type RunMode = "docker" | "local";

export interface TestCase {
  name: string;
  status: "pass" | "fail" | "skip";
  output: string;
  hidden: boolean;
}

export interface RunResult {
  mode: RunMode;
  passed: boolean;
  tests: TestCase[];
  /** Compile/collection errors or crashes that happened outside any test. */
  error: string | null;
  timedOut: boolean;
  durationMs: number;
}

export interface RunRequest {
  slug: string;
  language: Language;
  code: string;
  includeHidden: boolean;
  /** Overrides the timeout, in seconds. */
  timeoutSec?: number;
}

export const GO_IMAGE = "interview-prep-go";
export const PYTHON_IMAGE = "interview-prep-python";
const GO_CACHE_VOLUME = "interview-prep-gocache";
const DEFAULT_TIMEOUT = { go: 30, python: 10 } satisfies Record<Language, number>;
const MAX_OUTPUT = 20_000;
// Created by `npm run runner:local-python`. Kept outside the project so the
// bundler never traces into the virtualenv.
const LOCAL_VENV_PYTHON = path.join(os.homedir(), ".cache", "interview-prep-app", "venv", "bin", "python");

// ---------- public API ----------

export async function runTests(req: RunRequest): Promise<RunResult> {
  return withSlot(async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "interview-prep-run-"));
    try {
      const hiddenNames = writeWorkspace(dir, req);
      const mode: RunMode = (await dockerAvailable()) ? "docker" : "local";
      const timeoutSec = req.timeoutSec ?? DEFAULT_TIMEOUT[req.language];
      const started = Date.now();
      const proc = mode === "docker" ? await dockerCommand(dir, req.language) : localCommand(req.language);
      const out = await execWithTimeout(proc.cmd, proc.args, { cwd: dir, env: proc.env, timeoutSec, onTimeout: proc.onTimeout });
      const durationMs = Date.now() - started;

      const parsed =
        req.language === "go"
          ? parseGoJson(out.stdout, hiddenNames)
          : parseJunitXml(readIfExists(path.join(dir, "report.xml")), hiddenNames);

      let error = parsed.error;
      if (out.timedOut) {
        error = `Timed out after ${timeoutSec}s. Look for an infinite loop, a deadlock, or a blocking call that never returns.`;
      } else if (parsed.tests.length === 0 && !error) {
        error = truncate(out.stdout + out.stderr) || "No tests ran.";
      }

      const tests = parsed.tests;
      return {
        mode,
        tests,
        error,
        timedOut: out.timedOut,
        durationMs,
        passed: !out.timedOut && !error && tests.length > 0 && tests.every((t) => t.status !== "fail"),
      };
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
}

/** One-line-per-test summary that the AI interviewer sees. */
export function summarizeRun(result: RunResult): string {
  if (result.error) return `Run failed: ${truncate(result.error, 1500)}`;
  const failed = result.tests.filter((t) => t.status === "fail");
  const lines = [`${result.tests.length - failed.length}/${result.tests.length} tests passed.`];
  for (const t of failed.slice(0, 5)) lines.push(`FAIL ${t.name}: ${truncate(t.output, 400)}`);
  return lines.join("\n");
}

// ---------- workspace ----------

/** Writes code and tests into dir; returns the names of the hidden tests. */
function writeWorkspace(dir: string, req: RunRequest): Set<string> {
  const files = LANG_FILES[req.language];
  const write = (name: string, content: string) => fs.writeFileSync(path.join(dir, name), content);

  write(files.starter, req.code);
  write(files.visibleTests, readProblemFile(req.slug, req.language, "visibleTests"));
  if (req.includeHidden) write(files.hiddenTests, readProblemFile(req.slug, req.language, "hiddenTests"));
  if (req.language === "go") write("go.mod", "module solution\n\ngo 1.25\n");

  // Hidden tests are identified by name, so collect them from the hidden file.
  const hidden = new Set<string>();
  if (req.includeHidden) {
    const src = readProblemFile(req.slug, req.language, "hiddenTests");
    const re = req.language === "go" ? /^func (Test\w+)\s*\(/gm : /^\s*def (test_\w+)\s*\(/gm;
    for (const m of src.matchAll(re)) hidden.add(m[1]);
  }
  return hidden;
}

// ---------- execution ----------

interface Command {
  cmd: string;
  args: string[];
  env?: NodeJS.ProcessEnv;
  onTimeout?: () => void;
}

let dockerCheck: { ok: boolean; at: number } | undefined;

export async function dockerAvailable(): Promise<boolean> {
  if (process.env.RUNNER_MODE === "local") return false;
  if (dockerCheck && Date.now() - dockerCheck.at < 30_000) return dockerCheck.ok;
  const out = await execWithTimeout("docker", ["info", "--format", "{{.ServerVersion}}"], { timeoutSec: 5 }).catch(
    () => null,
  );
  const ok = !!out && out.code === 0 && out.stdout.trim().length > 0;
  dockerCheck = { ok, at: Date.now() };
  return ok;
}

async function dockerCommand(dir: string, language: Language): Promise<Command> {
  const name = `interview-prep-run-${crypto.randomBytes(6).toString("hex")}`;
  const common = [
    "run",
    "--rm",
    "--name",
    name,
    "--network",
    "none",
    "--memory",
    "512m",
    "--memory-swap",
    "512m",
    "--cpus",
    "1",
    "--pids-limit",
    "128",
    "--read-only",
    "--tmpfs",
    "/tmp:rw,exec,size=256m",
    "--security-opt",
    "no-new-privileges",
    "-v",
    `${dir}:/work`,
    "-w",
    "/work",
  ];
  const args =
    language === "go"
      ? [
          ...common,
          "-v",
          `${GO_CACHE_VOLUME}:/root/.cache/go-build`,
          "-e",
          "GOPATH=/tmp/gopath",
          GO_IMAGE,
          "go",
          "test",
          "-race",
          "-json",
          "-count=1",
          "./...",
        ]
      : [
          ...common,
          PYTHON_IMAGE,
          "python",
          "-m",
          "pytest",
          "-q",
          "-p",
          "no:cacheprovider",
          "--junitxml=/work/report.xml",
        ];
  return {
    cmd: "docker",
    args,
    // Killing the docker CLI doesn't always stop the container, so kill it by name.
    onTimeout: () => void execWithTimeout("docker", ["kill", name], { timeoutSec: 10 }).catch(() => {}),
  };
}

function localCommand(language: Language): Command {
  if (language === "go") {
    return { cmd: "go", args: ["test", "-race", "-json", "-count=1", "./..."], env: { ...process.env, GOFLAGS: "-mod=mod" } };
  }
  const python = fs.existsSync(LOCAL_VENV_PYTHON) ? LOCAL_VENV_PYTHON : "python3";
  return {
    cmd: python,
    args: ["-m", "pytest", "-q", "-p", "no:cacheprovider", "--junitxml=report.xml"],
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
  };
}

interface ExecResult {
  code: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

function execWithTimeout(
  cmd: string,
  args: string[],
  opts: { cwd?: string; env?: NodeJS.ProcessEnv; timeoutSec: number; onTimeout?: () => void },
): Promise<ExecResult> {
  return new Promise((resolve, reject) => {
    // Own process group so a timeout kills the whole tree (e.g. go test's test binary).
    const child = spawn(cmd, args, { cwd: opts.cwd, env: opts.env ?? process.env, detached: true });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const cap = (s: string, d: Buffer) => (s.length < 2_000_000 ? s + d.toString() : s);
    child.stdout.on("data", (d: Buffer) => (stdout = cap(stdout, d)));
    child.stderr.on("data", (d: Buffer) => (stderr = cap(stderr, d)));

    const timer = setTimeout(() => {
      timedOut = true;
      opts.onTimeout?.();
      try {
        if (child.pid) process.kill(-child.pid, "SIGKILL");
      } catch {
        child.kill("SIGKILL");
      }
    }, opts.timeoutSec * 1000);

    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut });
    });
  });
}

// Runs are CPU-heavy; allow two at a time.
const MAX_CONCURRENT = 2;
let active = 0;
const waiting: (() => void)[] = [];

async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= MAX_CONCURRENT) await new Promise<void>((r) => waiting.push(r));
  active++;
  try {
    return await fn();
  } finally {
    active--;
    waiting.shift()?.();
  }
}

// ---------- output parsing ----------

interface Parsed {
  tests: TestCase[];
  error: string | null;
}

interface GoEvent {
  Action: string;
  Test?: string;
  Output?: string;
}

export function parseGoJson(stdout: string, hidden: Set<string>): Parsed {
  const tests = new Map<string, TestCase>();
  let loose = "";
  let packageFailed = false;

  for (const line of stdout.split("\n")) {
    if (!line.startsWith("{")) {
      loose += line + "\n";
      continue;
    }
    let ev: GoEvent;
    try {
      ev = JSON.parse(line);
    } catch {
      loose += line + "\n";
      continue;
    }
    if (!ev.Test) {
      if (ev.Output) loose += ev.Output;
      if (ev.Action === "fail") packageFailed = true;
      continue;
    }
    const top = ev.Test.split("/")[0];
    const tc = tests.get(ev.Test) ?? { name: ev.Test, status: "pass", output: "", hidden: hidden.has(top) };
    tests.set(ev.Test, tc);
    if (ev.Action === "output" && ev.Output) tc.output += ev.Output;
    if (ev.Action === "fail") tc.status = "fail";
    if (ev.Action === "skip") tc.status = "skip";
  }

  const list = [...tests.values()].map((t) => ({ ...t, output: truncate(cleanGoOutput(t.output)) }));
  // Build errors produce no test events; a package failure with no failing
  // test means the code didn't compile or crashed outside a test.
  const noFailingTest = !list.some((t) => t.status === "fail");
  const error = packageFailed && noFailingTest ? truncate(cleanGoOutput(loose)) || "Build failed." : null;
  return { tests: list, error };
}

function cleanGoOutput(s: string): string {
  return s
    .split("\n")
    .filter((l) => !/^\s*(=== (RUN|PAUSE|CONT)|--- (PASS|FAIL|SKIP)|PASS$|FAIL$|ok\s|FAIL\s)/.test(l))
    .join("\n")
    .trim();
}

export function parseJunitXml(xml: string | null, hidden: Set<string>): Parsed {
  if (!xml) return { tests: [], error: null };
  const tests: TestCase[] = [];
  let error: string | null = null;
  const caseRe = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g;

  for (const m of xml.matchAll(caseRe)) {
    const attrs = m[1];
    const body = m[2] ?? "";
    const name = decodeXml(/\bname="([^"]*)"/.exec(attrs)?.[1] ?? "test");
    const failure = /<(failure|error)\b([^>]*)>([\s\S]*?)<\/\1>|<(failure|error)\b([^>]*)\/>/.exec(body);
    const skipped = /<skipped\b/.test(body);

    // Collection errors (e.g. syntax errors) show up as an <error> testcase
    // named after the module rather than a test function.
    if (failure && !name.startsWith("test")) {
      error = truncate(decodeXml(failure[3] ?? attrValue(failure[5], "message") ?? "Collection error"));
      continue;
    }
    const output = failure ? decodeXml(failure[3] || attrValue(failure[2] ?? failure[5], "message") || "") : "";
    tests.push({
      name,
      status: failure ? "fail" : skipped ? "skip" : "pass",
      output: truncate(output.trim()),
      hidden: hidden.has(name.replace(/\[.*\]$/, "")),
    });
  }
  return { tests, error };
}

function attrValue(attrs: string | undefined, key: string): string | undefined {
  if (!attrs) return undefined;
  const v = new RegExp(`\\b${key}="([^"]*)"`).exec(attrs)?.[1];
  return v === undefined ? undefined : decodeXml(v);
}

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#10;/g, "\n")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");
}

function readIfExists(file: string): string | null {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

function truncate(s: string, max = MAX_OUTPUT): string {
  return s.length > max ? s.slice(0, max) + "\n… (truncated)" : s;
}
