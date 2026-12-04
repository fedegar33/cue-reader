import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseDeck } from './parseDeck';
import { actionOperations, codeOperations } from './scriptTypes';
import { moveBlock, deckProgress } from './navigation';

const recording = (blocks: string) => `# Task\n\n## Phase: Implement\n\n### Card: One intention\n\n> Duration: 40s\n\n${blocks}`;
const source = readFileSync(new URL('../../examples/ledgercart-example.md', import.meta.url), 'utf8');

describe('recording script contract', () => {
  it('loads the complete representative excerpt with timed phases and untimed references', () => {
    const deck = parseDeck(source);
    expect(deck.diagnostics).toEqual([]);
    expect(deck.format).toBe('recording');
    expect(deck.title).toBe('LedgerCart Billing Reconciliation — excerpt');
    expect(deck.cards).toHaveLength(21);
    expect(deck.references).toHaveLength(2);
    expect(deck.sections.map(section => [section.kind, section.title])).toEqual([
      ['reference', 'Preparation'], ['phase', 'Introduction'], ['phase', 'Diagnose'], ['phase', 'Unify pricing'],
      ['phase', 'Reconcile historical data'], ['phase', 'Surface & verify'], ['phase', 'Epilogue'], ['reference', 'Post-recording'],
    ]);
    expect(deck.sections[2].cards).toEqual(deck.cards.slice(1, 8));
    expect(deck.cards[0]).toMatchObject({ title: 'Introduce the problem', phase: 'Introduction', durationSeconds: 50, blocks: [{ type: 'SAY' }] });
    expect(deck.cards.every(card => card.durationSeconds! > 0 && !card.isReference)).toBe(true);
    expect(deck.references.map(card => card.durationSeconds)).toEqual([undefined, undefined]);
    expect(new Set([...deck.cards, ...deck.references].flatMap(card => card.blocks.map(block => block.id))).size).toBe(60);
  });

  it('preserves full narration and repeated blocks in recording sequence', () => {
    const deck = parseDeck(recording('#### SAY\nFirst **decision** and `symbol`.\n\nSecond paragraph.\n#### ACTION: SAVE_FILE\n`src/a.ts`\n#### SAY\nAnother complete sentence.\n#### TALKING_POINTS\n- **Short cue**\n#### EXPECT\n- Output\n#### TALKING_POINTS: WHILE_WAITING\n- Keep explaining.'));
    expect(deck.diagnostics).toEqual([]);
    expect(deck.cards[0].blocks.map(block => [block.type, block.subtype])).toEqual([
      ['SAY', undefined], ['ACTION', 'SAVE_FILE'], ['SAY', undefined], ['TALKING_POINTS', undefined], ['EXPECT', undefined], ['TALKING_POINTS', 'WHILE_WAITING'],
    ]);
    expect(deck.cards[0].blocks[0].markdown).toBe('First **decision** and `symbol`.\n\nSecond paragraph.');
  });

  it('extracts action target and location without corrupting inline Markdown', () => {
    const block = parseDeck(recording('#### ACTION: CLICK\n- Target: `Inspect` on row `A05`\n- Where: **Chrome**, right side of row')).cards[0].blocks[0];
    expect(block).toMatchObject({ type: 'ACTION', subtype: 'CLICK', markdown: '', metadata: { target: '`Inspect` on row `A05`', where: '**Chrome**, right side of row' } });
  });

  it.each(codeOperations)('supports CODE: %s and preserves snippet whitespace and fence metadata', operation => {
    const snippet = '  const total = 1;  \n\treturn total;\n\n';
    const deck = parseDeck(recording(`#### CODE: ${operation}\n- File: \`src/math.ts\`\n- Target: \`calculateTotal\`\n- Lines: 22-24\n\n\`\`\`ts {2} startLine=22\n${snippet}\`\`\``));
    expect(deck.diagnostics).toEqual([]);
    expect(deck.cards[0].blocks[0]).toMatchObject({ type: 'CODE', subtype: operation, metadata: { file: 'src/math.ts', target: 'calculateTotal', lines: '22-24' }, markdown: `\`\`\`ts {2} startLine=22\n${snippet}\`\`\`` });
  });

  it.each(actionOperations)('supports ACTION: %s', operation => {
    const body = operation === 'RUN_COMMAND' ? '```bash\nnpm test\n```' : '`unambiguous target`';
    expect(parseDeck(recording(`#### ACTION: ${operation}\n${body}`)).diagnostics).toEqual([]);
  });

  it('does not parse headings, separators, comments or metadata inside source fences', () => {
    const literal = '~~~md\n# Literal task\n## Phase: Fake\n### Card: Fake\n#### EXPECT\n- File: literal.md\n<!-- preserve -->\n---\n~~~';
    const deck = parseDeck(recording(`#### CODE: INSERT\n- File: example.md\n- Target: End of file\n${literal}\n\n### Card: Continue\n> Duration: 10s\n#### SAY\nContinue.`));
    expect(deck.diagnostics).toEqual([]);
    expect(deck.cards).toHaveLength(2);
    expect(deck.cards[0].blocks[0].markdown).toBe(literal);
  });

  it('supports optional separators, CRLF, BOM and closing heading markers', () => {
    const markdown = recording('#### SAY ####\nHello.\n---\n### Card: Next ###\n> Duration: 5s\n#### SAY\nNext.\n---');
    const deck = parseDeck(`\uFEFF${markdown.replace(/\n/g, '\r\n')}`);
    expect(deck.diagnostics).toEqual([]);
    expect(deck.cards.map(card => card.title)).toEqual(['One intention', 'Next']);
  });

  it('reports unknown blocks at their original line and keeps their text available', () => {
    const deck = parseDeck('# Task\n## Phase: Work\n### Card: Explain\n> Duration: 10s\n#### SURPRISE\nDo not lose this.\n#### SAY\nContinue.');
    expect(deck.diagnostics).toEqual([{ line: 5, message: expect.stringContaining('Unknown block “SURPRISE”') }]);
    expect(deck.cards[0].blocks[0].markdown).toContain('Do not lose this.');
    expect(deck.cards[0].blocks[1].type).toBe('SAY');
  });

  it.each(['#### ACTION: TELEPORT\nSomewhere', '#### CODE: UPDATE\n- File: a.ts\n- Target: f\n```ts\nf();\n```', '#### TALKING_POINTS: LATER\n- A cue', '#### SAY: SHORT\nHello', '#### EXPECT: SUCCESS\nTests'])('rejects unsupported operations and modifiers: %s', block => {
    expect(parseDeck(recording(block)).diagnostics.some(error => /Unsupported|does not accept/.test(error.message))).toBe(true);
  });

  it.each(['', '> Duration: 0s', '> Duration: -1s', '> Duration: 1.5s', '> Duration: 10m', '> Duration: 999999999999999999s'])('rejects missing or invalid durations: %s', duration => {
    const deck = parseDeck(`# Task\n## Phase: Work\n### Card: Explain\n${duration}\n#### SAY\nHello`);
    expect(deck.diagnostics).toContainEqual({ line: 3, message: expect.stringContaining('requires > Duration') });
  });

  it('validates title, card uniqueness, code anchors, language fences and command fences', () => {
    const duplicate = '\n### Card: One intention\n> Duration: 10s\n#### SAY\nAgain.';
    expect(parseDeck(recording('#### SAY\nHello') + duplicate).diagnostics[0].message).toContain('Duplicate card title');
    expect(parseDeck(recording('#### CODE: REPLACE\nNo source')).diagnostics.map(error => error.message)).toEqual([
      'CODE requires a File metadata line.', 'CODE requires a Target metadata line.', 'CODE requires a fenced source snippet with a language identifier.',
    ]);
    expect(parseDeck(recording('#### ACTION: RUN_COMMAND\n`npm test`')).diagnostics[0].message).toContain('fenced bash');
    expect(parseDeck(recording('#### SAY\nHello').replace('# Task\n', '')).diagnostics[0].message).toContain('H1 task title');
    expect(parseDeck(recording('#### SAY\nHello') + '\n# Another title').diagnostics.some(error => error.message.includes('exactly one H1'))).toBe(true);
  });

  it('reports unterminated fences and malformed hierarchy rather than accepting a partial script', () => {
    const deck = parseDeck(recording('#### CODE: INSERT\n- File: a.ts\n- Target: f\n```ts\nconst n = 1;\n### Card: Hidden'));
    expect(deck.cards).toHaveLength(1);
    expect(deck.diagnostics).toContainEqual({ line: 12, message: expect.stringContaining('Unclosed code fence') });
    expect(parseDeck('# Task\n### Card: Orphan\n#### SAY\nHello').diagnostics.some(error => error.line === 2)).toBe(true);
    expect(parseDeck(recording('##### Extra heading\nContent')).diagnostics.some(error => error.message.includes('Only supported'))).toBe(true);
  });

  it('keeps references outside manual navigation and progress, including references-only scripts', () => {
    const deck = parseDeck(source);
    expect(moveBlock(deck.cards, { cardIndex: 20, blockIndex: 0 }, 1)).toEqual({ cardIndex: 20, blockIndex: 0 });
    expect(deckProgress(deck.cards, { cardIndex: 20, blockIndex: 0 })).toBe(100);
    const referenceOnly = parseDeck('# Task\n## Reference: Preparation\n### Card: Before recording\n#### EXPECT\n- Check audio.');
    expect(referenceOnly.diagnostics).toEqual([]);
    expect(referenceOnly.cards).toEqual([]);
    expect(referenceOnly.references).toHaveLength(1);
    expect(deckProgress(referenceOnly.cards, { cardIndex: 0, blockIndex: 0 })).toBe(0);
  });
});
