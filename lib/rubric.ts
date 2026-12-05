import { z } from "zod";

export const LEVELS = ["below-senior", "senior", "staff", "senior-staff"] as const;
export type Level = (typeof LEVELS)[number];

export const LEVEL_LABELS: Record<Level, string> = {
  "below-senior": "Below senior",
  senior: "Senior",
  staff: "Staff",
  "senior-staff": "Senior staff",
};

export const SCORE_LABELS: Record<number, string> = {
  1: "Weak",
  2: "Mixed",
  3: "Strong",
  4: "Exceptional",
};

// Rubric dimensions per kind of exercise. Order is the order shown in the UI.
export const DIMENSIONS = {
  design: [
    "Scoping and requirements",
    "Architecture and tradeoffs",
    "Scalability and reliability",
    "Operability and observability",
    "Developer experience and platform as product",
    "Communication",
  ],
  behavioral: [
    "Scope and impact",
    "Influence",
    "Technical strategy",
    "Ownership",
    "Mentoring and multiplying others",
    "Clarity",
  ],
  "deep-dive": [
    "Depth of knowledge",
    "Accuracy",
    "Production experience",
    "Tradeoff reasoning",
    "Communication",
  ],
  coding: [
    "Problem solving",
    "Correctness and edge cases",
    "Code quality and idioms",
    "Complexity analysis",
    "Testing",
    "Communication",
  ],
  story: [
    "Situation and stakes",
    "Personal ownership",
    "Scope and impact",
    "Measurable results",
    "Staff-level signals",
    "Concision",
  ],
} as const;
export type RubricKind = keyof typeof DIMENSIONS;

export function gradeSchema<K extends RubricKind>(kind: K) {
  const names = DIMENSIONS[kind] as unknown as [string, ...string[]];
  return z.object({
    overallLevel: z.enum(LEVELS).describe("The level this performance most resembles"),
    summary: z.string().describe("Two or three sentences on the overall performance"),
    dimensions: z
      .array(
        z.object({
          name: z.enum(names),
          score: z.number().int().min(1).max(4).describe("1 weak, 2 mixed, 3 strong, 4 exceptional"),
          evidence: z.string().describe("Specific things the candidate said or did"),
          improvement: z.string().describe("One concrete way to do better"),
        }),
      )
      .describe("One entry per rubric dimension, in rubric order"),
    strengths: z.array(z.string()),
    gaps: z.array(z.string()),
    nextPractice: z.array(z.string()).describe("What to practice next, most useful first"),
  });
}
export type Grade = z.infer<ReturnType<typeof gradeSchema>>;

export const ReviewGradeSchema = z.object({
  overallLevel: z.enum(LEVELS),
  summary: z.string(),
  issues: z
    .array(
      z.object({
        issueId: z.string(),
        caught: z.boolean(),
        feedback: z.string().describe("How well the candidate's comment explained it, or what they missed"),
      }),
    )
    .describe("One entry per planted issue"),
  falsePositives: z
    .array(z.object({ comment: z.string(), why: z.string() }))
    .describe("Comments that flag something that isn't actually a problem"),
  prioritization: z.number().int().min(1).max(4).describe("Did they focus on the most severe issues first?"),
  tone: z.number().int().min(1).max(4).describe("Constructive, specific, actionable comments"),
  nextPractice: z.array(z.string()),
});
export type ReviewGrade = z.infer<typeof ReviewGradeSchema>;

/** Average dimension score, for dashboards. */
export function averageScore(grade: { dimensions: { score: number }[] }): number {
  if (grade.dimensions.length === 0) return 0;
  return grade.dimensions.reduce((sum, d) => sum + d.score, 0) / grade.dimensions.length;
}
