import { LEVEL_LABELS, SCORE_LABELS, type Grade } from "@/lib/rubric";

const LEVEL_TONE: Record<string, string> = {
  "below-senior": "text-bad",
  senior: "text-warn",
  staff: "text-good",
  "senior-staff": "text-good",
};

export function Scorecard({ grade, title = "Scorecard" }: { grade: Grade; title?: string }) {
  return (
    <section className="card space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        <span className={`chip text-sm font-semibold ${LEVEL_TONE[grade.overallLevel] ?? ""}`}>
          Level: {LEVEL_LABELS[grade.overallLevel]}
        </span>
      </div>
      <p className="text-sm leading-relaxed">{grade.summary}</p>

      <ul className="space-y-4">
        {grade.dimensions.map((d) => (
          <li key={d.name} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium">{d.name}</span>
              <span className="muted">
                {d.score}/4 · {SCORE_LABELS[d.score]}
              </span>
            </div>
            <ScoreBar score={d.score} />
            <p className="muted text-sm">{d.evidence}</p>
            <p className="text-sm">
              <span className="font-medium">Improve: </span>
              {d.improvement}
            </p>
          </li>
        ))}
      </ul>

      <div className="grid gap-4 sm:grid-cols-3">
        <List title="Strengths" items={grade.strengths} />
        <List title="Gaps" items={grade.gaps} />
        <List title="Practice next" items={grade.nextPractice} />
      </div>
    </section>
  );
}

export function ScoreBar({ score, max = 4 }: { score: number; max?: number }) {
  const tone = score >= 3 ? "bg-good" : score === 2 ? "bg-warn" : "bg-bad";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden>
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${(score / max) * 100}%` }} />
    </div>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-sm">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
