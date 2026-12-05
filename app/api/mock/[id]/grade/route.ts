import { gradeMockSession } from "@/lib/grading";
import { errorResponse } from "@/lib/http";

export async function POST(_request: Request, ctx: RouteContext<"/api/mock/[id]/grade">) {
  try {
    const { id } = await ctx.params;
    const grade = await gradeMockSession(id);
    return Response.json({ grade });
  } catch (err) {
    return errorResponse(err);
  }
}
