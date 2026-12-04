import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseDeck } from './parseDeck';
import { exampleMarkdown } from '../data/example';

describe('parseDeck', () => {
  it('extracts global title, numbered card headings, phase, time and sections', () => {
    const deck = parseDeck('# Deck Title\n\n## 00B — Cheat Sheet\n> Phase 2: Unify Pricing · ~11:50\n\n### SAY\nHello **world**.\n### DO\n- Click here\n---\n## 02 — Done\n### VERIFY\nIt worked.');
    expect(deck.title).toBe('Deck Title');
    expect(deck.cards).toHaveLength(2);
    expect(deck.cards[0]).toMatchObject({ number: '00B', title: 'Cheat Sheet', phase: 'Phase 2: Unify Pricing', time: '~11:50', blocks: [{ type: 'SAY', markdown: 'Hello **world**.' }, { type: 'DO', markdown: '- Click here' }] });
    expect(deck.cards[1].blocks[0].type).toBe('VERIFY');
  });

  it('ignores dividers, headings and comment-like text inside backtick fences', () => {
    const code = '```ts\nconst note = "<!-- keep -->";\n---\n## Fake card\n### SAY\n```';
    const deck = parseDeck(`## 01 — First\n### CODE\n${code}\n---\n## 02 — Second`);
    expect(deck.cards).toHaveLength(2);
    expect(deck.cards[0].blocks).toMatchObject([{ type: 'CODE', markdown: code }]);
  });

  it('supports tilde fences, longer fences, and shorter or mismatched inner fences', () => {
    for (const [opening, inner, closing] of [['````ts', '```', '````'], ['~~~~ts', '~~~', '~~~~'], ['~~~ts', '```', '~~~']]) {
      const code = `${opening}\n${inner}\n---\n### VERIFY\n${closing}`;
      expect(parseDeck(`## 1 — A\n### CODE\n${code}\n---\n## 2 — B`).cards).toHaveLength(2);
    }
  });

  it('ignores multiline and inline HTML comments outside code', () => {
    const deck = parseDeck('# My Deck\n<!--\n---\n## Hidden\n### SAY\n-->\n## 01 — Visible\n### SAY\nHello <!-- invisible -->there.');
    expect(deck.cards).toHaveLength(1);
    expect(deck.cards[0].blocks[0].markdown).toBe('Hello there.');
  });

  it('preserves free content, task lists, unknown headings and repeated sections', () => {
    const deck = parseDeck('## 01 — Checklist\nFree text\n- [ ] Audio\n### SAY\nFirst\n### Notes\nA note\n### SAY\nSecond');
    expect(deck.cards[0].blocks).toMatchObject([{ type: 'FREE', markdown: 'Free text\n- [ ] Audio' }, { type: 'SAY', markdown: 'First' }, { type: 'FREE', markdown: '### Notes\nA note' }, { type: 'SAY', markdown: 'Second' }]);
  });

  it('handles CRLF, BOM, indented fences, trailing dividers and empty decks', () => {
    expect(parseDeck('  \n<!-- hi -->').cards).toEqual([]);
    expect(parseDeck('# Title only').cards).toEqual([]);
    expect(parseDeck('\uFEFF# A\r\n---\r\n## 01 — B\r\n### CODE\r\n  ```bash\r\n---\r\n  ```\r\n---\r\n').cards).toHaveLength(1);
    expect(parseDeck('## Card without a number\nPlain text').cards[0].title).toBe('Card without a number');
  });

  it('does not let unterminated fences expose separators or headings', () => {
    expect(parseDeck('## 01 — A\n### CODE\n```ts\n---\n## 02 — B').cards).toHaveLength(1);
  });

  it('preserves non-time metadata and recording notes', () => {
    expect(parseDeck('## 00A — Prep\n> Pre-Flight · Before REC\n### DO\n- Ready').cards[0]).toMatchObject({ phase: 'Pre-Flight', time: 'Before REC' });
    expect(parseDeck('## 01 — Intro\n\n> Intro · ~00:00 (HARD CAP 02:00)').cards[0].time).toBe('~00:00 (HARD CAP 02:00)');
  });

  it('parses the minimal starter deck', () => {
    const deck = parseDeck(exampleMarkdown);
    expect(deck.cards).toHaveLength(4);
    expect(deck.cards[2].blocks.map(s => s.type)).toEqual(['DECISION', 'CODE', 'VERIFY']);
  });

  it('parses every card in the supplied LedgerCart script as data', () => {
    const markdown = readFileSync(new URL('../../public/ledgercart-reconciliation.md', import.meta.url), 'utf8');
    const deck = parseDeck(markdown);
    expect(deck.title).toBe('LedgerCart Billing Reconciliation (Part 1)');
    expect(deck.cards).toHaveLength(51);
    expect(deck.references).toHaveLength(1);
    expect(deck.cards.slice(0, 2).map(card => card.number)).toEqual(['00A', '01']);
    expect(deck.references[0].number).toBe('00B');
    expect(deck.cards.at(-1)?.number).toBe('50');
    expect(deck.cards.flatMap(c => c.blocks).filter(s => s.type === 'CODE').length).toBeGreaterThan(20);
    expect(deck.cards[0].blocks[0].markdown).toContain('- [ ]');
  });
});
