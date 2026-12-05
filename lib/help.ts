// Text for the "How this works" box at the top of each page.

export interface HelpContent {
  title: string;
  points: string[];
}

export const HELP = {
  flashcards: {
    title: "How flashcards work",
    points: [
      "Each deck covers one area platform interviewers probe: Kubernetes, IaC, CI/CD, SRE, networking, distributed systems, cloud and platform strategy.",
      "Click **Study** on a deck, or **Review all decks** to mix them. Each session shows the cards due today plus up to 20 new ones.",
      "Cards you know well come back less often (spaced repetition), so a few minutes a day beats one long session.",
      "Tip: say the answer out loud before you reveal it, as if an interviewer asked.",
    ],
  },
  "flashcard-review": {
    title: "How to review",
    points: [
      "Read the question, answer it in your head (or out loud), then press **Show answer** or the space bar.",
      "Rate how well you knew it: **Again** (forgot, see it again in 10 minutes), **Hard**, **Good** or **Easy**. Keys 1 to 4 work too.",
      "The small text under each button shows when you'll see the card next with that rating.",
      "Be honest with ratings: marking a shaky answer **Good** means you won't see it again until it's too late.",
    ],
  },
  stories: {
    title: "How the story bank works",
    points: [
      "Behavioral rounds at Staff level ask for real examples of scope, influence and leadership. Prepare them here once, then reuse them.",
      "Click **New story** and write it in STAR form: Situation, Task, Action, Result.",
      "Tag each story with the competencies it shows. The coverage panel shows gaps; aim for two stories per competency.",
      "Open a story and click **Get AI feedback** for a level, a score per STAR part, and likely follow-up questions.",
    ],
  },
  "story-editor": {
    title: "Writing a strong story",
    points: [
      "Keep Situation and Task short. Spend most of the words on **Action**: what **you** did, in your own words. Write \"I\", not \"we\".",
      "Put numbers in Result and Key metrics: teams migrated, lead time cut, incidents avoided, cost saved.",
      "Staff signals interviewers look for: work across several teams, influencing without authority, long-term thinking, growing others.",
      "Save, then **Get AI feedback**. Use its follow-up questions to rehearse in a behavioral mock interview.",
    ],
  },
  "system-design": {
    title: "How system design practice works",
    points: [
      "Each problem is a platform-engineering design question like the ones in Staff interviews.",
      "**Practice** is solo: a 45-minute timer, a notes template and an AI review of your notes.",
      "**Mock interview** is live: Claude plays the interviewer, asks clarifying questions and pushes on tradeoffs.",
      "Tip: do a problem solo first, read the review, then do the same problem as a mock a few days later.",
    ],
  },
  "design-practice": {
    title: "How to practice this problem",
    points: [
      "The timer starts when you start typing. Aim to finish in 45 minutes, like a real interview.",
      "Fill in the notes template: requirements and scale first, then the design, tradeoffs, failure modes and rollout.",
      "Use **Show hint** only when stuck. **Show what a strong answer covers** is best saved for after you finish.",
      "Click **Save and get AI review** for a level and a score per rubric area. Past attempts are listed below.",
    ],
  },
  coding: {
    title: "How coding practice works",
    points: [
      "Problems are the practical, systems-flavored kind used in platform interviews: rate limiters, caches, retries, schedulers and more.",
      "Every problem has a Go and a Python version. The ✓ marks show which languages you've solved it in.",
      "Start with the warm-ups to learn how the editor and tests work.",
      "Code runs in a Docker sandbox when Docker is running, otherwise directly on your machine with a timeout.",
    ],
  },
  "coding-problem": {
    title: "How to solve a problem",
    points: [
      "Read the problem on the left, write your solution in the editor on the right. Switch between Go and Python with the buttons.",
      "**Run tests** runs the visible tests (see the **Visible tests** tab). **Submit** also runs hidden edge-case tests; their names show, but their details stay hidden.",
      "A problem counts as solved when a **Submit** passes every test. Your code autosaves, and **Reset** restores the starter.",
      "Tip: try **Do this as a mock interview** to practice explaining your approach while you code.",
    ],
  },
  "code-review": {
    title: "How code review practice works",
    points: [
      "Staff interviews often include reviewing a pull request. Each PR here has several planted problems of different severity.",
      "Pick a PR, read the diff, and comment on the lines you'd flag in a real review.",
      "You're graded on what you caught, false alarms, whether you prioritized the serious issues, and the tone of your comments.",
    ],
  },
  "code-review-exercise": {
    title: "How to review this PR",
    points: [
      "Click a **line number** to add a comment on that line. Remove a comment with **remove**.",
      "Write comments as you would to a colleague: what's wrong, why it matters, and what to do instead.",
      "When you're done, click **Submit review**. The planted issues are revealed with feedback on each one.",
      "Tip: look first for problems that cause outages or leak data, then correctness, then style.",
    ],
  },
  mock: {
    title: "How mock interviews work",
    points: [
      "Pick an interview type. The interviewer opens, then asks one question at a time and follows up on your answers.",
      "Answer in full sentences, the way you'd speak in the real interview. Send with **Send** or Cmd/Ctrl+Enter.",
      "Click **End & grade** whenever you're done. You get a level (below senior, senior, staff, senior staff) and a 1-4 score per rubric area with evidence.",
      "Each mock uses Claude: API credits if you've set up an API key or `ant` login, otherwise your Claude subscription (see the badge at the top).",
    ],
  },
  "mock-session": {
    title: "During the interview",
    points: [
      "Answer as if you were speaking. It's fine to ask the interviewer clarifying questions back.",
      "Sessions save as you go, so you can leave and come back from **Mock interview → Past sessions**.",
      "Grading is strict and evidence-based. Only what you wrote counts, so short answers score low.",
    ],
  },
} satisfies Record<string, HelpContent>;

export type HelpPage = keyof typeof HELP;
