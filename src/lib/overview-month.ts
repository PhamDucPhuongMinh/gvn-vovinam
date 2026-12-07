import type { ClubState } from "./types";
import { monthlyCategories } from "./financial-report";
import {
  revenueByPaymentMethod,
  expenseByPaymentMethod,
} from "./payment-method";
export function overviewMonth(state: ClubState, period: string) {
  const entries = state.entries.filter(
    (entry) => !entry.voided && entry.month === period,
  );
  const students = state.students.filter(
    (student) =>
      student.joined <= period &&
      (student.left ? period < student.left : student.status === "active"),
  );
  const groups = [
    ...state.classes.map((group) => ({
      id: group.id,
      name: group.name,
      students: students.filter((student) => student.classId === group.id),
    })),
    {
      id: "unassigned",
      name: "Chưa xếp lớp",
      students: students.filter(
        (student) =>
          !state.classes.some((group) => group.id === student.classId),
      ),
    },
  ].filter((group) => group.students.length);
  const categories = monthlyCategories(entries, period);
  return {
    incomeCategories: categories
      .map((group) => ({
        key: group.category,
        label: group.category,
        amount: group.revenue,
      }))
      .filter((slice) => slice.amount > 0),
    expenseCategories: categories
      .map((group) => ({
        key: group.category,
        label: group.category,
        amount: group.cost,
      }))
      .filter((slice) => slice.amount > 0),
    receipts: revenueByPaymentMethod(entries),
    expenses: expenseByPaymentMethod(entries),
    groups,
    studentCount: students.length,
    hasLegacy: entries.some((entry) => entry.kind === "legacy_margin"),
  };
}
