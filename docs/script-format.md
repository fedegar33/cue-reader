# Script format v1

Markdown is the shared contract. Render ordered blocks, not a fixed layout based on card type. Parse Markdown structurally (headings inside fenced code are not headings). UTF-8, relative repository paths, English content. No frontmatter required.

- H1: task title (exactly one).
- H2: `Phase: <name>` for timed recording phases; `Reference: <name>` for untimed preparation/postflight/reference material.
- H3: `Card: <title>` (one intention, unique within section).
- Immediately following a timed card heading: `> Duration: 40s` (positive integer seconds, total elapsed time including actions, not speech alone). Reference cards omit duration.
- H4: one of the block headings below. Preserve order and repeated blocks. No other heading levels inside cards. Horizontal rules between cards optional; ignore for navigation.

## Blocks

| Heading | Body |
|---|---|
| `SAY` | Complete natural spoken English paragraphs; Markdown bold and inline code supported. |
| `ACTION: <operation>` | Short action target, optional `- Where: ...`, command fence for RUN_COMMAND. |
| `CODE: <operation>` | File, target and fenced source code. |
| `TALKING_POINTS` | Short bullet cues. |
| `TALKING_POINTS: WHILE_WAITING` | Relevant cues while command or load runs. |
| `EXPECT` | Expected values or output, bullets, table or fenced text/JSON; never proof of actual result. |

ACTION operations: OPEN_FILE, CREATE_FILE, CREATE_FOLDER, DELETE_FILE, OPEN_BROWSER, RUN_COMMAND, CLICK, SAVE_FILE, SWITCH_APP, WAIT_FOR, OPEN_TERMINAL, SWITCH_TERMINAL. Target and location must be unambiguous. Use Markdown inline code for paths, labels and URLs. Use a fenced bash block for commands.

CODE operations: SHOW, INSERT, APPEND, REPLACE, DELETE. Metadata lines: `- File: path`, `- Target: symbol and relative anchor` (required); `- Lines: 22-30` optional, only when known at that step. SHOW displays existing code; DELETE displays the exact code to remove; REPLACE displays replacement code with an unambiguous original target. If necessary identify original text in Target. Code fences use language identifiers, optional highlight ranges and starting line metadata, e.g. ` ```ts {2,4-5} startLine=22 ` (highlight numbers are relative to snippet, starting at 1; startLine is display offset). Use Shiki transformer support or equivalent; no invented line numbers. Do not change code semantics for presentation.

## Reader behavior
- Ordered blocks render in document order. SAY-only cards are large-text teleprompter views; mixed cards display action, spoken cues and code in sequence.
- No auto-advance required; manual previous/next, phase navigation, progress and adjustable font size. Reference sections excluded from timed progression. Do not silently drop unknown blocks; show a validation error with location.
- Aim for one screen per card; split content during generation rather than shrinking font or hiding essential steps. Preserve Markdown bold and inline code. Code uses readable syntax highlighting and preserves indentation. Long lines may wrap visually without changing source.
- EXPECT is clearly labelled as expected, not confirmed. A subsequent cue tells the user to compare actual results and describe them honestly.
- Duration estimates are guidance, not enforced countdowns. No microphone or screen access needed.

## Minimal example

````markdown
# Task

## Phase: Verify

### Card: Run tests

> Duration: 45s

#### SAY

In the **integrated terminal at the bottom**, I'll run the test suite. I expect the existing tests to pass.

#### ACTION: RUN_COMMAND

```bash
npm test
```

#### TALKING_POINTS: WHILE_WAITING

- Check the existing contract.

#### EXPECT

- Baseline tests pass.

#### TALKING_POINTS

- Compare the actual test result with the expectation.
````
