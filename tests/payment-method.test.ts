import test from "node:test";
import assert from "node:assert/strict";
import { createEmptyState } from "../src/lib/empty-state";
import { applyCommand } from "../src/lib/commands";
import { migrateState } from "../src/lib/migrations";
import {
  financialReport,
  monthlyCategories,
} from "../src/lib/financial-report";

test("old transactions default to bank while explicit cash remains cash", () => {
  const state = createEmptyState();
  state.entries = [
    {
      id: "old",
      kind: "income",
      category: "Tiền khác",
      description: "Synthetic old income",
      amount: 100000,
      date: "2026-12-01",
      month: "2026-12",
    },
    {
      id: "cash",
      kind: "income",
      category: "Tiền khác",
      description: "Synthetic cash income",
      amount: 50000,
      date: "2026-12-01",
      month: "2026-12",
      paymentMethod: "cash",
    },
  ];
  const before = state.entries.map(({ paymentMethod, ...entry }) => entry);
  migrateState(state);
  assert.equal(state.entries[0].paymentMethod, "bank");
  assert.equal(state.entries[1].paymentMethod, "cash");
  assert.deepEqual(
    state.entries.map(({ paymentMethod, ...entry }) => entry),
    before,
  );
  const first = JSON.stringify(state);
  migrateState(state);
  assert.equal(JSON.stringify(state), first);
});
test("cash tuition and bank sales reconcile at total, month and category levels; voids and costs do not inflate receipts", () => {
  const state = createEmptyState();
  state.students = [
    {
      id: "test",
      name: "Synthetic learner",
      joined: "2026-12",
      status: "active",
    },
  ];
  applyCommand(state, {
    action: "pay",
    data: {
      studentId: "test",
      period: "2026-12",
      months: 2,
      totalAmount: 800000,
      date: "2026-12-01",
      paymentMethod: "cash",
    },
  });
  assert.equal(state.entries[0].paymentMethod, "cash");
  for (const [kind, amount] of [
    ["sale", 200000],
    ["expense", 50000],
  ] as const)
    applyCommand(state, {
      action: "entry",
      data: {
        kind,
        amount,
        category: "Synthetic category",
        description: "Synthetic transaction",
        date: "2026-12-01",
        month: "2026-12",
      },
    });
  assert.equal(state.entries[0].paymentMethod, "bank");
  const report = financialReport(state.entries, "2026-12");
  assert.deepEqual(report.paymentMethods, { cash: 800000, bank: 200000 });
  assert.equal(
    report.revenue,
    report.paymentMethods.cash + report.paymentMethods.bank,
  );
  assert.deepEqual(report.rows[0].paymentMethods, report.paymentMethods);
  const categories = monthlyCategories(state.entries, "2026-12");
  assert.equal(
    categories.reduce(
      (sum, group) =>
        sum + group.paymentMethods.cash + group.paymentMethods.bank,
      0,
    ),
    report.revenue,
  );
  const payment = state.entries.find((entry) => entry.kind === "tuition")!;
  applyCommand(state, {
    action: "edit_entry",
    data: {
      ...payment,
      entryId: payment.id,
      reason: "Synthetic correction",
      paymentMethod: "bank",
      periods: [
        { month: "2026-12", amount: 400000 },
        { month: "2027-01", amount: 400000 },
      ],
    },
  });
  assert.equal(state.audit[0].before?.paymentMethod, "cash");
  assert.equal(state.audit[0].after?.paymentMethod, "bank");
  assert.deepEqual(financialReport(state.entries).paymentMethods, {
    cash: 0,
    bank: 1000000,
  });
  applyCommand(state, {
    action: "void_entry",
    data: { entryId: payment.id, reason: "Synthetic void" },
  });
  assert.deepEqual(financialReport(state.entries).paymentMethods, {
    cash: 0,
    bank: 200000,
  });
});
test("unknown payment methods are rejected before creating a transaction", () => {
  const state = createEmptyState();
  assert.throws(() =>
    applyCommand(state, {
      action: "entry",
      data: {
        kind: "income",
        amount: 100000,
        category: "Tiền khác",
        description: "Synthetic invalid",
        date: "2026-12-01",
        month: "2026-12",
        paymentMethod: "card",
      },
    }),
  );
  assert.deepEqual(state.entries, []);
});
