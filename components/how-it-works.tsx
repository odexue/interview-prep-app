"use client";

import { useSyncExternalStore } from "react";
import { HELP, type HelpPage } from "@/lib/help";

// A collapsible help box. Open by default; remembers when the user collapses it
// (per page, in this browser only).

const storageKey = (page: string) => `help.collapsed.${page}`;
const listeners = new Set<() => void>();

function readCollapsed(page: string): boolean {
  try {
    return window.localStorage.getItem(storageKey(page)) === "1";
  } catch {
    return false;
  }
}

function writeCollapsed(page: string, collapsed: boolean) {
  try {
    if (collapsed) window.localStorage.setItem(storageKey(page), "1");
    else window.localStorage.removeItem(storageKey(page));
  } catch {
    // Storage unavailable (private mode etc.): the box just stays open next time.
  }
  listeners.forEach((l) => l());
}

/** Renders **bold** spans and `code` spans in help text. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") ? (
          <strong key={i}>{p.slice(2, -2)}</strong>
        ) : p.startsWith("`") ? (
          <code key={i} className="rounded bg-surface-2 px-1 font-mono text-[0.85em]">
            {p.slice(1, -1)}
          </code>
        ) : (
          p
        ),
      )}
    </>
  );
}

export function HowItWorks({ page }: { page: HelpPage }) {
  const help = HELP[page];
  const collapsed = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => readCollapsed(page),
    () => false,
  );

  if (collapsed) {
    return (
      <button className="muted text-xs hover:text-text" onClick={() => writeCollapsed(page, false)}>
        ⓘ {help.title}
      </button>
    );
  }

  return (
    <aside className="rounded-xl border border-accent/40 bg-accent/5 p-4 text-sm" aria-label={help.title}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-semibold">ⓘ {help.title}</h2>
        <button className="muted shrink-0 text-xs hover:text-text" onClick={() => writeCollapsed(page, true)}>
          Got it, hide
        </button>
      </div>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {help.points.map((p) => (
          <li key={p}>
            <Inline text={p} />
          </li>
        ))}
      </ul>
    </aside>
  );
}
