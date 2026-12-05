import { AiError } from "./ai";
import { NotFoundError } from "./grading";

/** Maps thrown errors to JSON responses with messages the UI can show. */
export function errorResponse(err: unknown): Response {
  if (err instanceof NotFoundError) return Response.json({ error: err.message }, { status: 404 });
  if (err instanceof AiError) {
    const status = err.code === "no-backend" || err.code === "backend-mismatch" ? 503 : err.code === "refused" ? 422 : 502;
    return Response.json({ error: err.message, code: err.code }, { status });
  }
  console.error(err);
  const message = err instanceof Error ? err.message : "Unexpected error";
  return Response.json({ error: message }, { status: 500 });
}
