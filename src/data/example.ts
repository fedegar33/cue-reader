export const exampleMarkdown = `# The reconciliation walkthrough

<!-- Cue ignores HTML comments. Your notes stay out of the way. -->
## 01 — One source of truth
> Phase 1: Diagnose · ~00:00

### SAY
Today, we're bringing every price in our application back into agreement.

The checkout, the API, and the invoice should tell the **same story** — down to the last cent.

### DO
- Open the order detail page
- Keep the terminal visible beside the browser

### PREDICT
Before we change anything, I expect the stored invoice to differ from the checkout by one cent.

---

## 02 — Make the mismatch visible
> Phase 1: Diagnose · ~00:45

### SAY
Let's start with a small, repeatable check. We'll compare the canonical total with the amount on the invoice.

### CODE
\`\`\`ts
const canonical = calculateTotal(order.items);
const delta = canonical - invoice.totalCents;

console.log({ canonical, stored: invoice.totalCents, delta });
\`\`\`

### VERIFY
There's our one-cent difference. Now we have a concrete case to fix.

---

## 03 — Preserve the audit trail
> Phase 2: Reconcile · ~01:30

### DECISION
An issued invoice is an accounting record. We'll keep the original amount and append an adjustment for the difference.

### CODE
\`\`\`diff
- await db.invoice.update({ data: { totalCents: canonical } });
+ await db.adjustment.create({
+   data: { invoiceId: invoice.id, amountCents: delta },
+ });
\`\`\`

### VERIFY
The reconciled balance matches the checkout, and the original invoice remains intact.

---

## 00B — Ready for the next take
> Pre-flight · Off camera

Check these before you start recording. Your checks are saved on this device.

- [ ] Microphone is connected and tested
- [ ] Notifications are paused
- [ ] The correct screen is selected
- [ ] Script and terminal are ready

### DO
- Import your own Markdown with **Import script**
- Press **G** to jump to any card
- Use **← / →** or **Space** to move through your script
`;
