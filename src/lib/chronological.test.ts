import { describe, expect, it } from 'vitest';
import { parseDeck } from './parseDeck';
import { isHighlightedLine, parseCodeMeta } from './codeMeta';
import { clampPosition, deckProgress, moveBlock } from './navigation';
import { restoreState } from './storage';
import { exampleV2Markdown } from '../data/exampleV2';
import { blockPresentation } from './blockPresentation';
import { formatElapsed } from '../hooks/useStopwatch';

describe('chronological v2 parsing', () => {
  it('keeps every repeated block and subtype in source order, including empty actions', () => {
    const deck = parseDeck('## 01 — Test\n### SAY\nFirst\n### ACTION:OPEN_FILE\n`/src/app.ts`\n### SAY\nSecond\n### EDIT: INSERT\nNew code\n### PREDICT\nPrediction one\n### ACTION: SAVE_FILE\n### PREDICT\nPrediction two\n### CHECK\n- [ ] First check\n### EDIT: REPLACE\nReplacement\n### CHECK\n- [ ] Final check');
    expect(deck.cards[0].blocks.map(block => [block.type, block.subtype])).toEqual([
      ['SAY', undefined], ['ACTION', 'OPEN_FILE'], ['SAY', undefined], ['EDIT', 'INSERT'], ['PREDICT', undefined], ['ACTION', 'SAVE_FILE'], ['PREDICT', undefined], ['CHECK', undefined], ['EDIT', 'REPLACE'], ['CHECK', undefined],
    ]);
    expect(new Set(deck.cards[0].blocks.map(block => block.id)).size).toBe(10);
    expect(deck.cards[0].blocks[5].markdown).toBe('');
  });

  it('extracts SHOW metadata before code and leaves identical lines inside fences alone', () => {
    const source = '## 01 — Inspect\n### SHOW\n- File: `/src/math.ts`\n- Symbol: `sum`\n- Lines: 22–30\n\nAn important note.\n\n```ts {2,6-9} startLine=22\nconst literal = `\n- File: /do-not-extract.ts\n---\n## Fake card\n### ACTION: DELETE_FILE\n`;\n```';
    const block = parseDeck(source).cards[0].blocks[0];
    expect(block.type).toBe('SHOW');
    expect(block.metadata).toEqual({ file: '/src/math.ts', symbol: 'sum', lines: '22–30' });
    expect(block.markdown).toContain('An important note.');
    expect(block.markdown).toContain('```ts {2,6-9} startLine=22');
    expect(block.markdown).toContain('- File: /do-not-extract.ts');
    expect(parseDeck(source).cards).toHaveLength(1);
  });

  it('extracts EDIT file, symbol and target for all operations', () => {
    for (const operation of ['INSERT', 'REPLACE', 'DELETE', 'APPEND']) {
      const block = parseDeck(`## 01 — Edit\n### EDIT: ${operation}\n- File: /prisma/schema.prisma\n- Symbol: Invoice\n- Target: Before the relation\n\n\`\`\`diff\n-old\n+new\n\`\`\``).cards[0].blocks[0];
      expect(block).toMatchObject({ type: 'EDIT', subtype: operation, metadata: { file: '/prisma/schema.prisma', symbol: 'Invoice', target: 'Before the relation' } });
      expect(block.markdown).not.toContain('- File:');
      expect(block.markdown).toContain('-old\n+new');
    }
  });

  it('separates heading and metadata references, preserving order and source IDs', () => {
    const deck = parseDeck('## REF 01 — Prep\n### CHECK\n- [ ] Mic\n---\n## 01 — Main\n### SAY\nStart\n---\n## 00B — Data\n> Reference · Seeded Data\n### DO\nLook here\n---\n## 02 — Refactor safely\n### SAY\nContinue');
    expect(deck.cards.map(card => card.number)).toEqual(['01', '02']);
    expect(deck.references.map(card => card.number)).toEqual(['REF 01', '00B']);
    expect(deck.references[0]).toMatchObject({ title: 'Prep', isReference: true, sourceIndex: 0 });
    expect(deck.cards[0].id).toBe('1:01');
    expect(deck.cards[1].sourceIndex).toBe(3);
  });

  it('does not confuse Refactor titles with REF cards and handles references-only decks', () => {
    expect(parseDeck('## Refactor pricing\n### SAY\nHello').cards).toHaveLength(1);
    const deck = parseDeck('## REF 01 — Notes\n### SAY\nReference');
    expect(deck.cards).toEqual([]);
    expect(deck.references).toHaveLength(1);
  });

  it('supports all v1 types unchanged and retains legacy #### headers', () => {
    const deck = parseDeck('## 01 — Legacy\n### DO\nClick\n### CODE\n#### `/src/app.ts` · 1/2\n```tsx\n<App />\n```\n### DECISION\nA choice\n### VERIFY\nIt works');
    expect(deck.cards[0].blocks.map(block => block.type)).toEqual(['DO', 'CODE', 'DECISION', 'VERIFY']);
    expect(deck.cards[0].blocks[1].markdown).toContain('#### `/src/app.ts` · 1/2');
  });

  it('leaves metadata following a code fence as ordinary content', () => {
    const block = parseDeck('## 01 — Inspect\n### SHOW\n```ts\nconst n = 1;\n```\n- File: /a-note.ts').cards[0].blocks[0];
    expect(block.metadata).toEqual({});
    expect(block.markdown).toContain('- File: /a-note.ts');
  });

  it('has icons and fallback styles for every type and unknown actions', () => {
    for (const block of parseDeck(exampleV2Markdown).cards.flatMap(card => card.blocks)) {
      expect(blockPresentation(block).icon).toBeTruthy();
      expect(blockPresentation(block).label).toBeTruthy();
    }
    expect(blockPresentation({ type: 'ACTION', subtype: 'CUSTOM_ACTION' })).toMatchObject({ label: 'CUSTOM_ACTION', compact: true, tone: 'action' });
    expect(blockPresentation({ type: 'ACTION', subtype: 'SAVE_ALL' }).tone).toBe('save');
    expect(blockPresentation({ type: 'VERIFY' }).compact).toBe(true);
    expect(blockPresentation({ type: 'DECISION' }).compact).toBe(true);
  });
});

describe('fence metadata', () => {
  it('supports discontiguous relative ranges with independent source line numbers', () => {
    const meta = parseCodeMeta('{2,6-9} startLine=22');
    expect(meta.startLine).toBe(22);
    expect([1, 2, 3, 5, 6, 8, 9, 10].map(line => isHighlightedLine(line, meta))).toEqual([false, true, false, false, true, true, true, false]);
    expect(parseCodeMeta('startLine=23 {3,5}')).toEqual({ startLine: 23, highlightRanges: [[3, 3], [5, 5]] });
  });
  it('ignores malformed ranges without allocating enormous arrays', () => {
    expect(parseCodeMeta()).toEqual({ startLine: 1, highlightRanges: [] });
    expect(parseCodeMeta('{0,9-2,nope,2-4} startLine=0')).toEqual({ startLine: 1, highlightRanges: [[2, 4]] });
    expect(parseCodeMeta('{1-999999999}').highlightRanges).toHaveLength(1);
    expect(parseCodeMeta('startLine=-2').startLine).toBe(1);
  });
});

const navigationDeck = parseDeck('## REF 01 — Outside\n### CHECK\nReference\n---\n## 01 — First\n### SAY\nA\n### ACTION: SAVE_FILE\nB\n---\n## 02 — Last\n### SAY\nC\n### CHECK\nD');

describe('block navigation and progress', () => {
  it('moves within cards and crosses card boundaries in both directions', () => {
    const cards = navigationDeck.cards;
    expect(moveBlock(cards, { cardIndex: 0, blockIndex: 0 }, 1)).toEqual({ cardIndex: 0, blockIndex: 1 });
    expect(moveBlock(cards, { cardIndex: 0, blockIndex: 1 }, 1)).toEqual({ cardIndex: 1, blockIndex: 0 });
    expect(moveBlock(cards, { cardIndex: 1, blockIndex: 0 }, -1)).toEqual({ cardIndex: 0, blockIndex: 1 });
    expect(moveBlock(cards, { cardIndex: 0, blockIndex: 0 }, -1)).toEqual({ cardIndex: 0, blockIndex: 0 });
    expect(moveBlock(cards, { cardIndex: 1, blockIndex: 1 }, 1)).toEqual({ cardIndex: 1, blockIndex: 1 });
  });
  it('counts main blocks only and safely handles empty cards and decks', () => {
    expect(deckProgress(navigationDeck.cards, { cardIndex: 0, blockIndex: 0 })).toBe(25);
    expect(deckProgress(navigationDeck.cards, { cardIndex: 1, blockIndex: 1 })).toBe(100);
    expect(deckProgress([], { cardIndex: 99, blockIndex: 99 })).toBe(0);
    expect(clampPosition([], { cardIndex: 99, blockIndex: -1 })).toEqual({ cardIndex: 0, blockIndex: 0 });
    expect(moveBlock(parseDeck('## 01 — Empty\n---\n## 02 — Full\n### SAY\nHi').cards, { cardIndex: 0, blockIndex: 0 }, 1)).toEqual({ cardIndex: 1, blockIndex: 0 });
  });
});

describe('saved state migration', () => {
  const markdown = '## REF 01 — Outside\n### CHECK\nReference\n---\n## 01 — First\n### SAY\nA\n### ACTION: SAVE_FILE\nB\n---\n## 02 — Last\n### SAY\nC';
  it('migrates legacy source indexes and preserves checklist keys and preferences', () => {
    const state = restoreState({ markdown, index: 2, theme: 'light', fontSize: 30, checks: { '1:01:0:0': true } });
    expect(state).toMatchObject({ index: 1, blockIndex: 0, theme: 'light', fontSize: 30, positionVersion: 2, checks: { '1:01:0:0': true } });
    expect(restoreState({ markdown, index: 0 }).index).toBe(0);
  });
  it('restores a v2 block without remigrating it, and validates settings', () => {
    const state = restoreState({ markdown, positionVersion: 2, index: 0, blockIndex: 1, settings: { lineNumbers: false, smoothScroll: false, reminders: { saveFile: false } } });
    expect(state.blockIndex).toBe(1);
    expect(state.settings).toMatchObject({ lineNumbers: false, smoothScroll: false, reminders: { saveFile: false, avoidSilence: true } });
    expect(restoreState({ markdown, positionVersion: 2, index: 99, blockIndex: 99 })).toMatchObject({ index: 1, blockIndex: 0 });
  });
  it('formats the manual timer without affecting navigation', () => {
    expect(formatElapsed(0)).toBe('00:00');
    expect(formatElapsed(65432)).toBe('01:05');
    expect(formatElapsed(3661000)).toBe('1:01:01');
  });
});
