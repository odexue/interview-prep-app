"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import type { ReviewCard } from "@/lib/flashcards";
import { initialState, RATINGS, schedule, type Rating } from "@/lib/srs";
import { rateCard } from "../actions";

const BUTTON_LABELS = ["Again", "Hard", "Good", "Easy"];

function describeInterval(days: number): string {
  if (days === 0) return "10m";
  if (days < 30) return `${days}d`;
  if (days < 365) return `${Math.round(days / 30)}mo`;
  return `${(days / 365).toFixed(1)}y`;
}

export function ReviewSession({ initialCards }: { initialCards: ReviewCard[] }) {
  const [queue, setQueue] = useState(initialCards);
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const card = queue[0];

  const rate = useCallback(
    (rating: Rating) => {
      if (!card || pending) return;
      setError(null);
      startTransition(async () => {
        try {
          await rateCard(card.id, rating);
          setReviewed((n) => n + 1);
          setRevealed(false);
          // "Again" cards come back at the end of this session.
          setQueue((q) => (rating === 0 ? [...q.slice(1), { ...q[0], isNew: false }] : q.slice(1)));
        } catch {
          setError("Couldn't save that review. Try again.");
        }
      });
    },
    [card, pending],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed && ["1", "2", "3", "4"].includes(e.key)) {
        rate((Number(e.key) - 1) as Rating);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rate, revealed]);

  if (!card) {
    return (
      <div className="card text-center">
        <p className="text-lg font-semibold">All done for now</p>
        <p className="muted mt-1 text-sm">
          You reviewed {reviewed} card{reviewed === 1 ? "" : "s"}. Come back later for the next ones.
        </p>
        <Link href="/flashcards" className="btn mt-4">
          Back to decks
        </Link>
      </div>
    );
  }

  const current = card.state
    ? { ...card.state, dueAt: new Date(card.state.dueAt) }
    : initialState();
  const previews = RATINGS.map((_, i) => describeInterval(schedule(current, i as Rating).intervalDays));

  return (
    <div className="space-y-4">
      <div className="muted flex justify-between text-sm">
        <span>
          {card.deckTitle}
          {card.isNew && <span className="chip ml-2">new</span>}
        </span>
        <span>{queue.length} left</span>
      </div>

      <div className="card min-h-64 space-y-6">
        <p className="text-lg leading-relaxed">{card.front}</p>
        {revealed && (
          <div className="border-t border-border pt-6 leading-relaxed">{card.back}</div>
        )}
      </div>

      {error && <p className="text-sm text-bad">{error}</p>}

      {revealed ? (
        <div className="grid grid-cols-4 gap-2">
          {BUTTON_LABELS.map((label, i) => (
            <button
              key={label}
              className={`btn flex-col ${i === 2 ? "btn-primary" : ""}`}
              onClick={() => rate(i as Rating)}
              disabled={pending}
            >
              <span>{label}</span>
              <span className="text-xs opacity-75">
                {previews[i]} · {i + 1}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <button className="btn btn-primary w-full" onClick={() => setRevealed(true)}>
          Show answer <span className="text-xs opacity-75">(space)</span>
        </button>
      )}
    </div>
  );
}
