import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CodingWorkspace } from "@/components/coding-workspace";
import { Loading } from "@/components/loading";
import { loadWorkspaceProblem } from "@/lib/coding";

export default function ProblemPage({ params }: PageProps<"/coding/[slug]">) {
  return (
    <div className="space-y-4">
      <Link href="/coding" className="muted text-sm hover:text-text">
        ← All problems
      </Link>
      <Suspense fallback={<Loading />}>
        <Problem params={params} />
      </Suspense>
    </div>
  );
}

async function Problem({ params }: { params: PageProps<"/coding/[slug]">["params"] }) {
  await connection();
  const { slug } = await params;
  const problem = await loadWorkspaceProblem(slug);
  if (!problem) notFound();
  return <CodingWorkspace problem={problem} />;
}
