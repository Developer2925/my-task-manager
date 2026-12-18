import { splitLinks } from "@/lib/client/util";

// Text with http(s) links made clickable. Everything else renders as plain text.
export function Linked({ text, className }: { text: string; className?: string }) {
  return (
    <>
      {splitLinks(text).map((p, i) =>
        p.url ? <a key={i} href={p.url} target="_blank" rel="noopener noreferrer" className={className ?? "text-accent-text underline underline-offset-2 hover:opacity-80"}>{p.text}</a> : <span key={i}>{p.text}</span>,
      )}
    </>
  );
}
