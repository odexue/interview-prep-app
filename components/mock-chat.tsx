"use client";

import { useEffect, useRef, useState } from "react";
import { Markdown } from "@/components/markdown";
import { Scorecard } from "@/components/scorecard";
import { postJson } from "@/lib/client-api";
import type { MockEvent, TranscriptEntry } from "@/lib/mock";
import type { Grade } from "@/lib/rubric";

interface Props {
  sessionId: string;
  initialTranscript: TranscriptEntry[];
  initialGrade: Grade | null;
  /** Coding mocks attach the current code and test results to each message. */
  getContext?: () => { code: string; testSummary?: string };
  compact?: boolean;
}

export function MockChat({ sessionId, initialTranscript, initialGrade, getContext, compact }: Props) {
  const [transcript, setTranscript] = useState(initialTranscript);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [grade, setGrade] = useState(initialGrade);
  const [grading, setGrading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const busy = streaming !== null || grading;

  async function send(text: string, kickoff = false) {
    setError(null);
    if (!kickoff) setTranscript((t) => [...t, { role: "user", text }]);
    setInput("");
    setStreaming("");

    let reply = "";
    let outcome: MockEvent["t"] | null = null;
    let failure = "";
    try {
      const res = await fetch(`/api/mock/${sessionId}/message`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, kickoff, ...(kickoff ? {} : getContext?.()) }),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as MockEvent;
          if (event.t === "delta") {
            reply += event.v;
            setStreaming(reply);
          } else {
            outcome = event.t;
            if (event.t === "error") failure = event.message;
          }
        }
      }
    } catch (e) {
      outcome = "error";
      failure = e instanceof Error ? e.message : "Something went wrong";
    }

    setStreaming(null);
    if (outcome === "done") {
      setTranscript((t) => [...t, { role: "assistant", text: reply }]);
    } else {
      // Nothing was saved on the server; undo the optimistic user message.
      if (!kickoff) {
        setTranscript((t) => t.slice(0, -1));
        setInput(text);
      }
      setError(
        outcome === "refused"
          ? "Claude declined to respond to that. Try rephrasing your answer."
          : failure || "The reply was cut off. Try sending again.",
      );
    }
  }

  async function endAndGrade() {
    setGrading(true);
    setError(null);
    try {
      const { grade } = await postJson<{ grade: Grade }>(`/api/mock/${sessionId}/grade`, {});
      setGrade(grade);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Grading failed");
    } finally {
      setGrading(false);
    }
  }

  // The interviewer opens the conversation.
  useEffect(() => {
    if (started.current || initialTranscript.length > 0 || initialGrade) return;
    started.current = true;
    void send("", true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [transcript, streaming]);

  return (
    <div className="space-y-4">
      <div className={`card space-y-4 overflow-y-auto ${compact ? "max-h-[55vh]" : "max-h-[65vh]"}`}>
        {transcript.map((m, i) => (
          <Message key={i} role={m.role} text={m.text} />
        ))}
        {streaming !== null && (
          <Message role="assistant" text={streaming || "…"} />
        )}
        {transcript.length === 0 && streaming === null && !error && (
          <p className="muted text-sm">Connecting to the interviewer…</p>
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="flex flex-wrap items-center gap-3 text-sm text-bad">
          <span>{error}</span>
          {transcript.length === 0 && (
            <button className="btn" onClick={() => send("", true)} disabled={busy}>
              Retry
            </button>
          )}
        </div>
      )}

      {grade ? (
        <Scorecard grade={grade} />
      ) : (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim() && !busy) void send(input);
          }}
        >
          <textarea
            className="input"
            rows={compact ? 3 : 5}
            placeholder="Your answer… (Cmd/Ctrl+Enter to send)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                if (input.trim() && !busy) void send(input);
              }
            }}
            disabled={grading}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn btn-primary" disabled={busy || !input.trim()}>
              {streaming !== null ? "Interviewer is replying…" : "Send"}
            </button>
            {getContext && <span className="muted text-xs">Your current code and test results are shared with the interviewer.</span>}
            <button
              type="button"
              className="btn ml-auto"
              onClick={endAndGrade}
              disabled={busy || !transcript.some((t) => t.role === "user")}
            >
              {grading ? "Grading… (up to a minute)" : "End & grade"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function Message({ role, text }: TranscriptEntry) {
  return (
    <div className={role === "user" ? "ml-8 rounded-lg bg-surface-2 p-3" : "mr-8"}>
      <div className="muted mb-1 text-xs font-medium">{role === "user" ? "You" : "Interviewer"}</div>
      {role === "user" ? <p className="whitespace-pre-wrap text-sm">{text}</p> : <Markdown>{text}</Markdown>}
    </div>
  );
}
