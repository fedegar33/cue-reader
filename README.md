# Cue

A small, browser-local technical teleprompter built with Vite, React, TypeScript, Tailwind CSS, react-markdown, remark-gfm, and Shiki. The interface is in English. No backend or account is required for the app itself.

## Run

```bash
npm install
npm run dev
```

```bash
npm test
npm run build
npm run preview
```

## Read a script

Click the card counter, then **Import script** (or press **I**) to upload or drop a `.md` file, paste Markdown, load the quick demo, or load the supplied **LedgerCart** script (52 cards). Opening a script replaces the previous deck and resets its card index and checks. **Home** returns to the first card and keeps checklist values. Importing the quick demo is also a way to replace the current script.

Separate cards with standalone `---` lines. Give each card a `## 00B — Title` heading and an optional immediately following `> Phase · ~MM:SS` line. Use `### SAY`, `### PREDICT`, `### VERIFY`, `### DECISION`, `### DO`, and `### CODE` sections. Free Markdown and GFM tables/checklists are supported. HTML is not executed; HTML comments outside code fences are omitted. Fenced code may contain dividers and headings without splitting cards. Unknown code languages remain readable as plain text.

Use **←**, **→**, **Space**, **Home**, and **End** to navigate, **G** to search the card index, **− / +** for text size (18–36 px), and **I** to import another script. The **Aa** button opens text size controls; the adjacent button switches theme. Shortcuts pause in fields and open panels. Panels support Escape, focus trapping and returning focus to the originating control. Space preserves native activation on focused buttons and links.

Dark/light theme, font size, Markdown, position and checklist values persist under `cue-reader:v1` in localStorage. A storage failure leaves the reader usable for the current session and changes its save indicator. Local storage belongs to the current browser and origin; it does not sync across devices or between localhost and the hosted app. Importing a new script clears the previous script's checklist values.

The reading view uses nearly the entire viewport. The card counter/percentage is centered at the top, with text size and theme controls in the top-right corner. Sections use distinct colored borders and subdued matching backgrounds. Click the counter to open the searchable card index.

## Structure

- `src/lib/parseDeck.ts`: pure parser, including fence-aware structure and comment handling.
- `src/lib/parseDeck.test.ts`: parser edge cases and the supplied 52-card script.
- `src/lib/storage.ts`: validated browser state.
- `src/components/CardView.tsx`: cue hierarchy and card content.
- `src/components/MarkdownContent.tsx`: GFM and interactive checklist rendering.
- `src/components/CodeBlock.tsx`: lazy, shared Shiki highlighter with only the requested grammars, theme switching, copy and diff line backgrounds.
- `src/components/ImportModal.tsx`, `CardJumpDrawer.tsx`, `Dialog.tsx`: import, index and accessible native dialogs.

The LedgerCart attachment is test content. Its commands and instructions are never executed by this app.
# cue-reader
