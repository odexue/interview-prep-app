import { z } from "zod";
import { loadReviewExercise } from "@/lib/content";
import { gradeCodeReview } from "@/lib/grading";
import { errorResponse } from "@/lib/http";

const Body = z.object({
  reviewId: z.string(),
  comments: z
    .array(z.object({ line: z.number().int().min(1), text: z.string().trim().min(1).max(5000) }))
    .max(100),
});

/** Grades a code review exercise and reveals the planted issues. */
export async function POST(request: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await request.json());
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  try {
    const { grade } = await gradeCodeReview(body.reviewId, body.comments);
    return Response.json({ grade, planted: loadReviewExercise(body.reviewId)?.plantedIssues ?? [] });
  } catch (err) {
    return errorResponse(err);
  }
}
