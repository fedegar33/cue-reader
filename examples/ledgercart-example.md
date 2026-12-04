# LedgerCart Billing Reconciliation — excerpt

## Reference: Preparation

### Card: Before recording

#### EXPECT

- Illustrative excerpt only; omitted implementation steps, not a complete recording plan. Source snippets checked against main (13546e2) and sol (7e33abf). Expected outputs are predictions, not executed results; durations are provisional. Omitted steps must be completed before using this as a full recording script.
- Check approved Goal, apps, recorder permissions and clean base state.
- Follow full platform preflight checklist.
- Seed using main before editing; do not reset or reseed after switching pricing logic, because seed.ts calls buildInvoiceAmounts.
- Before the backfill example, complete schema changes, database push, the full backfill implementation and package script. Before final verification, complete API/UI changes and tests. This excerpt intentionally omits those cards.

## Phase: Introduction

### Card: Introduce the problem

> Duration: 50s

#### SAY

Today I'm working on a **billing reconciliation problem** for Finance Operations. The checkout view, order API and stored invoices disagree by one or two cents on some discounted and taxed orders.

I'm starting with a seeded billing application and a passing baseline test suite. I'll use Chrome to inspect the live discrepancy and Cursor to trace the pricing logic, reconcile historical records and verify the result.

## Phase: Diagnose

### Card: Inspect order A05

> Duration: 35s

#### SAY

In Chrome's **Order Directory**, I'll click Inspect on row A05 to investigate the pricing mismatch.

#### ACTION: CLICK

- Target: `Inspect` on row `A05`
- Where: Chrome, Order Directory, right side of row

#### EXPECT

| View | Expected total |
|---|---:|
| Cart UI | $9.19 |
| API | $9.18 |
| Stored invoice | $9.20 |

#### TALKING_POINTS

- Compare actual values; two-cent spread if confirmed.
- Same input, different pricing paths.

### Card: Open cartMath.ts

> Duration: 15s

#### SAY

In the **Explorer sidebar on the left**, I'll open `src/lib/formatters/cartMath.ts` to inspect its pricing policy.

#### ACTION: OPEN_FILE

`src/lib/formatters/cartMath.ts`

- Where: Explorer sidebar on the left

### Card: Inspect browser float math

> Duration: 35s

#### SAY

In the **main editor pane**, I'll focus on the highlighted calculation.

#### CODE: SHOW

- File: `src/lib/formatters/cartMath.ts`
- Target: calculateCartDisplay
- Lines: 22-30

```ts {2,6-9} startLine=22
  const subtotal = items.reduce((sum, item) => {
    const unitPriceDollars = item.unitPriceCents / 100;
    return sum + unitPriceDollars * item.quantity;
  }, 0);

  const discounted = subtotal * (1 - discountPercent / 100);
  const discount = subtotal - discounted;
  const total = discounted * (1 + taxRatePercent / 100);
  const tax = total - discounted;
```

#### TALKING_POINTS

- Converts cents to dollars before calculation.
- Display rounding happens later via toFixed(2).

### Card: Open orderPricing.ts

> Duration: 15s

#### SAY

In the **Explorer sidebar on the left**, I'll open `src/services/orderPricing.ts` to inspect its pricing policy.

#### ACTION: OPEN_FILE

`src/services/orderPricing.ts`

- Where: Explorer sidebar on the left

### Card: Inspect per-line API rounding

> Duration: 35s

#### SAY

In the **main editor pane**, I'll focus on the highlighted calculation.

#### CODE: SHOW

- File: `src/services/orderPricing.ts`
- Target: calculateOrderApiTotals
- Lines: 23-28

```ts {3,5} startLine=23
  for (const item of items) {
    const lineSubtotal = item.unitPriceCents * item.quantity;
    const lineDiscount = Math.round(lineSubtotal * (discountPercent / 100));
    const lineNet = lineSubtotal - lineDiscount;
    const lineTax = Math.round(lineNet * (taxRatePercent / 100));
    const lineTotal = lineNet + lineTax;
```

#### TALKING_POINTS

- Discount and tax rounded separately on every line.
- Accumulated rounding can diverge from order-level totals.

### Card: Open invoiceService.ts

> Duration: 15s

#### SAY

In the **Explorer sidebar on the left**, I'll open `src/services/invoiceService.ts` to inspect its pricing policy.

#### ACTION: OPEN_FILE

`src/services/invoiceService.ts`

- Where: Explorer sidebar on the left

### Card: Inspect invoice truncation

> Duration: 35s

#### SAY

In the **main editor pane**, I'll focus on the highlighted calculation.

#### CODE: SHOW

- File: `src/services/invoiceService.ts`
- Target: buildInvoiceAmounts
- Lines: 20-27

```ts {5,7} startLine=20
  const subtotalCents = items.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0
  );
  const discountCents = Math.floor(subtotalCents * (discountPercent / 100));
  const netCents = subtotalCents - discountCents;
  const taxCents = Math.floor(netCents * (taxRatePercent / 100));
  const totalCents = netCents + taxCents;
```

#### TALKING_POINTS

- Order-level calculation uses Math.floor.
- Truncation differs from rounding to nearest cent.

## Phase: Unify pricing

### Card: Choose the rounding policy

> Duration: 40s

#### SAY

Our **first key decision** is where rounding should happen.

Per-line rounding makes item-level breakdowns easier, but rounding each item independently can introduce accumulated drift.

Instead, I'll round at the order level. I'll sum integer cents first, round the discount once, and then round tax on the discounted amount. This gives us a consistent target for historical reconciliation.

### Card: Calculate the integer subtotal

> Duration: 40s

#### SAY

With the pricing interfaces and function signature already in place, inside **calculateCanonicalTotals** in the main editor pane, I'll sum the item prices in cents before applying any discount.

#### CODE: INSERT

- File: `src/lib/pricing/canonicalPricing.ts`
- Target: Inside calculateCanonicalTotals, after the function signature

```ts
  const subtotalCents = items.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0
  );
```

#### TALKING_POINTS

- Unit price times quantity.
- No conversion to dollars.

### Card: Calculate discount and tax

> Duration: 45s

#### SAY

In the **main editor pane**, just below the subtotal, I'll apply the discount once, then calculate tax on the net amount.

#### CODE: INSERT

- File: `src/lib/pricing/canonicalPricing.ts`
- Target: After subtotalCents

```ts
  const discountCents = Math.round((subtotalCents * discountPercent) / 100);
  const netCents = subtotalCents - discountCents;
  const taxCents = Math.round((netCents * taxRatePercent) / 100);
```

#### TALKING_POINTS

- Order-level rounding.
- Tax on discounted subtotal.
- Rates still use JavaScript numbers; no claim of arbitrary-precision arithmetic.

### Card: Return canonical totals

> Duration: 45s

#### SAY

At the end of **calculateCanonicalTotals** in the main editor pane, I'll return the four cent-based totals.

#### CODE: APPEND

- File: `src/lib/pricing/canonicalPricing.ts`
- Target: After taxCents, including the function closing brace

```ts
  return {
    subtotalCents,
    discountCents,
    taxCents,
    totalCents: netCents + taxCents,
  };
}
```

#### TALKING_POINTS

- Shared return shape.
- Webhook amounts remain integer cents.

## Phase: Reconcile historical data

### Card: Preserve issued invoices

> Duration: 40s

#### SAY

Our **next key decision** is how to reconcile already-issued invoices.

Once an invoice is issued to a customer, changing its stored total compromises the **audit trail**.

So I'll update mutable **DRAFT** and **PENDING** invoices in place, and add an **append-only adjustment ledger** for issued invoices. The original amount plus its adjustments should equal the canonical total.

### Card: Choose the idempotency strategy

> Duration: 40s

#### SAY

Our next judgment call is guaranteeing **backfill idempotency**.

A boolean reconciled flag doesn't verify the remaining balance, particularly if other adjustments are added later.

Instead, I'll calculate the **net-balance delta**, skip when it's zero, and use a deterministic idempotency key to prevent duplicate reconciliation records.

### Card: Sum previous adjustments

> Duration: 40s

#### SAY

Inside **reconcileAllInvoices** in the main editor pane, I'll sum the adjustments already attached to the issued invoice.

#### CODE: INSERT

- File: `prisma/reconcileInvoices.ts`
- Target: After the non-ISSUED branch

```ts
    const existingAdj = invoice.adjustments.reduce(
      (sum, a) => sum + a.amountCents,
      0
    );
```

#### TALKING_POINTS

- Include existing signed adjustments.
- Do not overwrite the issued invoice.

### Card: Skip zero remaining balance

> Duration: 35s

#### SAY

Just below **existingAdj** in the main editor pane, I'll calculate the remaining difference and skip the invoice if nothing is left to reconcile.

#### CODE: INSERT

- File: `prisma/reconcileInvoices.ts`
- Target: After existingAdj

```ts
    const delta = canonical.totalCents - (invoice.totalCents + existingAdj);
    if (delta === 0) continue;
```

#### TALKING_POINTS

- Canonical minus stored and prior adjustments.
- Sequential retries skip reconciled balances.

### Card: Run reconciliation for the first time

> Duration: 55s

#### SAY

In the **integrated terminal at the bottom**, I'll run the reconciliation command. I expect the mutable invoices that differ to be updated, and the issued invoices with a remaining balance to receive adjustments.

#### ACTION: RUN_COMMAND

- Where: Integrated terminal at the bottom

```bash
npm run db:reconcile
```

#### TALKING_POINTS: WHILE_WAITING

- Preserve original issued totals.
- Check changed order IDs.

#### EXPECT

- Updated: A06, A07.
- Adjusted: A04, A05, A08.

#### TALKING_POINTS

- Compare actual output before describing it.

### Card: Run reconciliation again

> Duration: 45s

#### SAY

In the **integrated terminal at the bottom**, I'll run the reconciliation a second time. I expect both arrays to be empty.

#### ACTION: RUN_COMMAND

- Where: Integrated terminal at the bottom

```bash
npm run db:reconcile
```

#### TALKING_POINTS: WHILE_WAITING

- Reconciled balances should have zero remaining delta.
- The unique key rejects duplicate adjustment records; concurrent runs may fail.

#### EXPECT

```json
{"updated": [], "adjusted": []}
```

#### TALKING_POINTS

- Inspect both arrays and describe actual results.
- If different, investigate the remaining balance within scope.

## Phase: Surface & verify

### Card: Inspect reconciled order A05

> Duration: 45s

#### SAY

In Chrome's **address bar at the top**, I'll open order A05 again. I expect the cart and API to agree with the reconciled net balance, while the original issued amount remains unchanged.

#### ACTION: OPEN_BROWSER

`http://localhost:3000/orders/A05`

- Where: Chrome address bar at the top; minimize Cursor before switching apps.

#### EXPECT

| Field | Expected |
|---|---:|
| Cart UI | $9.19 |
| Order API | $9.19 |
| Original invoice | $9.20 |
| Adjustment | -1 cent |
| Reconciled net total | $9.19 |

#### TALKING_POINTS

- Compare actual values; original amount versus net balance.
- Do not claim parity if a value differs.

### Card: Verify reconciliation tests

> Duration: 60s

#### SAY

Back in Cursor, in the **integrated terminal at the bottom**, I'll run the tests after reconciling the original seeded database. I expect the pricing and historical invoice checks to pass.

#### ACTION: RUN_COMMAND

- Where: Integrated terminal at the bottom; minimize Chrome before returning to Cursor.

```bash
npm test
```

#### TALKING_POINTS: WHILE_WAITING

- Cross-layer pricing equality on five fractional cases.
- Original issued totals and reconciled net totals.
- Re-running backfill returns empty arrays.

#### EXPECT

- Baseline and reconciliation tests pass.

#### TALKING_POINTS

- Read the actual result; distinguish failures from expectations.

## Phase: Epilogue

### Card: Reflect on the approach

> Duration: 45s

#### SAY

The key to this problem is fixing the pricing policy across layers, rather than adjusting only the display. The reconciliation strategy also preserves issued records instead of rewriting history.

The current key is scoped to one reconciliation per invoice. Concurrent execution and additional reconciliation events would need further design.

A next step would be supporting partial refunds, where discounts and taxes must be prorated without over-refunding.

## Reference: Post-recording

### Card: Review deliverables

#### EXPECT

- Original recording files intact.
- Verify playback and audio; follow submission checklist.
