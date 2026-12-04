export const exampleV2Markdown = `# Chronological reconciliation · v2

## REF 01 — Pre-flight checklist
> Reference · Before recording

### CHECK
- [ ] Microphone connected and tested
- [ ] Notifications paused
- [ ] Correct display selected

---

## REF 02 — Expected totals
> Reference · Seeded Data

### CHECK
| Order | Canonical total |
| --- | --- |
| ORD-1005 | 919 cents |
| ORD-1006 | 3290 cents |

---

## 01 — Trace the mismatch
> Phase 1: Diagnose · ~00:00

### SAY
The checkout and the invoice should tell the **same story**, down to the last cent.

### ACTION: OPEN_FILE
\`/src/lib/pricing.ts\`

### SHOW
- File: \`/src/lib/pricing.ts\`
- Symbol: \`calculateTotal\`
- Lines: 22–25

\`\`\`ts {2} startLine=22
export function calculateTotal(cents: number, tax: number) {
  const total = Math.floor(cents * (1 + tax));
  return total;
}
\`\`\`

### SAY
This truncation loses the fractional cent. Let's verify it before changing the implementation.

### PREDICT
I expect the baseline tests to pass, because they cover only round-number totals.

### ACTION: OPEN_TERMINAL
Terminal 1

### ACTION: RUN_COMMAND
\`\`\`bash
npm test
\`\`\`

### CHECK
- [ ] Baseline test suite passes
- [ ] The fractional case is missing

---

## 02 — Make one deliberate edit
> Phase 2: Unify Pricing · ~00:45

### SAY
We'll round once at the order level and keep every amount in integer cents.

### EDIT: REPLACE
- File: \`/src/lib/pricing.ts\`
- Symbol: \`calculateTotal\`
- Target: Replace the total calculation

\`\`\`diff {2} startLine=23
-  const total = Math.floor(cents * (1 + tax));
+  const total = Math.round(cents * (1 + tax));
\`\`\`

### ACTION: SAVE_FILE
\`/src/lib/pricing.ts\`

### SAY
The file is saved. Next, we'll add a regression test for the one-cent mismatch.

### EDIT: INSERT
- File: \`/tests/pricing.test.ts\`
- Target: Add the fractional case

\`\`\`ts {1-3} startLine=12
it('rounds a fractional total', () => {
  expect(calculateTotal(849, 0.0825)).toBe(919);
});
\`\`\`

### ACTION: SAVE_ALL
File → Save All

### PREDICT
The added case should pass and protect the rounding rule from regressions.

### ACTION: RUN_COMMAND
\`\`\`bash
npm test
\`\`\`

### CHECK
- [ ] Fractional pricing case passes

\`\`\`json
{ "passed": true, "totalCents": 919 }
\`\`\`

---

## 03 — Wrap up
> Epilogue · ~01:30

### SAY
We traced the mismatch, made one deliberate change, and verified the result.

**One calculation. One expected total. A repeatable check.**
`;
