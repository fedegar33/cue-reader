export type CueKind = 'SAY' | 'PREDICT' | 'VERIFY' | 'DECISION' | 'DO' | 'CODE' | 'FREE';
export interface CueSection { kind: CueKind; markdown: string }
export interface CueCard {
  id: string;
  number: string;
  title: string;
  phase?: string;
  time?: string;
  sections: CueSection[];
}
export interface Deck { title: string; cards: CueCard[] }

// Keep structure recognition outside CommonMark backtick/tilde fences. An opening
// fence can only be closed by the same character and at least the same length.
function scan(markdown: string) {
  let fence: { char: string; length: number } | undefined;
  let comment = false;
  return markdown.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n').map(raw => {
    if (fence) {
      const close = raw.match(/^ {0,3}(`{3,}|~{3,})\s*$/);
      if (close && close[1][0] === fence.char && close[1].length >= fence.length) fence = undefined;
      return { text: raw, structural: false };
    }
    // Strip comments before looking for headings or dividers, retaining newlines.
    let text = '';
    let rest = raw;
    while (rest) {
      if (comment) {
        const end = rest.indexOf('-->');
        if (end < 0) break;
        comment = false;
        rest = rest.slice(end + 3);
      } else {
        const start = rest.indexOf('<!--');
        if (start < 0) { text += rest; break; }
        text += rest.slice(0, start);
        rest = rest.slice(start + 4);
        comment = true;
      }
    }
    const open = text.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (open && !(open[1][0] === '`' && open[2].includes('`'))) {
      fence = { char: open[1][0], length: open[1].length };
      return { text, structural: false };
    }
    return { text, structural: true };
  });
}

const kinds = new Set<CueKind>(['SAY', 'PREDICT', 'VERIFY', 'DECISION', 'DO', 'CODE']);

/** Parse a cue deck without executing or interpreting instructions in its content. */
export function parseDeck(markdown: string): Deck {
  const lines = scan(markdown);
  let title = '';
  let seenCard = false;
  const chunks: typeof lines[] = [[]];
  for (const line of lines) {
    if (line.structural && /^ {0,3}---[\t ]*$/.test(line.text)) {
      if (chunks.at(-1)!.some(l => l.text.trim())) chunks.push([]);
      continue;
    }
    if (line.structural && /^ {0,3}##\s+/.test(line.text)) seenCard = true;
    if (!seenCard && !title && line.structural && /^ {0,3}#\s+/.test(line.text)) {
      title = line.text.replace(/^ {0,3}#\s+/, '').replace(/\s+#+\s*$/, '').trim();
      continue;
    }
    chunks.at(-1)!.push(line);
  }
  const cards = chunks.filter(chunk => chunk.some(l => l.text.trim())).map((chunk, index): CueCard => {
    const headerIndex = chunk.findIndex(l => l.structural && /^ {0,3}##\s+/.test(l.text));
    const heading = headerIndex >= 0 ? chunk[headerIndex].text.replace(/^ {0,3}##\s+/, '').replace(/\s+#+\s*$/, '').trim() : '';
    const numbered = heading.match(/^([\da-z]+)\s+[—–-]\s+(.+)$/i);
    const number = numbered?.[1] ?? String(index + 1).padStart(2, '0');
    const cardTitle = numbered?.[2] ?? (heading || `Card ${index + 1}`);
    let phase: string | undefined;
    let time: string | undefined;
    let metadataIndex = -1;
    if (headerIndex >= 0) {
      let i = headerIndex + 1;
      while (i < chunk.length && !chunk[i].text.trim()) i++;
      if (chunk[i]?.structural && /^\s*>\s?/.test(chunk[i].text)) {
        metadataIndex = i;
        const meta = chunk[i].text.replace(/^\s*>\s?/, '').trim();
        const [first, ...remaining] = meta.split(/\s*·\s*/);
        phase = first || undefined;
        time = remaining.join(' · ') || undefined;
      }
    }
    const sections: CueSection[] = [];
    let kind: CueKind = 'FREE';
    let buffer: string[] = [];
    function flush() {
      const content = buffer.join('\n').trim();
      if (content) sections.push({ kind, markdown: content });
      buffer = [];
    }
    chunk.forEach((line, i) => {
      if (i === headerIndex || i === metadataIndex) return;
      const section = line.structural ? line.text.match(/^ {0,3}###\s+(.+?)\s*#*$/) : null;
      const nextKind = section?.[1].toUpperCase() as CueKind | undefined;
      if (nextKind && kinds.has(nextKind)) { flush(); kind = nextKind; }
      else if (section) { flush(); kind = 'FREE'; buffer.push(line.text); }
      else buffer.push(line.text);
    });
    flush();
    return { id: `${index}:${number}`, number, title: cardTitle, phase, time, sections };
  });
  return { title, cards };
}

export function cardPreview(card: CueCard): string {
  const section = card.sections.find(s => ['SAY', 'PREDICT', 'VERIFY', 'DECISION', 'DO', 'FREE'].includes(s.kind));
  return (section?.markdown ?? '').replace(/[`*#\[\]>]/g, '').replace(/\s+/g, ' ').replace(/^-\s*/, '').slice(0, 120);
}
