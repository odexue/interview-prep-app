import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CodingWorkspace } from "@/components/coding-workspace";
import { Loading } from "@/components/loading";
import { MockChat } from "@/components/mock-chat";
import { loadWorkspaceProblem } from "@/lib/coding";
import type { Language } from "@/lib/content";
import { db } from "@/lib/db";
import type { TranscriptEntry } from "@/lib/mock";
import { MOCK_LABELS, type MockType } from "@/lib/prompts";
import type { Grade } from "@/lib/rubric";
import { HowItWorks } from "@/components/how-it-works";

export default function MockSessionPage({ params }: PageProps<"/mock/[id]">) {
  return (
    <div className="space-y-6">
      <Link href="/mock" className="muted text-sm hover:text-text">
        ← Mock interviews
      </Link>
      <Suspense fallback={<Loading />}>
        <Session params={params} />
      </Suspense>
    </div>
  );
}

async function Session({ params }: { params: PageProps<"/mock/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const session = await db.mockSession.findUnique({ where: { id }, include: { scenario: true } });
  if (!session) notFound();

  const transcript = session.transcript as unknown as TranscriptEntry[];
  const grade = (session.grade as Grade | null) ?? null;
  const backendLabel = session.backend === "api" ? "Claude API" : "Claude CLI";
  const header = (
    <div>
      <h1 className="page-title">
        {MOCK_LABELS[session.type as MockType] ?? session.type} interview
        {session.scenario ? `: ${session.scenario.title}` : ""}
      </h1>
      <p className="muted mt-1 text-sm">
        {session.createdAt.toLocaleString()} · {backendLabel}
        {grade ? " · graded" : ""}
      </p>
      <div className="mt-3">
        <HowItWorks page="mock-session" />
      </div>
    </div>
  );

  if (session.type === "coding" && session.problemSlug) {
    const problem = await loadWorkspaceProblem(session.problemSlug);
    if (!problem) notFound();
    return (
      <div className="space-y-4">
        {header}
        <CodingWorkspace
          problem={problem}
          lockedLanguage={(session.language ?? "go") as Language}
          mock={{ sessionId: session.id, transcript, grade }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {header}
      {session.scenario && (
        <details className="card text-sm">
          <summary className="cursor-pointer font-medium">Problem statement</summary>
          <p className="mt-2 leading-relaxed">{session.scenario.prompt}</p>
        </details>
      )}
      <MockChat sessionId={session.id} initialTranscript={transcript} initialGrade={grade} />
    </div>
  );
}
