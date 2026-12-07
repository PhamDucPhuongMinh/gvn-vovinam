import type { Entry, PaymentMethod } from "./types";
export const PAYMENT_METHODS = ["cash", "bank"] as const;
export const paymentMethodLabel = (method?: PaymentMethod) =>
  method === "cash" ? "Tiền mặt" : "Ngân hàng";
export const isRevenueEntry = (entry: Pick<Entry, "kind">) =>
  ["tuition", "income", "sale"].includes(entry.kind);
export function revenueByPaymentMethod(entries: Entry[]) {
  const totals = { cash: 0, bank: 0 };
  for (const entry of entries) {
    if (!entry.voided && isRevenueEntry(entry))
      totals[entry.paymentMethod === "cash" ? "cash" : "bank"] += entry.amount;
  }
  return totals;
}

export function expenseByPaymentMethod(entries: Entry[]) {
  const totals = { cash: 0, bank: 0 };
  for (const entry of entries) {
    if (entry.voided) continue;
    const amount =
      entry.kind === "expense" || entry.kind === "purchase"
        ? entry.amount
        : entry.kind === "sale"
          ? entry.cost || 0
          : 0;
    totals[entry.paymentMethod === "cash" ? "cash" : "bank"] += amount;
  }
  return totals;
}
