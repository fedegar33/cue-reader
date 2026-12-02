import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MarkdownContent } from './MarkdownContent';
import { CardView } from './CardView';
import { parseDeck } from '../lib/parseDeck';

const render = (markdown: string, codeFileHeaders = true) => renderToStaticMarkup(
  <MarkdownContent markdown={markdown} theme="dark" prefix="test" checks={{}} onCheck={() => {}} codeFileHeaders={codeFileHeaders} />,
);

describe('file cues in Markdown', () => {
  it('emphasizes the requested inline path prefixes without styling ordinary code or fenced paths', () => {
    const html = render('Open `/src/app.ts`, `/prisma/schema.prisma`, `/tests/app.test.ts`, `/package.json`; keep `totalCents`, `src/app.ts`, and `/src-other/app.ts` normal.\n\n```ts\nconst path = "/src/app.ts";\n```');
    expect(html.match(/class="inline-file-path font-semibold"/g)).toHaveLength(4);
    expect(html).toContain('<span class="text-[1.12em]">/src/app.ts</span>');
    expect(html).toContain('<code>totalCents</code>');
    expect(html).toContain('<code>src/app.ts</code>');
    expect(html).toContain('<code>/src-other/app.ts</code>');
  });

  it('keeps #### file headers inside CODE and pairs each with its own block', () => {
    const deck = parseDeck('## 01 — Edit files\n### CODE\n#### `/src/first.ts` · 1/2\n\n```ts\nconst first = 1;\n```\n\n#### `/prisma/schema.prisma`\n\n```prisma\nmodel Invoice {}\n```');
    expect(deck.cards[0].sections).toHaveLength(1);
    expect(deck.cards[0].sections[0].kind).toBe('CODE');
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
