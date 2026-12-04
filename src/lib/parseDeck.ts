import { actionOperations, codeOperations } from './scriptTypes';
import type { BlockMetadata, BlockType, Deck, ScriptBlock, ScriptCard, ScriptSection } from './scriptTypes';
export type { BlockMetadata, BlockType, Deck, ScriptBlock, ScriptCard } from './scriptTypes';
export type CueCard = ScriptCard;

type Line = { text: string; structural: boolean; number: number; fence?: 'open' | 'close' };

// A fence only closes with its own character and at least its opening length.
function scan(markdown: string): Line[] {
  let fence: { char: string; length: number } | undefined;
  let comment = false;
  return markdown.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n').map((raw, index): Line => {
    const number = index + 1;
    if (fence) {
      const close = raw.match(/^ {0,3}(`{3,}|~{3,})\s*$/);
      const closing = close && close[1][0] === fence.char && close[1].length >= fence.length;
      if (closing) fence = undefined;
      return { text: raw, structural: false, number, ...(closing ? { fence: 'close' } : {}) };
    }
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
      return { text, structural: false, number, fence: 'open' };
    }
    return { text, structural: true, number };
  });
}

const blockTypes = new Set<BlockType>(['SAY', 'PREDICT', 'ACTION', 'SHOW', 'EDIT', 'CHECK', 'DO', 'CODE', 'DECISION', 'VERIFY']);

function extractBlockContent(lines: Line[], type: BlockType) {
  const metadata: BlockMetadata = {};
  let beforeCode = true;
  const body = lines.filter(line => {
    if (!line.structural) beforeCode = false;
    if (!beforeCode || !['SHOW', 'EDIT', 'CODE', 'ACTION'].includes(type)) return true;
    const match = line.text.match(/^\s*[-*+]\s+(?:\*\*)?(File|Symbol|Lines|Target|Where):(?:\*\*)?\s*(.*?)\s*$/i);
    if (!match) return true;
    if (type === 'ACTION' && !['target', 'where'].includes(match[1].toLowerCase())) return true;
    const key = match[1].toLowerCase() as keyof BlockMetadata;
    const value = (type === 'ACTION' ? match[2] : match[2].replace(/^`([^`]+)`$/, '$1')).trim();
    if (value) metadata[key] = value;
    return false;
  });
  return { markdown: body.map(line => line.text).join('\n').trim(), metadata };
}

/** Choose by structural headings, never by strings embedded in source fences. */
export function parseDeck(markdown: string): Deck {
  const lines = scan(markdown);
  const recording = lines.some(line => line.structural && /^ {0,3}(?:##\s+(?:Phase|Reference)\s*:|###\s+Card\s*:|####\s+(?:SAY|ACTION|TALKING_POINTS|EXPECT)(?:\s|:|$))/i.test(line.text));
  return recording ? parseRecordingDeck(lines) : parseLegacyDeck(lines);
}

function parseRecordingDeck(lines: Line[]): Deck {
  const deck: Deck = { title: '', cards: [], references: [], sections: [], diagnostics: [], format: 'recording' };
  const report = (line: number, message: string) => deck.diagnostics.push({ line, message });
  let section: ScriptSection | undefined;
  let card: ScriptCard | undefined;
  let blockHeading: { type: BlockType; subtype?: string; line: number } | undefined;
  let buffer: Line[] = [];
  let durationAllowed = false;
  let titleCount = 0;
  let sourceIndex = 0;
  let cardLine = 1;
  const primaryTypes = new Set(['SAY', 'ACTION', 'CODE', 'TALKING_POINTS', 'EXPECT']);

  function flushBlock() {
    if (!card) { buffer = []; return; }
    const type = blockHeading?.type ?? 'FREE';
    const content = extractBlockContent(buffer, type);
    if (!blockHeading && !content.markdown) { buffer = []; return; }
    const line = blockHeading?.line ?? buffer.find(item => item.text.trim())?.number ?? 1;
    if (!blockHeading) report(line, 'Content inside a card must follow a supported #### block heading.');
    if (!content.markdown && !Object.keys(content.metadata).length) report(line, `${type} must have content.`);
    if (type === 'CODE') {
      for (const field of ['file', 'target'] as const) {
        if (!content.metadata[field]) report(line, `CODE requires a ${field === 'file' ? 'File' : 'Target'} metadata line.`);
      }
      if (!buffer.some(item => item.fence === 'open' && /^ {0,3}(?:`{3,}|~{3,})[^\s`~{]+/.test(item.text))) report(line, 'CODE requires a fenced source snippet with a language identifier.');
    }
    if (type === 'ACTION' && blockHeading?.subtype === 'RUN_COMMAND' && !buffer.some(item => item.fence === 'open' && /^ {0,3}(?:`{3,}|~{3,})bash(?:\s|$)/.test(item.text))) report(line, 'RUN_COMMAND requires a fenced bash command.');
    card.blocks.push({ id: `${card.id}:${card.blocks.length}`, type, ...(blockHeading?.subtype ? { subtype: blockHeading.subtype } : {}), ...content, sourceLine: line } as ScriptBlock);
    buffer = [];
    blockHeading = undefined;
  }

  function finishCard() {
    flushBlock();
    if (card && !card.isReference && card.durationSeconds === undefined) report(cardLine, `Card “${card.title}” requires > Duration: <positive seconds>s immediately after its heading.`);
    if (card && !card.blocks.length) report(cardLine, `Card “${card.title}” needs at least one content block.`);
    card = undefined;
  }

  for (const line of lines) {
    if (line.structural && /^ {0,3}---[\t ]*$/.test(line.text)) continue;
    const heading = line.structural ? line.text.match(/^ {0,3}(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/) : null;
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      if (level === 1) {
        finishCard();
        titleCount++;
        if (!deck.title) deck.title = text;
        if (titleCount > 1) report(line.number, 'The script must have exactly one H1 task title.');
        if (section) report(line.number, 'The task title must precede all sections.');
        continue;
      }
      if (level === 2) {
        finishCard();
        const match = text.match(/^(Phase|Reference):\s*(.+)$/i);
        if (!match) { report(line.number, 'Use ## Phase: <name> or ## Reference: <name>.'); section = undefined; continue; }
        section = { id: `section:${deck.sections.length}`, title: match[2], kind: match[1].toLowerCase() === 'phase' ? 'phase' : 'reference', cards: [], sourceLine: line.number };
        deck.sections.push(section);
        continue;
      }
      if (level === 3) {
        finishCard();
        const match = text.match(/^Card:\s*(.+)$/i);
        if (!match || !section) { report(line.number, 'Use ### Card: <title> inside a Phase or Reference section.'); continue; }
        if (section.cards.some(item => item.title === match[1])) report(line.number, `Duplicate card title “${match[1]}” within ${section.title}.`);
        const isReference = section.kind === 'reference';
        const number = isReference ? `REF ${String(deck.references.length + 1).padStart(2, '0')}` : String(deck.cards.length + 1).padStart(2, '0');
        card = { id: `${sourceIndex}:${number}`, number, title: match[1], phase: section.title, sectionId: section.id, sourceIndex: sourceIndex++, isReference, blocks: [] };
        cardLine = line.number;
        section.cards.push(card);
        (isReference ? deck.references : deck.cards).push(card);
        durationAllowed = true;
        continue;
      }
      if (level === 4 && card) {
        flushBlock();
        durationAllowed = false;
        const match = text.match(/^([A-Z_]+)(?:\s*:\s*(.+))?$/i);
        const type = match?.[1].toUpperCase();
        const subtype = match?.[2]?.trim().toUpperCase();
        if (!type || !primaryTypes.has(type)) {
          report(line.number, `Unknown block “${text}”. Supported blocks: SAY, ACTION, CODE, TALKING_POINTS, EXPECT.`);
          blockHeading = { type: 'FREE', line: line.number };
          buffer.push(line);
          continue;
        }
        blockHeading = { type: type as BlockType, subtype, line: line.number };
        if (type === 'ACTION' && !actionOperations.some(operation => operation === subtype)) report(line.number, `Unsupported ACTION operation “${subtype ?? '(missing)'}”.`);
        if (type === 'CODE' && !codeOperations.some(operation => operation === subtype)) report(line.number, `Unsupported CODE operation “${subtype ?? '(missing)'}”.`);
        if (type === 'TALKING_POINTS' && subtype && subtype !== 'WHILE_WAITING') report(line.number, `Unsupported TALKING_POINTS modifier “${subtype}”.`);
        if ((type === 'SAY' || type === 'EXPECT') && subtype) report(line.number, `${type} does not accept a modifier.`);
        continue;
      }
      report(line.number, 'Only supported #### block headings are allowed inside cards.');
    }
    if (!line.text.trim() && !blockHeading) continue;
    if (card && durationAllowed) {
      durationAllowed = false;
      const duration = line.structural ? line.text.match(/^\s*>\s*Duration:\s*([1-9]\d*)s\s*$/i) : null;
      if (duration && Number.isSafeInteger(Number(duration[1]))) {
        if (card.isReference) report(line.number, 'Reference cards omit duration.');
        else { card.durationSeconds = Number(duration[1]); card.time = `~${duration[1]}s`; }
        continue;
      }
    }
    if (card) buffer.push(line);
    else if (line.text.trim()) report(line.number, 'Place content inside a card and a supported block.');
  }
  finishCard();
  if (!titleCount) report(1, 'The script requires one H1 task title.');
  for (const item of deck.sections) if (!item.cards.length) report(item.sourceLine, `Section “${item.title}” has no cards.`);
  let unclosedFence: Line | undefined;
  for (const line of lines) {
    if (line.fence === 'open') unclosedFence = line;
    if (line.fence === 'close') unclosedFence = undefined;
  }
  if (unclosedFence) report(unclosedFence.number, 'Unclosed code fence; subsequent cards may be inside the snippet.');
  deck.diagnostics.sort((a, b) => a.line - b.line);
  return deck;
}

/** Legacy v1/v2 keep their original source IDs and chronological arrays. */
function parseLegacyDeck(lines: Line[]): Deck {
  let title = '';
  let seenCard = false;
  const chunks: Line[][] = [[]];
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

  const allCards = chunks.filter(chunk => chunk.some(l => l.text.trim())).map((chunk, sourceIndex): ScriptCard => {
    const headerIndex = chunk.findIndex(l => l.structural && /^ {0,3}##\s+/.test(l.text));
    const heading = headerIndex >= 0 ? chunk[headerIndex].text.replace(/^ {0,3}##\s+/, '').replace(/\s+#+\s*$/, '').trim() : '';
    const numbered = heading.match(/^((?:REF\s+)?[\da-z]+)\s+[—–-]\s+(.+)$/i);
    const number = numbered?.[1] ?? String(sourceIndex + 1).padStart(2, '0');
    const cardTitle = numbered?.[2] ?? (heading || `Card ${sourceIndex + 1}`);
    // Source indexes intentionally stay stable when references leave the main
    // sequence, preserving v1 checklist keys and enabling position migration.
    const id = `${sourceIndex}:${number}`;
    let phase: string | undefined;
    let time: string | undefined;
    let metadataIndex = -1;
    if (headerIndex >= 0) {
      let i = headerIndex + 1;
      while (i < chunk.length && !chunk[i].text.trim()) i++;
      if (chunk[i]?.structural && /^\s*>\s?/.test(chunk[i].text)) {
        metadataIndex = i;
        const [first, ...remaining] = chunk[i].text.replace(/^\s*>\s?/, '').trim().split(/\s*·\s*/);
        phase = first || undefined;
        time = remaining.join(' · ') || undefined;
      }
    }

    const blocks: ScriptBlock[] = [];
    let type: BlockType = 'FREE';
    let subtype: string | undefined;
    let buffer: Line[] = [];
    let explicitHeading = false;
    function flush() {
      const content = extractBlockContent(buffer, type);
      if (explicitHeading || content.markdown) {
        blocks.push({ id: `${id}:${blocks.length}`, type, ...(subtype ? { subtype } : {}), ...content } as ScriptBlock);
      }
      buffer = [];
    }
    chunk.forEach((line, i) => {
      if (i === headerIndex || i === metadataIndex) return;
      const section = line.structural ? line.text.match(/^ {0,3}###\s+(.+?)(?:\s+#+)?\s*$/) : null;
      if (!section) { buffer.push(line); return; }
      flush();
      const header = section[1].match(/^([A-Z]+)(?:\s*:\s*(.+?))?$/i);
      const nextType = header?.[1].toUpperCase() as BlockType | undefined;
      if (nextType && blockTypes.has(nextType)) {
        type = nextType;
        subtype = header?.[2]?.trim().toUpperCase();
        explicitHeading = true;
      } else {
        type = 'FREE'; subtype = undefined; explicitHeading = false;
        buffer.push(line);
      }
    });
    flush();
    return { id, number, title: cardTitle, phase, time, sourceIndex, isReference: /^REF(?:\b|(?=\d))/i.test(heading) || /^Reference\b/i.test(phase ?? ''), blocks };
  });
  return { title, cards: allCards.filter(card => !card.isReference), references: allCards.filter(card => card.isReference), sections: [], diagnostics: [], format: 'legacy' };
}

export function cardPreview(card: ScriptCard): string {
  const block = card.blocks.find(block => block.type === 'SAY') ?? card.blocks.find(block => block.type !== 'CODE' && block.type !== 'EDIT' && block.type !== 'SHOW');
  return (block?.markdown ?? '').replace(/[`*#[\]>]/g, '').replace(/\s+/g, ' ').replace(/^-\s*/, '').slice(0, 120);
}
