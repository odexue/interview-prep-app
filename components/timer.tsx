"use client";

import { useEffect, useRef, useState } from "react";

/** Count-up timer with a soft target; reports elapsed seconds to the parent. */
export function useTimer() {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef<number | null>(null);
  const base = useRef(0);

  useEffect(() => {
    if (!running) return;
    startedAt.current = Date.now();
    const id = setInterval(() => {
      setElapsed(base.current + Math.floor((Date.now() - (startedAt.current ?? Date.now())) / 1000));
    }, 500);
    return () => {
      clearInterval(id);
      base.current += Math.floor((Date.now() - (startedAt.current ?? Date.now())) / 1000);
    };
  }, [running]);

  return {
    elapsed,
    running,
    start: () => setRunning(true),
    pause: () => setRunning(false),
  };
}

export function formatClock(sec: number): string {
  const m = Math.floor(Math.abs(sec) / 60);
  const s = Math.abs(sec) % 60;
  return `${sec < 0 ? "-" : ""}${m}:${s.toString().padStart(2, "0")}`;
}

export function TimerDisplay({
  timer,
  targetMin,
}: {
  timer: ReturnType<typeof useTimer>;
  targetMin: number;
}) {
  const remaining = targetMin * 60 - timer.elapsed;
  return (
    <div className="flex items-center gap-2">
      <span
        className={`font-mono text-lg tabular-nums ${remaining < 0 ? "text-bad" : remaining < 300 ? "text-warn" : ""}`}
        title={`${targetMin}-minute target`}
      >
        {formatClock(remaining)}
      </span>
      {timer.running ? (
        <button className="btn" onClick={timer.pause}>
          Pause
        </button>
      ) : (
        <button className="btn" onClick={timer.start}>
          {timer.elapsed === 0 ? "Start timer" : "Resume"}
        </button>
      )}
    </div>
  );
}
