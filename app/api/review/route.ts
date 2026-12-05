import { z } from "zod";
import { gradeDesignAttempt, gradeStory } from "@/lib/grading";
import { errorResponse } from "@/lib/http";

const Body = z.object({
  kind: z.enum(["story", "design"]),
  id: z.number().int(),
});

/** AI review of a STAR story or a solo system design attempt. */
export async function POST(request: Request) {
  try {
    const { kind, id } = Body.parse(await request.json());
    const grade = kind === "story" ? await gradeStory(id) : await gradeDesignAttempt(id);
    return Response.json({ grade });
  } catch (err) {
    if (err instanceof z.ZodError) return Response.json({ error: "Invalid request" }, { status: 400 });
    return errorResponse(err);
  }
}
