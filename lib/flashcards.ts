import { db } from "./db";

export const NEW_CARDS_PER_SESSION = 20;

export interface ReviewCard {
  id: string;
  deckId: string;
  deckTitle: string;
  front: string;
  back: string;
  isNew: boolean;
  state: { ease: number; intervalDays: number; reps: number; lapses: number; dueAt: string } | null;
}

/** Cards due now (oldest first), then up to NEW_CARDS_PER_SESSION unseen cards. */
export async function getReviewQueue(deckId?: string): Promise<ReviewCard[]> {
  const now = new Date();
  const deckFilter = deckId ? { deckId } : {};

  const due = await db.card.findMany({
    where: { ...deckFilter, state: { dueAt: { lte: now } } },
    include: { state: true, deck: true },
    orderBy: { state: { dueAt: "asc" } },
  });
  const fresh = await db.card.findMany({
    where: { ...deckFilter, state: null },
    include: { deck: true },
    orderBy: { id: "asc" },
    take: NEW_CARDS_PER_SESSION,
  });

  return [
    ...due.map((c) => ({
      id: c.id,
      deckId: c.deckId,
      deckTitle: c.deck.title,
      front: c.front,
      back: c.back,
      isNew: false,
      state: c.state && { ...c.state, dueAt: c.state.dueAt.toISOString() },
    })),
    ...fresh.map((c) => ({
      id: c.id,
      deckId: c.deckId,
      deckTitle: c.deck.title,
      front: c.front,
      back: c.back,
      isNew: true,
      state: null,
    })),
  ];
}

export async function getDeckSummaries() {
  const now = new Date();
  const decks = await db.deck.findMany({ orderBy: { title: "asc" } });
  return Promise.all(
    decks.map(async (d) => {
      const [total, due, unseen] = await Promise.all([
        db.card.count({ where: { deckId: d.id } }),
        db.card.count({ where: { deckId: d.id, state: { dueAt: { lte: now } } } }),
        db.card.count({ where: { deckId: d.id, state: null } }),
      ]);
      return { ...d, total, due, unseen };
    }),
  );
}
