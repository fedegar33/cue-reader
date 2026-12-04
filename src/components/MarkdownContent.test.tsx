import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MarkdownContent } from './MarkdownContent';
import { CardView } from './CardView';
import { parseDeck } from '../lib/parseDeck';
import { readFileSync } from 'node:fs';

const render = (markdown: string, codeFileHeaders = true) => renderToStaticMarkup(
  <MarkdownContent markdown={markdown} theme="dark" prefix="test" checks={{}} onCheck={() => {}} codeFileHeaders={codeFileHeaders} />,
);

describe('file cues in Markdown', () => {
  it('emphasizes the requested inline path prefixes without styling ordinary code or fenced paths', () => {
    const html = render('Open `/src/app.ts`, `/prisma/schema.prisma`, `/tests/app.test.ts`, `/package.json`; keep `totalCents`, `src/app.ts`, and `/src-other/app.ts` normal.\n\n```ts\nconst path = "/src/app.ts";\n```');
    expect(html.match(/class="inline-file-path font-semibold"/g)).toHaveLength(4);
    expect(html).toContain('<span class="text-[1.08em]">/src/app.ts</span>');
    expect(html).toContain('<code>totalCents</code>');
    expect(html).toContain('<code>src/app.ts</code>');
    expect(html).toContain('<code>/src-other/app.ts</code>');
  });

  it('keeps #### file headers inside CODE and pairs each with its own block', () => {
    const deck = parseDeck('## 01 — Edit files\n### CODE\n#### `/src/first.ts` · 1/2\n\n```ts\nconst first = 1;\n```\n\n#### `/prisma/schema.prisma`\n\n```prisma\nmodel Invoice {}\n```');
    expect(deck.cards[0].blocks).toHaveLength(1);
    expect(deck.cards[0].blocks[0].type).toBe('CODE');
    const html = renderToStaticMarkup(<CardView card={deck.cards[0]} theme="dark" checks={{}} onCheck={() => {}} />);
    expect(html.match(/class="code-file-header"/g)).toHaveLength(2);
    expect(html.match(/class="code-file-part"/g)).toHaveLength(1);
    expect(html).toContain('<span class="code-file-part">1/2</span>');
    expect(html).not.toContain('<h4');
    expect(html.indexOf('/src/first.ts')).toBeLessThan(html.indexOf('const first = 1;'));
    expect(html.indexOf('/prisma/schema.prisma')).toBeGreaterThan(html.indexOf('const first = 1;'));
    expect(html).toContain('model Invoice {}');
  });

  it('supports arbitrary absolute file paths and normalizes whitespace in the part badge', () => {
    const html = render('#### `/config/vite.config.ts` · 1 / 2\n```ts\nexport default {};\n```');
    expect(html).toContain('<span class="code-file-path">/config/vite.config.ts</span>');
    expect(html).toContain('<span class="code-file-part">1/2</span>');
  });

  it('preserves headings outside CODE and headings separated from code by content', () => {
    const markdown = '#### `/src/app.ts` · 1/2\n```ts\nconst value = 1;\n```';
    expect(render(markdown, false)).toContain('<h4>');
    expect(render(markdown, false)).not.toContain('class="code-file-header"');
    const separated = render('#### `/src/app.ts`\nRead this first.\n```ts\nconst value = 1;\n```');
    expect(separated).toContain('<h4>');
    expect(separated).toContain('Read this first.');
    expect(separated).not.toContain('class="code-file-header"');
  });

  it('preserves literal header-like code and invalid headers instead of consuming them', () => {
    const literal = render('```md\n#### `/src/literal.ts` · 1/2\n```');
    expect(literal).toContain('#### `/src/literal.ts` · 1/2');
    expect(literal).not.toContain('class="code-file-header"');
    for (const heading of ['#### Ordinary heading', '#### `/src/app.ts` · note', '#### `relative/app.ts`']) {
      const html = render(`${heading}\n\n\`\`\`ts\nconst keep = true;\n\`\`\``);
      expect(html).toContain('<h4>');
      expect(html).toContain('const keep = true;');
      expect(html).not.toContain('class="code-file-header"');
    }
  });
});

describe('recording companion rendering', () => {
  const fixture = parseDeck(readFileSync(new URL('../../examples/ledgercart-example.md', import.meta.url), 'utf8'));
  const renderCard = (index: number) => renderToStaticMarkup(<CardView card={fixture.cards[index]} theme="dark" checks={{}} onCheck={() => {}} />);

  it('renders every fixture card and reference without losing content or exposing metadata bullets', () => {
    for (const card of [...fixture.cards, ...fixture.references]) {
      const html = renderToStaticMarkup(<CardView card={card} theme="light" checks={{}} onCheck={() => {}} />);
      expect(html.match(/data-block-index=/g)).toHaveLength(card.blocks.length);
      expect(html).not.toContain('>Duration:');
      expect(html).not.toContain('>- File:');
      expect(html).not.toContain('>- Where:');
      expect(html).not.toContain('>- Target:');
    }
  });

  it('keeps complete speech visible with emphasis and paragraph breaks', () => {
    const html = renderCard(0);
    expect(html).toContain('speech-only');
    expect(html).toContain('<strong>billing reconciliation problem</strong>');
    expect(html).toContain('<p>I&#x27;m starting with a seeded billing application');
    expect(html).not.toContain('<details');
  });

  it('keeps actions, expectations and short speaking cues in the supplied order', () => {
    const html = renderCard(1);
    expect([...html.matchAll(/data-block-type="([^"]+)"/g)].map(match => match[1])).toEqual(['SAY', 'ACTION', 'EXPECT', 'TALKING_POINTS']);
    expect(html).toContain('<code>Inspect</code> on row <code>A05</code>');
    expect(html).toContain('Chrome, Order Directory, right side of row');
    expect(html).toContain('Expected result');
    expect(html).toContain('<table>');
    expect(html).not.toContain('lucide-check-circle');
  });

  it('marks only ACTION locations for underlining and preserves alternating ACTION/SAY order in both formats', () => {
    for (const [header, heading] of [
      ['# Task\n## Phase: Work\n### Card: Follow the sequence\n> Duration: 40s', '####'],
      ['## 01 — Follow the sequence', '###'],
    ]) {
      const card = parseDeck(`${header}\n${heading} ACTION: OPEN_TERMINAL\n- Where: **Integrated terminal** at the bottom\n${heading} SAY\nExplain the first action.\n${heading} ACTION: OPEN_FILE\n\`src/app.ts\`\n- Where: Explorer sidebar on the left\n${heading} SAY\nExplain the next action.`).cards[0];
      const html = renderToStaticMarkup(<CardView card={card} theme="dark" checks={{}} onCheck={() => {}} />);
      expect([...html.matchAll(/data-block-type="([^"]+)"/g)].map(match => match[1])).toEqual(['ACTION', 'SAY', 'ACTION', 'SAY']);
      expect(html.match(/class="action-location-value"/g)).toHaveLength(2);
      expect(html).toContain('<div class="action-location-value"><p><strong>Integrated terminal</strong> at the bottom</p></div>');
      expect(html).toContain('<div class="action-location-value"><p>Explorer sidebar on the left</p></div>');
      expect(html).toContain('<p>Explain the first action.</p>');
      expect(html).toContain('<p>Explain the next action.</p>');
    }
  });

  it('renders inspection highlights relative to the snippet and only supplied source offsets', () => {
    const inspect = renderCard(3);
    expect(inspect).toContain('Inspect code');
    expect(inspect).toContain('Target:');
    expect(inspect).toContain('calculateCartDisplay');
    expect(inspect).toContain('class="code-line highlighted-line" data-line="23"');
    expect(inspect).toContain('class="code-line highlighted-line" data-line="27"');
    expect(inspect).toContain('  const subtotal = items.reduce');
    expect(renderCard(9)).toContain('Insert code');
    expect(renderCard(9)).not.toContain('class="line-number"');
    expect(renderCard(11)).toContain('Append code');
  });

  it('renders commands, waiting cues and JSON predictions in recording order', () => {
    const html = renderCard(17);
    expect([...html.matchAll(/data-block-type="([^"]+)"/g)].map(match => match[1])).toEqual(['SAY', 'ACTION', 'TALKING_POINTS', 'EXPECT', 'TALKING_POINTS']);
    expect(html).toContain('While waiting');
    expect(html).toContain('npm run db:reconcile');
    expect(html).toContain('json code');
    expect(html).toContain('Inspect both arrays and describe actual results.');
  });

  it('never turns expected checklists into completed or persisted successes', () => {
    const card = parseDeck('# Test\n## Phase: Verify\n### Card: Check\n> Duration: 20s\n#### EXPECT\n- [x] Tests pass\n- [ ] UI matches\n#### TALKING_POINTS\n- Compare **actual** output.').cards[0];
    const html = renderToStaticMarkup(<CardView card={card} theme="dark" checks={{}} onCheck={() => {}} />);
    expect(html).not.toContain('type="checkbox"');
    expect(html).not.toContain('checked=');
    expect(html.match(/class="expected-check-item"/g)).toHaveLength(2);
    expect(html).toContain('Compare <strong>actual</strong> output.');
  });

  it('distinguishes replacement and deletion while preserving their exact code', () => {
    for (const operation of ['REPLACE', 'DELETE']) {
      const card = parseDeck(`# Test\n## Phase: Edit\n### Card: Edit\n> Duration: 20s\n#### CODE: ${operation}\n- File: src/a.ts\n- Target: Original statement in run()\n\n\`\`\`ts\n  original();  \n\treturn;\n\`\`\``).cards[0];
      const html = renderToStaticMarkup(<CardView card={card} theme="dark" checks={{}} onCheck={() => {}} />);
      expect(html).toContain(operation === 'REPLACE' ? 'Replace code' : 'Delete code');
      expect(html).toContain('Original statement in run()');
      expect(html).toContain('  original();  ');
      expect(html).toContain('\treturn;');
    }
  });
});


describe('chronological block rendering', () => {
  it('renders SHOW and EDIT metadata as attached file bars and preserves fence line metadata', () => {
    const deck = parseDeck('## 01 — Show and edit\n### SHOW\n- File: `/src/app.ts`\n- Symbol: calculateTotal\n- Lines: 22–25\n\n```ts {2} startLine=22\nconst first = 1;\nconst second = 2;\n```\n### EDIT: DELETE\n- File: `/tests/old.test.ts`\n- Target: Remove the stale assertion\n\n```diff\n-obsolete();\n```');
    const html = renderToStaticMarkup(<CardView card={deck.cards[0]} theme="dark" checks={{}} onCheck={() => {}} activeBlock={1} />);
    expect(html).toContain('SHOW · Read Only');
    expect(html).toContain('EDIT · DELETE');
    expect(html).toContain('calculateTotal');
    expect(html).toContain('Lines 22–25');
    expect(html).toContain('Remove the stale assertion');
    expect(html).not.toContain('- File:');
    expect(html).toContain('class="line-number" aria-hidden="true">22</span>');
    expect(html).toContain('class="code-line highlighted-line" data-line="23"');
    expect(html).toContain('diff-remove');
    expect(html).toContain('block-active');
    expect(html).toContain('block-inactive');
  });

  it('supports hiding real line numbers globally without removing code or highlights', () => {
    const html = renderToStaticMarkup(<MarkdownContent markdown={'```ts {1} startLine=50\nconst n = 1;\n```'} theme="light" prefix="test" checks={{}} onCheck={() => {}} showLineNumbers={false} />);
    expect(html).not.toContain('class="line-number"');
    expect(html).toContain('data-line="50"');
    expect(html).toContain('highlighted-line');
    expect(html).toContain('const n = 1;');
  });

  it('renders compact actions with specific icons, unknown IDs, CHECK lists, and speech-only layouts', () => {
    const deck = parseDeck('## 01 — Actions\n### ACTION: SAVE_FILE\n`/src/app.ts`\n### ACTION: CUSTOM_EVENT\nDo a custom thing\n### CHECK\n- [ ] Verified\n\n```json\n{ "ok": true }\n```\n---\n## 02 — Speech\n### SAY\n**One clear point.**');
    const html = renderToStaticMarkup(<CardView card={deck.cards[0]} theme="dark" checks={{}} onCheck={() => {}} />);
    expect(html).toContain('Save File');
    expect(html).toContain('lucide-save');
    expect(html).toContain('CUSTOM_EVENT');
    expect(html).toContain('CHECK · Verify');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('json code');
    expect(renderToStaticMarkup(<CardView card={deck.cards[1]} theme="dark" checks={{}} onCheck={() => {}} />)).toContain('speech-only');
  });
});
