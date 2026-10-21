/** Minimal, safe markdown → React (bold, italics, code, headings, bullet/numbered lists). No HTML injection. */
function inline(text, keyBase) {
  const parts = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;
  let last = 0;
  let m;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const tok = m[0];
    const k = `${keyBase}-${i++}`;
    if (tok.startsWith("**")) parts.push(<strong key={k} className="font-semibold text-[var(--text)]">{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith("`")) parts.push(<code key={k} className="rounded bg-[var(--glass-hover)] px-1 text-[0.9em]">{tok.slice(1, -1)}</code>);
    else parts.push(<em key={k}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export default function Markdown({ text }) {
  const lines = text.split("\n");
  const out = [];
  let list = null;
  const flush = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    out.push(<Tag key={`l${out.length}`} className={`my-1.5 space-y-1 ps-5 ${list.ordered ? "list-decimal" : "list-disc"}`}>{list.items}</Tag>);
    list = null;
  };
  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    const bullet = /^\s*[-*•]\s+(.*)/.exec(line);
    const num = /^\s*\d+[.)]\s+(.*)/.exec(line);
    const head = /^#{1,4}\s+(.*)/.exec(line);
    if (bullet || num) {
      const ordered = Boolean(num);
      if (!list || list.ordered !== ordered) { flush(); list = { ordered, items: [] }; }
      list.items.push(<li key={idx}>{inline((bullet || num)[1], idx)}</li>);
      return;
    }
    flush();
    if (head) out.push(<p key={idx} className="mt-2 font-display font-semibold text-[var(--text)]">{inline(head[1], idx)}</p>);
    else if (line.trim()) out.push(<p key={idx} className="my-1">{inline(line, idx)}</p>);
  });
  flush();
  return <div className="text-sm leading-relaxed">{out}</div>;
}
