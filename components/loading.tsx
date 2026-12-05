export function Loading({ label = "Loading…" }: { label?: string }) {
  return <p className="muted text-sm">{label}</p>;
}
