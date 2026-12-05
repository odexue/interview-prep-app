import Link from "next/link";
import { createStory } from "@/app/stories/actions";
import type { Target } from "@/lib/guidance";

/** Renders a guidance target as a link, or as a form for actions like creating a story. */
export function TargetButton({
  target,
  children,
  className = "btn",
}: {
  target: Target;
  children: React.ReactNode;
  className?: string;
}) {
  if ("href" in target) {
    return (
      <Link href={target.href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <form action={createStory}>
      <button className={className}>{children}</button>
    </form>
  );
}
