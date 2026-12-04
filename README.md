# Cue

A browser-local technical recording companion built with Vite, React, TypeScript, Tailwind CSS, react-markdown, remark-gfm, Shiki and lucide-react. Supports the `generate-recording-script` contract in [docs/script-format.md](docs/script-format.md), as well as the existing legacy v1 and chronological v2 scripts.

## Run and verify

```bash
npm install
npm run dev
```

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run preview
```

## Reading controls

The title, phase and estimated card duration sit beside the upload icon. The centered counter shows the main card and active block. Progress counts main blocks and excludes reference cards. The footer has previous/next buttons, a next-title preview, overall progress, configurable reminders and a manual start/pause/reset timer. The timer never advances the script and resets when the page reloads.

| Key | Action |
| --- | --- |
| Space / Shift+Space | Next / previous block; cross card boundaries automatically |
| Right / Left arrow | Next / previous main card, starting at its first block |
| Home / End | First / last main card |
| R | Open / close References |
| G | Search the main card index |
| I | Import a script |
| Minus / Plus | Decrease / increase spoken and code size |
| Esc | Close the current panel |

Shortcuts pause in input fields, textareas, editable content and open modals; R can close its own References panel when focus is outside a field. Space keeps native activation on buttons, links and checkboxes. Click a block or its label to select it. A subtle left rule marks the active block; every block stays fully readable. Auto-scroll keeps the active block visible, can be disabled in settings, and respects the system's reduced-motion preference. Speech-only cards receive larger text and a comfortable reading width. The card index supports search and phase filtering.

The Aa button adjusts text size; the theme button changes dark/light mode. Settings control line numbers, smooth auto-scroll, and the post-click pause, File → Save, and narration reminders. Reminders are visual cues; this app does not execute commands, manipulate files, monitor the microphone, or enforce recording timing.

## Import and persistence

Use the upload icon, press I, or select Import script in the card index. Upload/drop a `.md` file, paste Markdown, or choose a sample. **LedgerCart example** loads [examples/ledgercart-example.md](examples/ledgercart-example.md): 21 recording cards across six phases and two separate references. It is the supplied illustrative excerpt, not a complete implementation plan. The original 52-card script remains available as **Legacy LedgerCart**. Quick demo and Chronological v2 remain available.

Recording-format errors are shown with source line numbers while importing. Unsupported blocks, operations and modifiers, malformed hierarchy, invalid durations, missing code anchors and unterminated fences prevent import. The draft stays editable so nothing needs to be discarded. Invalid already-saved scripts also show diagnostics in the reader.

Opening a script replaces the previous deck and resets its card/block position and checks. Home restarts main-card progress and keeps checks. Markdown, main-card/block position, font size, theme, checklist values and settings are saved under the existing `cue-reader:v1` localStorage key. Old saved card indexes are migrated around extracted references; original source IDs preserve v1 checklist keys. Reference browsing does not change the main position. State is local to the current browser and origin, with no cross-device sync. Storage failures leave the reader usable for the current session.

## Markdown format

### Recording scripts

Use one H1 task title, H2 `Phase:` or `Reference:` sections, H3 `Card:` headings, and H4 blocks. Card boundaries come from headings; `---` separators are optional. Every timed card immediately follows its heading with `> Duration: 40s`, allowing blank lines. Reference cards omit duration.

````markdown
# My walkthrough

## Phase: Implement

### Card: Explain the change
> Duration: 40s

#### SAY
I'll replace **per-line rounding** with one calculation in `calculateTotal`.

#### CODE: REPLACE
- File: `src/lib/pricing.ts`
- Target: The total calculation inside calculateTotal

```ts {1} startLine=23
  const total = Math.round(cents * (1 + tax));
```

#### TALKING_POINTS
- Round once at the order level.

### Card: Run tests
> Duration: 45s

#### ACTION: RUN_COMMAND
- Where: Integrated terminal at the bottom

```bash
npm test
```

#### TALKING_POINTS: WHILE_WAITING
- Explain what the tests cover.

#### EXPECT
- Pricing tests pass.

#### TALKING_POINTS
- Compare the actual result before describing it.

## Reference: Post-recording

### Card: Review deliverables

#### EXPECT
- Verify playback and audio.
````

Blocks always render in source order, including repeated types. SAY keeps full paragraphs, bold emphasis and inline code. ACTION uses a human-readable operation label and extracts `Target`/`Where` bullets into clear contextual cues. Targets can also be ordinary Markdown, such as an inline file path. CODE operations SHOW, INSERT, APPEND, REPLACE and DELETE have distinct labels; File and Target are required metadata, with optional Symbol and Lines. TALKING_POINTS renders concise bullets, with a “While waiting” label for WHILE_WAITING. EXPECT renders predictions with a neutral amber label, never a success status; task markers remain uncompleted visual cues even if the script uses `[x]`.

Supported ACTION operations: OPEN_FILE, CREATE_FILE, CREATE_FOLDER, DELETE_FILE, SAVE_FILE, RUN_COMMAND, OPEN_BROWSER, CLICK, SWITCH_APP, WAIT_FOR, OPEN_TERMINAL and SWITCH_TERMINAL.

`deck.sections` preserves the phase/reference hierarchy; `deck.cards` and `deck.references` provide navigation sequences. `ScriptBlock` is a discriminated union shared by parsing and rendering. Fenced source remains literal, including heading-like lines, comments, indentation and whitespace. See [docs/narration-guidelines.md](docs/narration-guidelines.md) for writing guidance.

### Legacy scripts

Cards are separated by standalone `---` lines outside backtick or tilde fences. Each card can have a `## 01 — Title` heading and immediately following `> Phase · ~MM:SS` metadata. HTML comments outside code fences are omitted; HTML is not executed.

Every `### TYPE` or `### TYPE: SUBTYPE` creates an ordered `ScriptBlock` in `card.blocks`. Repeated types remain separate and chronological. Supported v2 types are SAY, PREDICT, ACTION, SHOW, EDIT and CHECK. V1 DO, CODE, DECISION and VERIFY remain supported; VERIFY uses compact verification styling. Free Markdown and unknown headings get Notes styling.

Reference cards have headings such as `## REF 01 — Pre-flight` or metadata beginning with `> Reference`. They are exposed as `deck.references`, outside `deck.cards` and its progress. A deck can contain only references.

```markdown
## 01 — Inspect, edit, verify
> Phase 1: Diagnose · ~00:30

### SAY
Let's inspect **one concrete case** in `/src/lib/pricing.ts`.

### ACTION: OPEN_FILE
`/src/lib/pricing.ts`

### SHOW
- File: `/src/lib/pricing.ts`
- Symbol: `calculateTotal`
- Lines: 22–25

~~~ts {2} startLine=22
export function calculateTotal(cents: number, tax: number) {
  const total = Math.floor(cents * (1 + tax));
  return total;
}
~~~

### SAY
Now we can explain the rounding policy before changing it.

### EDIT: REPLACE
- File: `/src/lib/pricing.ts`
- Symbol: `calculateTotal`
- Target: The total calculation

~~~diff {2} startLine=23
-  const total = Math.floor(cents * (1 + tax));
+  const total = Math.round(cents * (1 + tax));
~~~

### ACTION: SAVE_FILE
`/src/lib/pricing.ts`

### ACTION: RUN_COMMAND
~~~bash
npm test
~~~

### CHECK
- [ ] Tests pass
~~~json
{ "passed": true }
~~~
```

ACTION supports OPEN_FILE, CREATE_FILE, DELETE_FILE, CREATE_FOLDER, FOCUS_CODE, OPEN_BROWSER, RELOAD_BROWSER, CLICK, RUN_COMMAND, OPEN_TERMINAL, SWITCH_TERMINAL, SAVE_FILE, SAVE_ALL, WAIT_FOR and PAUSE. Each gets an icon and human-readable label; unknown IDs have a generic styled fallback. Save actions use a prominent teal accent. EDIT supports INSERT/APPEND in emerald, REPLACE in indigo, and DELETE in rose.

SHOW and EDIT metadata bullets before the first code fence are extracted into attached file bars. File, Symbol, Lines and Target are retained in `block.metadata`; metadata-looking text inside fences stays literal. V1 CODE still supports file bars from a `####` heading containing an inline absolute file path and an optional `· 1/2` part badge.

## Code display

Shiki loads only TypeScript/ts, TSX, bash, JSON, Prisma and diff grammars, with matching GitHub dark/light themes. Unknown languages remain readable as plain text. Diff additions/removals keep their soft green/red backgrounds. Long code lines wrap visually without changing the source; long blocks remain fully accessible through the main reader's scrolling area. Code is never collapsed, vertically clipped, reformatted or automatically split. Copy copies only the code, without file metadata or displayed line numbers.

Fence metadata such as `{2,6-9} startLine=22` highlights snippet-relative lines 2 and 6–9, while numbering the first displayed line as 22. Thus snippet line 2 is labeled 23. Malformed ranges are ignored; source line numbers appear only when a valid positive `startLine` is supplied. Line numbers can be hidden globally in settings without losing highlights. Unselected lines are slightly muted only when a highlight range is present.

Inline code starting with `/src/`, `/prisma/`, `/tests/`, or `/package.json` gets semibold text, a subtle background and an 8% size increase over ordinary inline code.

## Structure

- `src/lib/parseDeck.ts`, `scriptTypes.ts`: fence-aware chronological parser, metadata, references and shared types.
- `src/lib/navigation.ts`: pure card/block navigation and progress calculations.
- `src/lib/storage.ts`: validated state and v1 position migration.
- `src/lib/codeMeta.ts`: source line numbers and highlight ranges.
- `src/lib/blockPresentation.ts`: labels, icons, tones and action fallbacks.
- `src/components/CardView.tsx`, `MarkdownContent.tsx`: block hierarchy, GFM and persistent checklists.
- `src/components/CodeBlock.tsx`, `CodeFileHeader.tsx`: Shiki, source metadata, copy, line numbers, highlights and diffs.
- `src/components/ReferencesDrawer.tsx`, `CardJumpDrawer.tsx`, `ImportModal.tsx`, `SettingsModal.tsx`: independent panels with native dialog focus management.
- `src/components/ReaderToolbar.tsx`, `ReaderFooter.tsx`, `src/hooks/useStopwatch.ts`: compact controls, reminders and manual timer.
- `src/data/exampleV2.ts`: importable chronological demo with references, repeated blocks and metadata.

Tests cover all three formats, the representative recording excerpt, every primary operation, repeated blocks, full narration, metadata, fence highlights and whitespace, validation diagnostics, references, navigation boundaries, saved state migration and rendered expectations. The LedgerCart attachment and all example commands are content only; the reader never executes them.
