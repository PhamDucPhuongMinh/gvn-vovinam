import test from "node:test";
import assert from "node:assert/strict";
import { createEmptyState } from "../src/lib/empty-state";
import {
  emptyTransactionFilters,
  filterMonthTransactions,
} from "../src/lib/transaction-filter";
import { financialTotals } from "../src/lib/finance";

function fixture() {
  const state = createEmptyState();
  state.students = [
    { id: "student", name: "Nguyễn Đăng", joined: "2026-11", status: "active" },
  ];
  state.entries = [
    {
      id: "tuition",
      kind: "tuition",
      category: "Học phí",
      description: "Đóng học phí",
      notes: "Đã xác nhận",
      studentId: "student",
      amount: 400000,
      date: "2026-12-05",
      month: "2026-11",
      paymentMethod: "cash",
    },
    {
      id: "sale",
      kind: "sale",
      category: "Bán hàng",
      description: "Võ phục",
      amount: 300000,
      cost: 100000,
      date: "2026-11-15",
      month: "2026-11",
    },
    {
      id: "expense",
      kind: "expense",
      category: "Sân bãi",
      description: "Thuê sân",
      amount: 150000,
      date: "2026-11-01",
      month: "2026-11",
      paymentMethod: "cash",
    },
    {
      id: "undated",
      kind: "income",
      category: "Tiền khác",
      description: "Chưa ghi ngày",
      amount: 50000,
      date: "",
      month: "2026-11",
    },
    {
      id: "legacy",
      kind: "legacy_margin",
      category: "Bán hàng",
      description: "Lịch sử",
      amount: 20000,
      date: "",
      month: "2026-11",
    },
    {
      id: "void",
      kind: "income",
      category: "Tiền khác",
      description: "Đã hủy",
      amount: 50000,
      date: "2026-11-02",
      month: "2026-11",
      voided: true,
    },
    {
      id: "other",
      kind: "income",
      category: "Tiền khác",
      description: "Tháng khác",
      amount: 50000,
      date: "2026-12-02",
      month: "2026-12",
    },
  ];
  return state;
}
test("monthly transactions respect accounting month and exclude voids; search supports accents, students and notes", () => {
  const state = fixture();
  const filters = emptyTransactionFilters();
  assert.deepEqual(
    filterMonthTransactions(state, "2026-11", filters).map((e) => e.id),
    ["tuition", "sale", "expense", "undated", "legacy"],
  );
  for (const query of ["nguyen dang", "da xac nhan", "dong hoc phi"]) {
    assert.deepEqual(
      filterMonthTransactions(state, "2026-11", { ...filters, query }).map(
        (e) => e.id,
      ),
      ["tuition"],
    );
  }
});
test("filters combine category, direction, bank default and inclusive transaction-date range", () => {
  const state = fixture();
  const filters = {
    ...emptyTransactionFilters(),
    direction: "expense",
    category: "Bán hàng",
    method: "bank",
    dates: ["2026-11-15", "2026-11-15"] as [string, string],
  };
  const result = filterMonthTransactions(state, "2026-11", filters);
  assert.deepEqual(
    result.map((e) => e.id),
    ["sale"],
  );
  assert.deepEqual(financialTotals(result), {
    revenue: 300000,
    cost: 100000,
    profit: 200000,
  });
  assert.equal(
    filterMonthTransactions(state, "2026-11", { ...filters, method: "cash" })
      .length,
    0,
  );
  assert.deepEqual(
    filterMonthTransactions(state, "2026-11", {
      ...emptyTransactionFilters(),
      dates: ["2026-12-05", "2026-12-05"],
    }).map((e) => e.id),
    ["tuition"],
  );
  assert.deepEqual(
    filterMonthTransactions(state, "2026-11", {
      ...emptyTransactionFilters(),
      method: "bank",
    }).map((e) => e.id),
    ["sale", "undated"],
  );
});
