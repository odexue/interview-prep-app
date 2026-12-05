import { db } from "../lib/db";
import {
  listProblemSlugs,
  loadDecks,
  loadProblemMeta,
  loadScenarios,
} from "../lib/content";

// Upserts content so re-seeding refreshes text without wiping review history
// or user data. Cards removed from content files are deleted.
async function main() {
  const decks = loadDecks();
  let cardCount = 0;
  for (const deck of decks) {
    await db.deck.upsert({
      where: { id: deck.id },
      create: { id: deck.id, title: deck.title, description: deck.description },
      update: { title: deck.title, description: deck.description },
    });
    const ids: string[] = [];
    for (const [i, card] of deck.cards.entries()) {
      const id = `${deck.id}:${i + 1}`;
      ids.push(id);
      await db.card.upsert({
        where: { id },
        create: { id, deckId: deck.id, front: card.front, back: card.back, tags: card.tags },
        update: { front: card.front, back: card.back, tags: card.tags },
      });
    }
    await db.card.deleteMany({ where: { deckId: deck.id, id: { notIn: ids } } });
    cardCount += ids.length;
  }

  const scenarios = loadScenarios();
  for (const s of scenarios) {
    const data = {
      title: s.title,
      prompt: s.prompt,
      difficulty: s.difficulty,
      focusAreas: s.focusAreas,
      hints: s.hints,
    };
    await db.scenario.upsert({ where: { id: s.id }, create: { id: s.id, ...data }, update: data });
  }

  const slugs = listProblemSlugs();
  for (const slug of slugs) {
    const meta = loadProblemMeta(slug);
    const data = { title: meta.title, difficulty: meta.difficulty, tags: meta.tags };
    await db.problem.upsert({ where: { slug }, create: { slug, ...data }, update: data });
  }

  console.log(
    `Seeded ${decks.length} decks (${cardCount} cards), ${scenarios.length} scenarios, ${slugs.length} problems.`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
