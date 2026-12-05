import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { getDeckSummaries, NEW_CARDS_PER_SESSION } from "@/lib/flashcards";
import { HowItWorks } from "@/components/how-it-works";

export default function FlashcardsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Flashcards</h1>
          <p className="muted mt-1 text-sm">
            Spaced repetition: cards you know come back less often. Each session adds up to{" "}
            {NEW_CARDS_PER_SESSION} new cards.
          </p>
        </div>
        <Link href="/flashcards/review" className="btn btn-primary">
          Review all decks
        </Link>
      </div>
      <HowItWorks page="flashcards" />
      <Suspense fallback={<Loading />}>
        <DeckList />
      </Suspense>
    </div>
  );
}

async function DeckList() {
  await connection();
  const decks = await getDeckSummaries();
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {decks.map((d) => (
        <div key={d.id} className="card flex flex-col">
          <h2 className="font-semibold">{d.title}</h2>
          <p className="muted mt-1 flex-1 text-sm">{d.description}</p>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span>
              <span className={d.due > 0 ? "font-semibold text-accent" : ""}>{d.due} due</span>
              <span className="muted"> · {d.unseen} new · {d.total} total</span>
            </span>
            <Link href={`/flashcards/review?deck=${d.id}`} className="btn">
              Study
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
