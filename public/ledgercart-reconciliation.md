# LedgerCart Billing Reconciliation (Part 1)

<!--
Reader spec notes:
- Cards are split by horizontal rules (`---`)
- Card header: `## NN — Title`
- Metadata line right under title: `> Phase · ~MM:SS`
- Spoken sections (`SAY`, `PREDICT`, `VERIFY`, `DECISION`) render in LARGER high-contrast font
- Action section (`DO`) renders compact & blue
- Code section (`CODE`) renders dark with diff red (`-`) / green (`+`) highlighting
-->

## 00A — Pre-Flight Checklist (OFF CAMERA)
> Pre-Flight · Before REC

### DO
- [ ] Dock left/right (never bottom), clock with **seconds**, default cursor, plugged in, disk OK
- [ ] All **English** (OS, Cursor, terminal); Do Not Disturb **ON**; no PII / Slack / Studio / Handbook / `Metadata.rtf`
- [ ] **Accessibility Inspector** running (red-button window closed, dot in Dock — do NOT Quit)
- [ ] **TaskRecorder 2.5.0**: 3 green permissions, right display, mic green bar tested, exact Goal pasted, Used Apps match Studio
- [ ] **Insightful** running (if Trial/Production)
- [ ] **Goal doc** open behind TaskRecorder (exact Goal text only)
- [ ] **Cursor** open in **Fill mode** (never Full Screen), **empty**, **minimized**
- [ ] Clean `main` (`git checkout -- src/components/CartSummary.tsx` if dirty) + `npm run db:reset` + port `3000` free

---

## 00B — Seeded Orders Cheat Sheet (REFERENCE)
> Reference · Jump back anytime

### DO
- `ORD-1001` (`ISSUED`): UI `$19.80` | API `1980c` | Inv `1980c` → **Canon `1980c`** (unchanged)
- `ORD-1002` (`PENDING`): UI `$86.40` | API `8640c` | Inv `8640c` → **Canon `8640c`** (unchanged)
- `ORD-1003` (`DRAFT`): UI `$84.00` | API `8400c` | Inv `8400c` → **Canon `8400c`** (unchanged)
- `ORD-1004` (`ISSUED`): UI `$14.00` | API `1398c` | Inv `1400c` → **Canon `1399c`** (`-1c` adj, inv stays `1400c`)
- `ORD-1005` (`ISSUED`): UI `$9.19` | API `918c` | Inv `920c` → **Canon `919c`** (`-1c` adj, inv stays `920c`)
- `ORD-1006` (`PENDING`): UI `$32.89` | API `3289c` | Inv `3289c` → **Canon `3290c`** (update in place `+1c`)
- `ORD-1007` (`DRAFT`): UI `$2.74` | API `273c` | Inv `274c` → **Canon `273c`** (update in place `-1c`)
- `ORD-1008` (`ISSUED`): UI `$40.51` | API `4052c` | Inv `4051c` → **Canon `4050c`** (`-1c` adj, inv stays `4051c`)
- **Run 1:** `{ inspected: 8, updatedMutable: 2, adjustedIssued: 3, unchanged: 3 }`
- **Run 2:** `{ inspected: 8, updatedMutable: 0, adjustedIssued: 0, unchanged: 8 }`

---

## 01 — Start Recording & Goal Overview
> Intro · ~00:00 (HARD CAP 02:00)

### DO
- Click `Start Recording` in TaskRecorder
- Immediately click yellow `Minimize` (top-left of TaskRecorder) so only the Goal doc is visible
- (Pause 1s — paraphrase, do NOT read verbatim)

### SAY
Today I'm reconciling a billing application for Finance Operations where the checkout view, the order API, and stored invoices disagree by one to two cents on discounted and taxed orders.

We're starting from a Next.js, TypeScript, and Prisma billing app already seeded with products, historical orders in draft, pending, and issued states, and a passing baseline test suite.

---

## 02 — Intro: Apps & 4 Phases
> Intro · ~00:40 (HARD CAP 02:00)

### SAY
I'll work entirely inside Cursor, using its integrated terminal and built-in browser across four phases:

First, diagnose the live mismatch from the UI down to the database.
Second, unify pricing onto one integer-cent source of truth.
Third, evolve the schema and run an idempotent backfill for historical invoices.
Fourth, surface adjustments in the API and UI and prove everything with automated tests.

---

## 03 — Intro: Decisions, Constraints & Acceptance Criteria
> Intro · ~01:15 (HARD CAP 02:00)

### SAY
Along the way, I'll make explicit judgment calls on order-level versus per-line rounding, keeping issued invoices immutable via append-only adjustments, sharing pure cent math with the client, and ensuring backfill idempotency.

Everything has to respect our external integer-cent webhook contract.

Success means zero-cent discrepancy across UI, API, webhooks, and stored invoices — with issued invoices untouched and a repeatable backfill that creates zero duplicates.

---

## 04 — Open Project in Cursor
> Setup · ~01:45

### DO
- Dock (left/right) → click **Cursor** (pause 1s)
- Top-left menu → `File` → `Open Folder...`
- Select `ledgercart-billing` → click `Open` (bottom-right)

### SAY
Let's bring Cursor to the front from the Dock, click File in the top-left menu, choose Open Folder, and load our `ledgercart-billing` workspace.

---

## 05 — Run Baseline Tests
> Setup · ~02:20

### DO
- Top menu → `Terminal` → `New Terminal` (opens bottom panel)

### PREDICT
In the integrated terminal at the bottom, I'll run `npm test`.
I expect the existing suite to pass because those tests only use clean round-number orders where rounding drift stays hidden.

### CODE
```bash
npm test
```

### VERIFY
In the bottom terminal, all 5 tests across `orderPricing.test.ts` and `webhookContract.test.ts` pass. On the surface, everything looks healthy.

---

## 06 — Start Dev Server & Open Built-in Browser
> Phase 1: Diagnose · ~03:00

### DO
- Bottom terminal → run `npm run dev` (wait for `Ready`)
- Terminal panel (top-right) → click `+` to open a 2nd terminal tab
- Top menu → `View` → `Command Palette...` (or say `Command+Shift+P`) → `Simple Browser: Show` → `http://localhost:3000`

### SAY
I'll start the Next.js dev server in the bottom terminal, open a second terminal tab with the plus button so the server stays running, and launch Cursor's Simple Browser on `localhost:3000` so we stay inside Cursor.

---

## 07 — Inspect Clean Order (`ORD-1001`)
> Phase 1: Diagnose · ~03:50

### DO
- Point at **Orders & Billing Ledger** summary bar (8 Total: 4 Issued, 2 Pending, 2 Draft)
- In **Order Directory**, click `Inspect` on the right of row `ORD-1001` (pause 1s)
- Point left → middle → right cards

### SAY
In the Order Directory, we have 8 seeded orders across Issued, Pending, and Draft states.
Let's click Inspect on `ORD-1001`.

All three cards agree at `$19.80` (`1980` cents): Cart UI on the left, Order API in the middle, and Stored Invoice on the right. Clean round prices hide the bug.

---

## 08 — Expose 3-Way Mismatch (`ORD-1005`)
> Phase 1: Diagnose · ~04:45

### DO
- Top-right → click `All Orders`
- In **Order Directory**, point to `ORD-1005` (`API Total $9.18` vs `Invoice Total $9.20`) → click `Inspect`
- Point slowly across all 3 cards (1s each)

### SAY
Back in the Order Directory, look at `ORD-1005` — an `ISSUED` order with a 15% discount and 8.25% tax. Let's click Inspect.

All three views disagree on the exact same order:
Cart UI on the left shows `$9.19`.
Order API and Webhook in the middle shows `$9.18` (`918` cents).
And the already-issued Stored Invoice on the right shows `$9.20` (`920` cents) — a two-cent spread.

---

## 09 — Check `ORD-1004` & Other Statuses
> Phase 1: Diagnose · ~05:45

### DO
- Top-right → click `All Orders`
- Click `Inspect` on `ORD-1004` (`ISSUED`)
- Point at Cart UI (`$14.00`), Order API (`$13.98`), Stored Invoice (`$14.00`)
- Click `All Orders` and briefly point at `ORD-1006` (`PENDING`) and `ORD-1007` (`DRAFT`)

### SAY
Checking `ORD-1004`, we see another two-cent gap: `$14.00` in the Cart UI, `$13.98` in the Order API, and `$14.00` stored on the issued invoice.

Back on the directory, we also have fractional orders in `PENDING` (`ORD-1006`) and `DRAFT` (`ORD-1007`), so we'll need to handle mutable and immutable statuses differently.

---

## 10 — Root Cause 1: Frontend Float Math
> Phase 1: Diagnose · ~06:30

### DO
- Explorer (left) → `src/lib/formatters/cartMath.ts`
- Point at lines 22–31 (`calculateCartDisplay`)

### SAY
In the Explorer on the left, let's open `cartMath.ts` to trace the checkout preview.

Look at lines 22 to 31: the frontend divides cents by 100 into floating-point dollars, chains discount and tax in unrounded floats, and only formats with `.toFixed(2)` at the very end.

---

## 11 — Root Cause 2: Per-Line API Rounding
> Phase 1: Diagnose · ~07:15

### DO
- Explorer (left) → `src/services/orderPricing.ts`
- Point at lines 23–34 (the `for` loop)

### SAY
Next in `src/services`, let's open `orderPricing.ts`.

Look at lines 23 to 34: the Order API loops over every line item, calls `Math.round` on each line's discount and tax independently, and sums the rounded results. Across multi-item carts, that accumulates multi-cent drift.

---

## 12 — Root Cause 3: Invoice Truncation
> Phase 1: Diagnose · ~07:55

### DO
- Explorer (left) → `src/services/invoiceService.ts`
- Point at lines 20–27 (`buildInvoiceAmounts`)

### SAY
Now let's open `invoiceService.ts` under `src/services`.

On lines 24 and 26, invoice creation calculates at the order level, but it uses `Math.floor` for both discount and tax — always truncating fractional cents downward instead of rounding.

---

## 13 — Hard Constraint: External Webhook Contract
> Phase 1: Diagnose · ~08:30

### DO
- Explorer (left) → `src/webhooks/orderWebhook.ts`
- Point at `assertIntegerCents` (lines 25–30)

### SAY
Before designing a fix, let's open `src/webhooks/orderWebhook.ts`.

Look at `assertIntegerCents` on line 25: the external webhook strictly rejects any non-integer total with a `RangeError`. Switching API totals to decimals is completely off the table — our single source of truth must stay in integer cents.

---

## 14 — Decision 1: Order-Level vs. Per-Line Rounding
> Phase 2: Unify Pricing · ~09:00

### DECISION
- **Constraint:** Webhook requires strict integer cents (`assertIntegerCents`).
- **Options:** Per-line rounding vs. order-level rounding.
- **Choice:** Order-level half-up rounding (`Math.round`) in integer cents.

### SAY
Here is our first key decision: where rounding happens.

Per-line rounding can help with item-level breakdowns later, but it creates multi-cent drift on multi-item carts like `ORD-1004` and `ORD-1005`.

I'm choosing order-level rounding in integer cents: sum exact integer cents first, round discount once, then round tax once on the net subtotal. This satisfies the webhook contract and sets the exact target totals for our backfill.

---

## 15 — Create `canonicalPricing.ts` (Types)
> Phase 2: Unify Pricing · ~09:45

### DO
- Explorer (left) → right-click `src/lib` → `New Folder` → `pricing`
- Right-click `src/lib/pricing` → `New File` → `canonicalPricing.ts`

### CODE
```ts
export interface PricingLineItem {
  unitPriceCents: number;
  quantity: number;
}

export interface CanonicalTotals {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
}
```

### SAY
I'm creating `src/lib/pricing/canonicalPricing.ts` as a framework-agnostic module with strict integer-cent interfaces shared across every layer.

---

## 16 — Write `calculateCanonicalTotals`
> Phase 2: Unify Pricing · ~10:20

### DO
- Continue in `canonicalPricing.ts` below `CanonicalTotals`
- (Hands off after typing — point at lines 22 & 24)
- Save (`Say: Pressing Command+S`)

### CODE
```ts
export function calculateCanonicalTotals(
  items: PricingLineItem[],
  discountPercent: number,
  taxRatePercent: number
): CanonicalTotals {
  const subtotalCents = items.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0
  );
  const discountCents = Math.round((subtotalCents * discountPercent) / 100);
  const netCents = subtotalCents - discountCents;
  const taxCents = Math.round((netCents * taxRatePercent) / 100);

  return {
    subtotalCents,
    discountCents,
    taxCents,
    totalCents: netCents + taxCents,
  };
}
```

### SAY
Notice we multiply by the percentage before dividing by 100 inside `Math.round`. That keeps every output a clean integer cent value with order-level rounding.

---

## 17 — Decision 2: Shared Client Math vs. Server-Only Totals
> Phase 2: Unify Pricing · ~11:10

### DECISION
- **Options:** Pass all totals strictly from the server vs. share pure cent math with the client.
- **Choice:** Share `calculateCanonicalTotals` in `cartMath.ts` + format with `formatCents`.

### SAY
Second judgment call: how the frontend gets its totals.

Relying only on server-passed totals guarantees parity, but loses instant client recalculation.

Because `canonicalPricing.ts` is pure TypeScript with zero database dependencies, sharing it directly in `cartMath.ts` eliminates browser float math while keeping instant UI updates.

---

## 18 — Refactor `cartMath.ts` (Imports & Types)
> Phase 2: Unify Pricing · ~11:50

### DO
- Editor tab (top) → `cartMath.ts`
- Add 2 imports at top; DELETE float fields (lines 7–10)

### CODE
```diff
+import { formatCents } from "@/lib/formatters/currency";
+import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
+
 export interface CartLineItem {
   unitPriceCents: number;
   quantity: number;
 }

 export interface CartDisplaySummary {
-  subtotal: number;
-  discount: number;
-  tax: number;
-  total: number;
+  subtotalCents: number;
+  discountCents: number;
+  taxCents: number;
+  totalCents: number;
   subtotalFormatted: string;
   discountFormatted: string;
   taxFormatted: string;
   totalFormatted: string;
 }
```

### SAY
In `cartMath.ts`, I'm importing `calculateCanonicalTotals` and `formatCents`, and replacing the float dollar fields on `CartDisplaySummary` with integer cent fields.

---

## 19 — Refactor `cartMath.ts` (Calculation Body)
> Phase 2: Unify Pricing · ~12:30

### DO
- Still in `cartMath.ts` → DELETE lines 22–41 (float math & `.toFixed(2)`)
- Save (`Say: Pressing Command+S`)

### CODE
```diff
 export function calculateCartDisplay(
   items: CartLineItem[],
   discountPercent: number,
   taxRatePercent: number
 ): CartDisplaySummary {
-  const subtotal = items.reduce((sum, item) => {
-    const unitPriceDollars = item.unitPriceCents / 100;
-    return sum + unitPriceDollars * item.quantity;
-  }, 0);
-
-  const discounted = subtotal * (1 - discountPercent / 100);
-  const discount = subtotal - discounted;
-  const total = discounted * (1 + taxRatePercent / 100);
-  const tax = total - discounted;
+  const totals = calculateCanonicalTotals(items, discountPercent, taxRatePercent);

   return {
-    subtotal,
-    discount,
-    tax,
-    total,
-    subtotalFormatted: `$${subtotal.toFixed(2)}`,
-    discountFormatted: `$${discount.toFixed(2)}`,
-    taxFormatted: `$${tax.toFixed(2)}`,
-    totalFormatted: `$${total.toFixed(2)}`,
+    ...totals,
+    subtotalFormatted: formatCents(totals.subtotalCents),
+    discountFormatted: formatCents(totals.discountCents),
+    taxFormatted: formatCents(totals.taxCents),
+    totalFormatted: formatCents(totals.totalCents),
   };
 }
```

### SAY
Now `calculateCartDisplay` delegates directly to `calculateCanonicalTotals` and formats every string with `formatCents`. Zero float math left in the browser.

---

## 20 — Refactor `orderPricing.ts`
> Phase 2: Unify Pricing · ~13:15

### DO
- Editor tab (top) → `orderPricing.ts`
- DELETE duplicate interfaces (lines 1–11) & per-line loop (lines 18–41)
- Save (`Say: Pressing Command+S`)

### CODE
```diff
-export interface PricingLineItem {
-  unitPriceCents: number;
-  quantity: number;
-}
-
-export interface OrderApiTotals {
-  subtotalCents: number;
-  discountCents: number;
-  taxCents: number;
-  totalCents: number;
-}
+import {
+  calculateCanonicalTotals,
+  type CanonicalTotals,
+  type PricingLineItem,
+} from "@/lib/pricing/canonicalPricing";
+
+export type { PricingLineItem };
+export type OrderApiTotals = CanonicalTotals;

 export function calculateOrderApiTotals(
   items: PricingLineItem[],
   discountPercent: number,
   taxRatePercent: number
 ): OrderApiTotals {
-  let subtotalCents = 0;
-  let discountCents = 0;
-  let taxCents = 0;
-  let totalCents = 0;
-
-  for (const item of items) {
-    const lineSubtotal = item.unitPriceCents * item.quantity;
-    const lineDiscount = Math.round(lineSubtotal * (discountPercent / 100));
-    const lineNet = lineSubtotal - lineDiscount;
-    const lineTax = Math.round(lineNet * (taxRatePercent / 100));
-    const lineTotal = lineNet + lineTax;
-
-    subtotalCents += lineSubtotal;
-    discountCents += lineDiscount;
-    taxCents += lineTax;
-    totalCents += lineTotal;
-  }
-
-  return {
-    subtotalCents,
-    discountCents,
-    taxCents,
-    totalCents,
-  };
+  return calculateCanonicalTotals(items, discountPercent, taxRatePercent);
 }
```

### SAY
In `orderPricing.ts`, I'm removing the per-line rounding loop and delegating straight to `calculateCanonicalTotals`, while keeping the exported types compatible for existing callers.

---

## 21 — Refactor `invoiceService.ts`
> Phase 2: Unify Pricing · ~14:00

### DO
- Editor tab (top) → `invoiceService.ts`
- ADD import on line 2; DELETE `Math.floor` body (lines 20–34)
- Save (`Say: Pressing Command+S`)

### CODE
```diff
 import { prisma } from "@/lib/prisma";
+import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
```
```diff
 export function buildInvoiceAmounts(
   items: InvoiceLineItem[],
   discountPercent: number,
   taxRatePercent: number
 ): InvoiceAmounts {
-  const subtotalCents = items.reduce(
-    (sum, item) => sum + item.unitPriceCents * item.quantity,
-    0
-  );
-  const discountCents = Math.floor(subtotalCents * (discountPercent / 100));
-  const netCents = subtotalCents - discountCents;
-  const taxCents = Math.floor(netCents * (taxRatePercent / 100));
-  const totalCents = netCents + taxCents;
-
-  return {
-    subtotalCents,
-    discountCents,
-    taxCents,
-    totalCents,
-  };
+  return calculateCanonicalTotals(items, discountPercent, taxRatePercent);
 }
```

### SAY
In `invoiceService.ts`, I'm replacing the `Math.floor` logic inside `buildInvoiceAmounts` with `calculateCanonicalTotals`, so every newly created invoice matches the UI and API to the cent.

---

## 22 — Checkpoint: Run Tests After Pricing Unification
> Phase 2: Unify Pricing · ~14:35

### DO
- Bottom terminal (tab 2)

### PREDICT
I'll run `npm test` in the bottom terminal. I expect all 5 existing tests to remain green, proving zero regressions and confirming the external webhook contract is intact.

### CODE
```bash
npm test
```

### VERIFY
All 5 tests pass across `orderPricing.test.ts` and `webhookContract.test.ts`.

---

## 23 — Checkpoint: Reload `ORD-1005` in Simple Browser
> Phase 2: Unify Pricing · ~15:00

### DO
- Switch to Simple Browser tab inside Cursor
- Navigate to / reload `http://localhost:3000/orders/ORD-1005`

### PREDICT
When I reload `ORD-1005`, Cart UI and Order API should now agree at `$9.19` (`919` cents), while the `ISSUED` Stored Invoice still holds `$9.20` (`920` cents) because historical database rows haven't been reconciled yet.

### VERIFY
Confirmed: Cart UI is `$9.19`, Order API is `$9.19` (`919c`), and Stored Invoice is still `$9.20` (`920c`). That leads directly into Phase 3.

---

## 24 — Decision 3: Append-Only Ledger vs. Editing Issued Invoices
> Phase 3: Backfill · ~15:30

### DECISION
- **Constraint:** Accounting immutability — `ISSUED` invoices must never be overwritten.
- **Options:** Edit `Invoice` rows directly vs. separate append-only `ReconciliationAdjustment` table.
- **Choice:** Update `DRAFT`/`PENDING` in place; attach append-only `ReconciliationAdjustment` entries to `ISSUED` invoices.

### SAY
Third key decision: how to reconcile already-issued invoices.

Once an invoice is issued to a customer, mutating its stored total breaks audit trails and tax reporting.

So we'll update mutable `DRAFT` and `PENDING` invoices in place, and add an append-only `ReconciliationAdjustment` ledger table for `ISSUED` invoices so `stored + adjustments` equals the canonical total.

---

## 25 — Evolve `prisma/schema.prisma`
> Phase 3: Backfill · ~16:15

### DO
- Explorer (left) → `prisma/schema.prisma` (scroll to line 49)
- ADDITIONS ONLY — delete nothing
- Save (`Say: Pressing Command+S`)

### CODE
```diff
 model Invoice {
   id            String    @id @default(cuid())
   invoiceNumber String    @unique
   orderId       String    @unique
   order         Order     @relation(fields: [orderId], references: [id], onDelete: Cascade)
   status        String    @default("DRAFT")
   subtotalCents Int
   discountCents Int
   taxCents      Int
   totalCents    Int
   issuedAt      DateTime?
+  adjustments   ReconciliationAdjustment[]
 }
+
+model ReconciliationAdjustment {
+  id             String   @id @default(cuid())
+  invoiceId      String
+  invoice        Invoice  @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
+  amountCents    Int
+  reason         String
+  idempotencyKey String   @unique
+  createdAt      DateTime @default(now())
+}
```

### SAY
I'm adding the `adjustments` relation to `Invoice` and defining `ReconciliationAdjustment` with a unique `idempotencyKey` as a database-level guardrail against duplicates.

---

## 26 — Push Schema to SQLite
> Phase 3: Backfill · ~17:00

### DO
- Bottom terminal (tab 2)

### PREDICT
I'll run `npm run db:push`. I expect Prisma to add the `ReconciliationAdjustment` table without dropping existing orders or invoices, and regenerate the Prisma Client.

### CODE
```bash
npm run db:push
```

### VERIFY
SQLite is in sync with our updated schema and Prisma Client regenerated cleanly.

---

## 27 — Decision 4: Net-Balance Delta vs. Boolean Flag
> Phase 3: Backfill · ~17:40

### DECISION
- **Constraint:** Repeatable operations — retries must never create duplicate adjustments.
- **Options:** Simple boolean `reconciled` flag vs. net-balance delta + unique `idempotencyKey`.
- **Choice:** Compute `delta = canonical - (stored + existingAdj)` + deterministic `idempotencyKey`.

### SAY
Fourth judgment call: guaranteeing backfill idempotency.

A boolean `reconciled` flag is fragile if future adjustments are ever added and doesn't verify the math.

Instead, we compute the remaining net-balance delta — `canonical - (stored + existingAdj)` — skip whenever `delta` is zero, and write a deterministic `idempotencyKey`.

---

## 28 — Create `reconcileInvoices.ts` (Setup & Query)
> Phase 3: Backfill · ~18:20

### DO
- Explorer (left) → right-click `prisma` → `New File` → `reconcileInvoices.ts`

### CODE
```ts
import { PrismaClient } from "@prisma/client";
import { calculateCanonicalTotals } from "../src/lib/pricing/canonicalPricing";

export async function reconcileAllInvoices(db: PrismaClient) {
  const orders = await db.order.findMany({
    include: {
      items: true,
      invoice: { include: { adjustments: true } },
    },
    orderBy: { id: "asc" },
  });

  let updatedMutable = 0;
  let adjustedIssued = 0;
  let unchanged = 0;
```

### SAY
I'm creating `prisma/reconcileInvoices.ts` and exporting `reconcileAllInvoices` with an injected `PrismaClient` so we can both run it from the CLI and test idempotency directly in Vitest.

---

## 29 — Backfill: Mutable `DRAFT` & `PENDING` Branch
> Phase 3: Backfill · ~19:00

### DO
- Continue inside `reconcileAllInvoices` in `prisma/reconcileInvoices.ts`
- (Hands off after typing — point at `db.invoice.update`)

### CODE
```ts
  for (const order of orders) {
    const invoice = order.invoice;
    if (!invoice) continue;

    const canonical = calculateCanonicalTotals(
      order.items,
      order.discountPercent,
      order.taxRatePercent
    );

    if (invoice.status === "DRAFT" || invoice.status === "PENDING") {
      if (
        invoice.totalCents === canonical.totalCents &&
        invoice.taxCents === canonical.taxCents &&
        invoice.discountCents === canonical.discountCents
      ) {
        unchanged++;
        continue;
      }
      await db.invoice.update({ where: { id: invoice.id }, data: canonical });
      updatedMutable++;
```

### SAY
For `DRAFT` and `PENDING` invoices, no customer document has been issued yet. If any component differs from canonical, we update the row in place; otherwise we count it unchanged.

---

## 30 — Backfill: Immutable `ISSUED` Branch & CLI Entry
> Phase 3: Backfill · ~19:45

### DO
- Finish `prisma/reconcileInvoices.ts`
- (Hands off — point at `delta` and `idempotencyKey`)
- Save (`Say: Pressing Command+S`)

### CODE
```ts
    } else if (invoice.status === "ISSUED") {
      const existingAdj = invoice.adjustments.reduce((s, a) => s + a.amountCents, 0);
      const delta = canonical.totalCents - (invoice.totalCents + existingAdj);
      if (delta === 0) {
        unchanged++;
        continue;
      }
      await db.reconciliationAdjustment.create({
        data: {
          invoiceId: invoice.id,
          amountCents: delta,
          reason: `Canonical rounding reconciliation (${invoice.totalCents}c -> ${canonical.totalCents}c)`,
          idempotencyKey: `reconcile:${invoice.id}:${invoice.totalCents}:${canonical.totalCents}`,
        },
      });
      adjustedIssued++;
    }
  }

  return { inspected: orders.length, updatedMutable, adjustedIssued, unchanged };
}

if (process.argv[1]?.endsWith("reconcileInvoices.ts")) {
  const prisma = new PrismaClient();
  reconcileAllInvoices(prisma)
    .then((res) => console.log("Reconciliation result:", res))
    .finally(() => prisma.$disconnect());
}
```

### SAY
For `ISSUED` invoices, we never call `invoice.update`. We compute the remaining net delta and append a signed `ReconciliationAdjustment` with a unique `idempotencyKey`.

---

## 31 — Add `db:reconcile` Script to `package.json`
> Phase 3: Backfill · ~20:35

### DO
- Explorer (left) → `package.json` (line 13)
- ADDITIONS ONLY — delete nothing
- Save (`Say: Pressing Command+S`)

### CODE
```diff
     "db:push": "prisma db push",
     "db:seed": "tsx prisma/seed.ts",
+    "db:reconcile": "tsx prisma/reconcileInvoices.ts",
     "db:reset": "prisma db push --force-reset && tsx prisma/seed.ts"
```

### SAY
In `package.json`, I'm adding `db:reconcile` under scripts so engineers and Finance Ops have a clean repeatable command.

---

## 32 — Run Backfill: First Execution (Run 1)
> Phase 3: Backfill · ~21:00

### DO
- Bottom terminal (tab 2)

### PREDICT
I'm running `npm run db:reconcile` for the first time across all 8 seeded orders.
I expect 3 unchanged (`ORD-1001`–`1003`), 2 mutable updates (`ORD-1006` pending and `ORD-1007` draft), and 3 issued adjustments (`ORD-1004`, `ORD-1005`, `ORD-1008`).

### CODE
```bash
npm run db:reconcile
```

### VERIFY
Exact match: `{ inspected: 8, updatedMutable: 2, adjustedIssued: 3, unchanged: 3 }`.

---

## 33 — Run Backfill Again: Idempotency Proof (Run 2)
> Phase 3: Backfill · ~21:45

### DO
- Bottom terminal (tab 2)

### PREDICT
Now I'll run `npm run db:reconcile` a second time immediately.
Because mutable rows match canonical and every issued invoice's net delta is now zero, I expect `updatedMutable: 0`, `adjustedIssued: 0`, and `unchanged: 8`.

### CODE
```bash
npm run db:reconcile
```

### VERIFY
Confirmed: `{ inspected: 8, updatedMutable: 0, adjustedIssued: 0, unchanged: 8 }`. Zero duplicate adjustments, completely idempotent.

---

## 34 — Include Adjustments in Order API
> Phase 4: Surface & Verify · ~22:30

### DO
- Explorer (left) → `src/app/api/orders/[id]/route.ts`
- DELETE line 22 (`invoice: true,`) and replace with `include`
- Save (`Say: Pressing Command+S`)

### CODE
```diff
-        invoice: true,
+        invoice: {
+          include: {
+            adjustments: true,
+          },
+        },
```

### SAY
In `src/app/api/orders/[id]/route.ts`, I'm including `adjustments` on the `invoice` query so API consumers see the audit trail while `totals` and `webhook` stay unchanged.

---

## 35 — Load Adjustments in Order Detail Page
> Phase 4: Surface & Verify · ~23:10

### DO
- Explorer (left) → `src/app/orders/[id]/page.tsx`
- DELETE line 55 (`invoice: true,`) and replace with `include`

### CODE
```diff
-      invoice: true,
+      invoice: {
+        include: {
+          adjustments: true,
+        },
+      },
```

### SAY
In `src/app/orders/[id]/page.tsx`, I'm loading `invoice.adjustments` in the server query so we can surface them inside the Stored Invoice card.

---

## 36 — Render Reconciliation Box in Stored Invoice Card
> Phase 4: Surface & Verify · ~23:45

### DO
- Still in `page.tsx` → scroll to line 310 (between `Invoice Total` and `Invoice Metadata`)
- ADDITIONS ONLY — delete nothing
- Save (`Say: Pressing Command+S`)

### CODE
```diff
                   <span className="font-mono text-2xl font-semibold tracking-tight">
                     {formatCents(order.invoice.totalCents)}
                   </span>
                 </div>

+                {order.invoice.adjustments.length > 0 ? (() => {
+                  const adjTotal = order.invoice.adjustments.reduce((s, a) => s + a.amountCents, 0);
+                  const netTotal = order.invoice.totalCents + adjTotal;
+                  return (
+                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-xs">
+                      <div className="flex items-center justify-between font-medium text-emerald-900">
+                        <span>Reconciliation Adjustment</span>
+                        <span className="font-mono">
+                          {adjTotal > 0 ? "+" : ""}{formatCents(adjTotal)} ({adjTotal}c)
+                        </span>
+                      </div>
+                      <div className="mt-1 flex items-center justify-between font-mono text-emerald-950">
+                        <span>Reconciled Net Total</span>
+                        <span className="font-semibold">{formatCents(netTotal)} ({netTotal}c)</span>
+                      </div>
+                    </div>
+                  );
+                })() : null}
+
                 <div className="rounded-lg border bg-muted/35 p-3 text-xs">
                   <p className="mb-2 font-medium text-muted-foreground">
                     Invoice Metadata
```

### SAY
Whenever an issued invoice has adjustments, Finance Ops sees the untouched original Invoice Total above, followed by a green card showing the signed Reconciliation Adjustment and the Reconciled Net Total.

---

## 37 — Create `reconciliation.test.ts` (Setup)
> Phase 4: Surface & Verify · ~24:45

### DO
- Explorer (left) → right-click `tests` → `New File` → `reconciliation.test.ts`

### CODE
```ts
import { PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { calculateCartDisplay } from "@/lib/formatters/cartMath";
import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
import { buildInvoiceAmounts } from "@/services/invoiceService";
import { calculateOrderApiTotals } from "@/services/orderPricing";
import { buildOrderWebhookPayload } from "@/webhooks/orderWebhook";
import { reconcileAllInvoices } from "../prisma/reconcileInvoices";

const prisma = new PrismaClient();

afterAll(async () => {
  await prisma.$disconnect();
});
```

### SAY
Now let's create `tests/reconciliation.test.ts` to lock in every pricing, immutability, and idempotency invariant automatically.

---

## 38 — Test 1: Fractional Order Cases
> Phase 4: Surface & Verify · ~25:25

### DO
- Continue in `tests/reconciliation.test.ts`

### CODE
```ts
describe("Pricing reconciliation & immutability", () => {
  it("matches UI, API, Invoice, and Webhook to 0 cents on fractional orders", () => {
    const cases = [
      { items: [{ unitPriceCents: 499, quantity: 1 }, { unitPriceCents: 499, quantity: 1 }, { unitPriceCents: 499, quantity: 1 }], disc: 15, tax: 10, expected: 1399 },
      { items: [{ unitPriceCents: 333, quantity: 1 }, { unitPriceCents: 333, quantity: 1 }, { unitPriceCents: 333, quantity: 1 }], disc: 15, tax: 8.25, expected: 919 },
      { items: [{ unitPriceCents: 1999, quantity: 1 }, { unitPriceCents: 749, quantity: 2 }], disc: 12.5, tax: 7.5, expected: 3290 },
      { items: [{ unitPriceCents: 33, quantity: 3 }, { unitPriceCents: 33, quantity: 3 }, { unitPriceCents: 33, quantity: 3 }], disc: 15, tax: 8.5, expected: 273 },
      { items: [{ unitPriceCents: 999, quantity: 1 }, { unitPriceCents: 999, quantity: 1 }, { unitPriceCents: 999, quantity: 1 }, { unitPriceCents: 999, quantity: 1 }], disc: 7, tax: 9, expected: 4050 },
    ];
```

### SAY
Our first test covers all five fractional order patterns — the exact cases where float math, per-line rounding, and truncation previously drifted apart.

---

## 39 — Test 1: Cross-Layer Parity Assertions
> Phase 4: Surface & Verify · ~26:10

### DO
- Continue inside the first `it(...)` in `tests/reconciliation.test.ts`
- (Hands off — point at the 5 `expect` lines)

### CODE
```ts
    for (const c of cases) {
      const canonical = calculateCanonicalTotals(c.items, c.disc, c.tax);
      const cart = calculateCartDisplay(c.items, c.disc, c.tax);
      const api = calculateOrderApiTotals(c.items, c.disc, c.tax);
      const inv = buildInvoiceAmounts(c.items, c.disc, c.tax);
      const webhook = buildOrderWebhookPayload({ id: "ORD-TEST", status: "DRAFT" }, api);

      expect(canonical.totalCents).toBe(c.expected);
      expect(cart.totalCents).toBe(canonical.totalCents);
      expect(api.totalCents).toBe(canonical.totalCents);
      expect(inv.totalCents).toBe(canonical.totalCents);
      expect(webhook.totalCents).toBe(canonical.totalCents);
    }
  });
```

### SAY
For every case, we assert zero-cent discrepancy across canonical pricing, Cart UI, Order API, Invoice creation, and the external integer-cent webhook payload.

---

## 40 — Test 2: DB Immutability & Net Balance
> Phase 4: Surface & Verify · ~26:55

### DO
- Continue in `tests/reconciliation.test.ts`

### CODE
```ts
  it("enforces zero-cent reconciliation, ISSUED immutability, and backfill idempotency", async () => {
    const orders = await prisma.order.findMany({
      include: { items: true, invoice: { include: { adjustments: true } } },
      orderBy: { id: "asc" },
    });

    const immutableOriginals: Record<string, number> = {
      "ORD-1001": 1980,
      "ORD-1004": 1400,
      "ORD-1005": 920,
      "ORD-1008": 4051,
    };

    for (const order of orders) {
      const canonical = calculateCanonicalTotals(order.items, order.discountPercent, order.taxRatePercent);
      const invoice = order.invoice!;
      const adjSum = invoice.adjustments.reduce((s, a) => s + a.amountCents, 0);

      if (invoice.status === "ISSUED") {
        expect(invoice.totalCents).toBe(immutableOriginals[order.id]);
        expect(invoice.totalCents + adjSum).toBe(canonical.totalCents);
      } else {
        expect(invoice.totalCents).toBe(canonical.totalCents);
        expect(invoice.adjustments).toHaveLength(0);
      }
    }
```

### SAY
Our second test inspects the live database: `ISSUED` invoices must keep their exact original totals while `totalCents + adjSum` matches canonical, and mutable orders must match directly with zero adjustments.

---

## 41 — Test 2: Backfill Idempotency Assertion
> Phase 4: Surface & Verify · ~27:45

### DO
- Finish `tests/reconciliation.test.ts`
- Save (`Say: Pressing Command+S`)

### CODE
```ts
    const rerun = await reconcileAllInvoices(prisma);
    expect(rerun.updatedMutable).toBe(0);
    expect(rerun.adjustedIssued).toBe(0);
    expect(rerun.unchanged).toBe(orders.length);
  });
});
```

### SAY
Finally, the test re-runs `reconcileAllInvoices` directly and asserts zero mutable updates, zero new adjustments, and every order unchanged.

---

## 42 — Final Verify: Run Full Test Suite
> Final Verification · ~28:30

### DO
- Bottom terminal (tab 2)

### PREDICT
I'll run the full Vitest suite via `npm test`. I expect all 3 test files and all 7 tests to pass — covering baseline pricing, the integer-cent webhook contract, fractional parity, DB immutability, and backfill idempotency.

### CODE
```bash
npm test
```

### VERIFY
All 3 test files pass — 7 out of 7 tests green.

---

## 43 — Final Verify: Live UI (`ORD-1005` — `ISSUED`)
> Final Verification · ~29:15

### DO
- Switch to Simple Browser tab → reload `http://localhost:3000/orders/ORD-1005`
- Inside **Order API & Webhook** card (middle) → click `Refresh`
- Point across all 3 cards (1s each)

### PREDICT
Reloading `ORD-1005`, I expect `$9.19` in Cart UI, `$9.19` (`919c`) in Order API & Webhook, and the `ISSUED` Stored Invoice still at `$9.20` (`920c`) with a green Reconciliation Adjustment of `-$0.01 (-1c)` and Reconciled Net Total of `$9.19 (919c)`.

### VERIFY
Exact match across all three cards: Cart UI `$9.19`, Order API & Webhook `$9.19 (919c)`, and Stored Invoice `$9.20` intact with `-$0.01` adjustment giving `$9.19 (919c)` net.

---

## 44 — Final Verify: Live UI (`ORD-1006` — `PENDING`)
> Final Verification · ~30:05

### DO
- Top-right → click `All Orders`
- Click `Inspect` on `ORD-1006` (`PENDING`)
- Point across all 3 cards

### PREDICT
On `ORD-1006`, because it's `PENDING`, I expect all three cards to agree directly at `$32.90` (`3290c`) with no adjustment box.

### VERIFY
Confirmed: `$32.90` in Cart UI, `$32.90 (3290c)` in Order API & Webhook, and `$32.90 (3290c)` in Stored Invoice — updated cleanly in place with zero adjustments.

---

## 45 — Save All & Final Check
> Final Verification · ~30:45

### DO
- Top-left menu → `File` → `Save All`
- Confirm no unsaved dots on any Cursor editor tabs

### SAY
All files are saved, all seven tests are green, and the live Finance Ops console reconciles to zero cents across every layer.

---

## 46 — Epilogue: Approach & Key Decisions
> Epilogue · ~31:00 (HARD CAP 04:00 — Cursor stays still!)

### DO
- (Keep mouse still on Cursor — do NOT open TaskRecorder yet!)

### SAY
To wrap up: instead of masking the discrepancy in the UI, we traced it to three divergent rounding policies — browser floats, per-line rounding, and order-level truncation — and unified them onto one pure integer-cent calculation.

Two real constraints drove the architecture: the external integer-cent webhook contract anchored all math in minor units, and accounting immutability kept issued invoices untouched by introducing an append-only adjustment ledger with a net-balance delta and unique idempotency key.

---

## 47 — Epilogue: Quality, Limitations & Next Steps
> Epilogue · ~32:10 (HARD CAP 04:00)

### SAY
We have automated proof across fractional test cases, the live database, and repeated backfill runs.

From here, natural next steps for this billing system would be sequential partial refunds that prorate discounts and taxes without mutating issued invoices, hardened webhook delivery with retries and signing, and multi-rate tax or multi-currency minor-unit support.

---

## 48 — Epilogue: Novice Pitfalls vs. Production Fix
> Epilogue · ~33:05 (HARD CAP 04:00)

### SAY
A less experienced engineer often falls into four traps here:
patching display formatting in the UI while leaving the API and database out of sync;
running a blanket update that overwrites issued invoices and corrupts audit history;
writing a one-off backfill that adds duplicate adjustments on retries;
or switching API totals to decimals and breaking downstream integer-cent webhooks.

Fixing the root cause once, separating mutable from immutable records, enforcing idempotency, and proving every invariant with tests avoids all four.

---

## 49 — Stop Recording
> Epilogue · ~34:00

### DO
- (Finish speaking COMPLETELY first!)
- Dock (left/right) → bring **TaskRecorder** to front
- Click `Stop Recording`
- Wait calmly until status returns to `Idle`

---

## 50 — Post-Recording QC Checklist (OFF CAMERA)
> Post-QC · Off Camera

### DO
- [ ] **Blind-listen test in QuickTime:** Listen 2–3 min without looking — is *What + Where* clear from audio alone?
- [ ] **Audio check:** Clean audio at start, middle, and end
- [ ] **Screenshot density:** `recording_TIMESTAMP` has `> 0.5 PNGs/sec` (e.g. `> 900` PNGs for 30 min)
- [ ] **Do NOT modify** anything inside `recording_TIMESTAMP`
- [ ] **Package:** Build `Deliverables.zip` keeping `Metadata.rtf`, `video.mp4`, and `recording_TIMESTAMP.zip` outside
