/**
 * Display heading (condensed caps) with one accent phrase set in the red script face.
 * Used across shop pages: <AccentTitle text="Lagi pengin kue apa hari ini?" accent="kue apa" />
 */
export function AccentTitle({
  text,
  accent,
  as: Tag = "h2",
  className = "",
}: {
  text: string;
  accent: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  const i = text.indexOf(accent);
  const base = `font-serif uppercase leading-[0.95] ${className}`;
  if (i < 0) return <Tag className={base}>{text}</Tag>;
  return (
    <Tag className={base}>
      {text.slice(0, i)}
      <em className="normal-case">{accent}</em>
      {text.slice(i + accent.length)}
    </Tag>
  );
}

/**
 * Display heading where letters wrapped in {braces} become oversized red script swash
 * capitals, e.g. "{K}UE RUMAHAN" or "HAMPERS {L}EBARAN". "|" forces a line break.
 */
export function SwashTitle({
  text,
  as: Tag = "h2",
  className = "",
}: {
  text: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  const label = text.replace(/[{}]/g, "").replace(/\|/g, " ");
  const lines = text.split("|");
  return (
    <Tag className={`font-serif uppercase leading-[0.92] ${className}`} aria-label={label}>
      {lines.map((line, li) => (
        <span key={li} className="block" aria-hidden>
          {line.split(/(\{[^}]+\})/).map((part, pi, arr) =>
            part.startsWith("{") ? (
              <span key={pi} className={`swash ${pi > 0 && arr[pi - 1].endsWith(" ") ? "swash-after-space" : ""}`}>{part.slice(1, -1)}</span>
            ) : (
              <span key={pi}>{part}</span>
            ),
          )}
        </span>
      ))}
    </Tag>
  );
}
