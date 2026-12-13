export const ORDER_STATUSES = [
  "OPEN",
  "QUEUED",
  "PREPARING",
  "READY",
  "SERVED",
  "PAID",
  "VOID",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const TERMINAL_STATUSES: readonly OrderStatus[] = ["PAID", "VOID"];

const ALLOWED: Record<OrderStatus, readonly OrderStatus[]> = {
  OPEN: ["QUEUED", "VOID"],
  QUEUED: ["PREPARING", "VOID"],
  PREPARING: ["READY", "VOID"],
  READY: ["SERVED", "PAID", "VOID"],
  SERVED: ["PAID", "VOID"],
  PAID: [],
  VOID: [],
};

export class IllegalTransitionError extends Error {
  readonly from: OrderStatus;
  readonly to: OrderStatus;

  constructor(from: OrderStatus, to: OrderStatus) {
    super(`Status pesanan ini tidak bisa menjadi "${STATUS_LABEL[to]}" sekarang`);
    this.name = "IllegalTransitionError";
    this.from = from;
    this.to = to;
  }
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED[from].includes(to);
}

export function assertTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransition(from, to)) throw new IllegalTransitionError(from, to);
}

export function isTerminal(status: OrderStatus): boolean {
  return TERMINAL_STATUSES.includes(status);
}

/** Items can only be edited while the order has not been sent. */
export function isEditable(status: OrderStatus): boolean {
  return status === "OPEN";
}

export function isPayable(status: OrderStatus): boolean {
  return status === "READY" || status === "SERVED";
}

export function isVoidable(status: OrderStatus): boolean {
  return !isTerminal(status);
}

/** Kitchen ticks an item; the order follows the item aggregate. */
export function statusAfterTick(current: OrderStatus, allItemsReady: boolean): OrderStatus {
  if (current === "QUEUED") return allItemsReady ? "READY" : "PREPARING";
  if (current === "PREPARING") return allItemsReady ? "READY" : "PREPARING";
  return current;
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  OPEN: "Draft",
  QUEUED: "Menunggu dapur",
  PREPARING: "Dimasak",
  READY: "Siap antar",
  SERVED: "Disajikan",
  PAID: "Lunas",
  VOID: "Void",
};
