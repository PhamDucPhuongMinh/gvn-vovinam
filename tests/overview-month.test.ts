import test from "node:test";
import assert from "node:assert/strict";
import { createEmptyState } from "../src/lib/empty-state";
import { overviewMonth } from "../src/lib/overview-month";
import { financialTotals } from "../src/lib/finance";
test("monthly pie totals match income and costs, including purchases, combined sale costs and legacy bank defaults", () => {
  const state = createEmptyState();
  state.entries = [
    {
      id: "income",
      kind: "income",
      category: "Tiền khác",
      description: "Synthetic cash",
      amount: 500000,
      date: "2026-11-01",
      month: "2026-11",
      paymentMethod: "cash",
    },
    {
      id: "sale",
      kind: "sale",
      category: "Bán hàng",
      description: "Synthetic sale",
      amount: 200000,
      cost: 50000,
      date: "2026-11-01",
      month: "2026-11",
    },
    {
      id: "purchase",
      kind: "purchase",
      category: "Nhập hàng",
      description: "Synthetic cash purchase",
      amount: 100000,
      date: "2026-11-01",
      month: "2026-11",
      paymentMethod: "cash",
    },
    {
      id: "expense",
      kind: "expense",
      category: "Sân bãi",
      description: "Synthetic bank expense",
      amount: 300000,
      date: "2026-12-01",
      month: "2026-11",
    },
    {
      id: "other",
      kind: "income",
      category: "Tiền khác",
      description: "Other month",
      amount: 900000,
      date: "2026-12-01",
      month: "2026-12",
    },
    {
      id: "void",
      kind: "expense",
      category: "Chi phí",
      description: "Voided",
      amount: 900000,
      date: "2026-11-01",
      month: "2026-11",
      voided: true,
    },
  ];
  const detail = overviewMonth(state, "2026-11");
  assert.deepEqual(detail.receipts, { cash: 500000, bank: 200000 });
  assert.deepEqual(detail.expenses, { cash: 100000, bank: 350000 });
  const totals = financialTotals(
    state.entries.filter((entry) => entry.month === "2026-11"),
  );
  assert.equal(detail.receipts.cash + detail.receipts.bank, totals.revenue);
  assert.equal(detail.expenses.cash + detail.expenses.bank, totals.cost);
  assert.equal(
    detail.expenseCategories.reduce((sum, slice) => sum + slice.amount, 0),
    totals.cost,
  );
  assert.equal(
    detail.incomeCategories.reduce((sum, slice) => sum + slice.amount, 0),
    totals.revenue,
  );
  assert.equal(
    detail.incomeCategories.find((slice) => slice.key === "Tiền khác")?.amount,
    500000,
  );
  assert.equal(
    detail.expenseCategories.find((slice) => slice.key === "Sân bãi")?.amount,
    300000,
  );
  assert.deepEqual(overviewMonth(state, "2027-01").expenses, {
    cash: 0,
    bank: 0,
  });
});
test("income category pie groups cash and bank under the same category and excludes unknown legacy gross amounts", () => {
  const state = createEmptyState();
  state.entries = [
    {
      id: "cash",
      kind: "income",
      category: "Tiền khác",
      description: "Cash",
      amount: 300000,
      date: "2026-12-01",
      month: "2026-12",
      paymentMethod: "cash",
    },
    {
      id: "bank",
      kind: "income",
      category: "Tiền khác",
      description: "Bank",
      amount: 100000,
      date: "2026-12-01",
      month: "2026-12",
      paymentMethod: "bank",
    },
    {
      id: "legacy",
      kind: "legacy_margin",
      category: "Bán hàng",
      description: "Unknown gross",
      amount: 90000,
      date: "",
      month: "2026-12",
    },
  ];
  const detail = overviewMonth(state, "2026-12");
  assert.deepEqual(detail.incomeCategories, [
    { key: "Tiền khác", label: "Tiền khác", amount: 400000 },
  ]);
  assert.deepEqual(detail.expenseCategories, []);
  assert.deepEqual(detail.receipts, { cash: 300000, bank: 100000 });
  assert.deepEqual(overviewMonth(state, "2027-01").incomeCategories, []);
});
test("monthly class roster respects join/leave months, retains unassigned learners and uses current class records", () => {
  const state = createEmptyState();
  state.classes = [
    {
      id: "class",
      name: "Synthetic class",
      coach: "",
      location: "Test",
      schedule: "Test",
    },
  ];
  state.students = [
    {
      id: "active",
      name: "Active",
      joined: "2026-10",
      status: "active",
      classId: "class",
    },
    {
      id: "future",
      name: "Future",
      joined: "2026-12",
      status: "active",
      classId: "class",
    },
    {
      id: "departed",
      name: "Departed",
      joined: "2026-10",
      left: "2026-11",
      status: "inactive",
      classId: "class",
    },
    {
      id: "unassigned",
      name: "Unassigned",
      joined: "2026-10",
      status: "active",
    },
  ];
  assert.equal(overviewMonth(state, "2026-10").studentCount, 3);
  const november = overviewMonth(state, "2026-11");
  assert.equal(november.studentCount, 2);
  assert.deepEqual(
    november.groups
      .find((group) => group.id === "class")!
      .students.map((student) => student.id),
    ["active"],
  );
  assert.equal(
    november.groups.find((group) => group.id === "unassigned")!.students.length,
    1,
  );
  assert.equal(overviewMonth(state, "2026-12").studentCount, 3);
});
