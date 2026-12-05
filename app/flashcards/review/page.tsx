import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { db } from "@/lib/db";
import { getReviewQueue } from "@/lib/flashcards";
import { ReviewSession } from "./review-session";
import { HowItWorks } from "@/components/how-it-works";

export default function ReviewPage({ searchParams }: PageProps<"/flashcards/review">) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/flashcards" className="muted text-sm hover:text-text">
        ← All decks
      </Link>
      <HowItWorks page="flashcard-review" />
      <Suspense fallback={<Loading label="Loading cards…" />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Queue({ searchParams }: { searchParams: PageProps<"/flashcards/review">["searchParams"] }) {
  await connection();
  const { deck } = await searchParams;
  const deckId = typeof deck === "string" ? deck : undefined;
  const [cards, deckRow] = await Promise.all([
    getReviewQueue(deckId),
    deckId ? db.deck.findUnique({ where: { id: deckId } }) : null,
  ]);

  return (
    <>
      <h1 className="page-title">{deckRow ? deckRow.title : "All decks"}</h1>
      <ReviewSession initialCards={cards} />
    </>
  );
}
