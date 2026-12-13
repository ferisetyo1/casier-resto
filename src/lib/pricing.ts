export type PricedLine = { price: number; qty: number };

export type DiscountInput = {
  type?: "NONE" | "PERCENT" | "AMOUNT" | null;
  value?: number | null;
};

export type PricingInput = {
  servicePercent: number;
  taxPercent: number;
  discountType?: DiscountInput["type"];
  discountValue?: number | null;
};

export type Totals = {
  gross: number;
  discount: number;
  subtotal: number;
  service: number;
  tax: number;
  total: number;
};

/**
 * Order of operations (fixed by ADR and tested):
 *   gross = Σ price × qty
 *   subtotal = gross − discount            (discount clamps to gross)
 *   service = round(subtotal × service%)   (0 for takeaway/delivery, snapshot)
 *   tax     = round((subtotal + service) × PPN%)
 *   total   = subtotal + service + tax
 * Each component rounds to whole rupiah, so the receipt reconciles exactly.
 */
export function computeTotals(
  lines: readonly PricedLine[],
  {
    servicePercent,
    taxPercent,
    discountType = "NONE",
    discountValue = 0,
  }: PricingInput,
): Totals {
  const gross = lines.reduce(
    (sum, line) => sum + Math.max(0, Math.trunc(line.price)) * Math.max(0, Math.trunc(line.qty)),
    0,
  );
  const discount = computeDiscount(gross, discountType, discountValue);
  const subtotal = gross - discount;
  const service = Math.round((subtotal * clampPercent(servicePercent)) / 100);
  const tax = Math.round(((subtotal + service) * clampPercent(taxPercent)) / 100);
  return { gross, discount, subtotal, service, tax, total: subtotal + service + tax };
}

export function computeDiscount(
  gross: number,
  type: DiscountInput["type"],
  value: number | null | undefined,
): number {
  const amount = Math.max(0, Math.trunc(Number(value) || 0));
  if (type === "PERCENT") {
    return Math.round((gross * clampPercent(amount)) / 100);
  }
  if (type === "AMOUNT") {
    return Math.min(gross, amount);
  }
  return 0;
}

export function computeChange(total: number, tendered: number): number {
  return Math.max(0, Math.trunc(tendered) - Math.trunc(total));
}

export function isCashSufficient(total: number, tendered: number): boolean {
  return Number.isFinite(tendered) && Math.trunc(tendered) >= Math.trunc(total);
}

export function remaining(total: number, paid: number): number {
  return Math.max(0, Math.trunc(total) - Math.trunc(paid));
}

type CashPayment = { method: string; amount: number };

/**
 * Cash the drawer gained from these payments. `amount` is already the net applied
 * amount, so the change handed back must not be subtracted again.
 */
export function cashIn(payments: readonly CashPayment[]): number {
  return payments.reduce((sum, payment) => (payment.method === "CASH" ? sum + payment.amount : sum), 0);
}

export function expectedCash(openingCash: number, payments: readonly CashPayment[]): number {
  return openingCash + cashIn(payments);
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(value, 100);
}

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Math.trunc(amount || 0));
}
