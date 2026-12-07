import type { ClubState, Entry } from "./types";
import { financialTotals } from "./finance";
import { matchesSelectOption } from "./select-search";

export type TransactionFilters = {
  query: string;
  direction: string;
  category: string;
  method: string;
  dates: [string, string];
};
export const emptyTransactionFilters = (): TransactionFilters => ({
  query: "",
  direction: "",
  category: "",
  method: "",
  dates: ["", ""],
});
export function filterMonthTransactions(
  state: ClubState,
  period: string,
  filters: TransactionFilters,
) {
  const names = new Map(
    state.students.map((student) => [student.id, student.name]),
  );
  return state.entries
    .filter((entry) => {
      if (entry.voided || entry.month !== period) return false;
      const totals = financialTotals([entry]);
      if (filters.direction === "income" && totals.revenue <= 0) return false;
      if (filters.direction === "expense" && totals.cost <= 0) return false;
      if (
        filters.category &&
        (entry.category.trim() || "Khác") !== filters.category
      )
        return false;
      if (
        filters.method &&
        (entry.kind === "legacy_margin" ||
          (entry.paymentMethod || "bank") !== filters.method)
      )
        return false;
      if (filters.dates[0] && (!entry.date || entry.date < filters.dates[0]))
        return false;
      if (filters.dates[1] && (!entry.date || entry.date > filters.dates[1]))
        return false;
      return matchesSelectOption(
        {
          label: [
            entry.description,
            entry.notes,
            entry.category,
            names.get(entry.studentId || ""),
          ]
            .filter(Boolean)
            .join(" "),
          value: entry.id,
        },
        filters.query,
      );
    })
    .sort((a: Entry, b: Entry) => b.date.localeCompare(a.date));
}
