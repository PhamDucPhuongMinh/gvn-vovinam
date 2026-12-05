import type { Entry } from "./types";
import { financialTotals } from "./finance";
import { revenueByPaymentMethod } from "./payment-method";

export function monthlyCategories(entries: Entry[], month: string) {
  const groups = new Map<string, Entry[]>();
  for (const entry of entries) {
    if (entry.voided || entry.month !== month) continue;
    const category = entry.category.trim() || "Khác";
    const group = groups.get(category) || [];
    group.push(entry);
    groups.set(category, group);
  }
  return [...groups]
    .map(([category, transactions]) => ({
      category,
      count: transactions.length,
      ...financialTotals(transactions),
      paymentMethods: revenueByPaymentMethod(transactions),
      transactions: transactions
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date)),
    }))
    .sort((a, b) => a.category.localeCompare(b.category, "vi"));
}

export function financialReport(entries: Entry[], month?: string) {
  const selected = entries.filter(
    (entry) => !entry.voided && (!month || entry.month === month),
  );
  const periods = [...new Set(selected.map((entry) => entry.month))].sort(
    (a, b) => b.localeCompare(a),
  );
  const rows = periods.map((period) => ({
    period,
    ...financialTotals(selected.filter((entry) => entry.month === period)),
    paymentMethods: revenueByPaymentMethod(
      selected.filter((entry) => entry.month === period),
    ),
  }));
  return {
    ...financialTotals(selected),
    paymentMethods: revenueByPaymentMethod(selected),
    rows,
    count: selected.length,
    legacyProfit: selected
      .filter((entry) => entry.kind === "legacy_margin")
      .reduce((sum, entry) => sum + entry.amount, 0),
    hasLegacy: selected.some((entry) => entry.kind === "legacy_margin"),
  };
}
