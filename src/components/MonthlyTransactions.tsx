"use client";
import { useState } from "react";
import type { ClubState } from "@/lib/types";
import {
  emptyTransactionFilters,
  filterMonthTransactions,
} from "@/lib/transaction-filter";
import { financialTotals } from "@/lib/finance";
import { paymentMethodLabel } from "@/lib/payment-method";
import { displayDate, money, monthLabel } from "@/lib/utils";
import SearchSelect from "./SearchSelect";
import { DateRangeInput } from "./DateInput";
import SortableTable from "./SortableTable";

export default function MonthlyTransactions({
  state,
  period,
}: {
  state: ClubState;
  period: string;
}) {
  const [filters, setFilters] = useState(emptyTransactionFilters);
  const entries = filterMonthTransactions(state, period, filters);
  const totals = financialTotals(entries);
  const categories = [
    ...new Set(
      state.entries
        .filter((entry) => !entry.voided && entry.month === period)
        .map((entry) => entry.category.trim() || "Khác"),
    ),
  ].sort((a, b) => a.localeCompare(b, "vi"));
  return (
    <section className="month-transactions" aria-label="Chi tiết giao dịch">
      <h3>Chi tiết giao dịch · {monthLabel(period)}</h3>
      <div className="month-transaction-filters">
        <label>
          Tìm kiếm
          <input
            type="search"
            placeholder="Nội dung, võ sinh, ghi chú…"
            value={filters.query}
            onChange={(event) =>
              setFilters({ ...filters, query: event.target.value })
            }
          />
        </label>
        <label>
          Thu / Chi
          <SearchSelect
            aria-label="Lọc thu chi"
            value={filters.direction}
            onChange={(event) =>
              setFilters({ ...filters, direction: event.target.value })
            }
          >
            <option value="">Tất cả thu–chi</option>
            <option value="income">Thu</option>
            <option value="expense">Chi</option>
          </SearchSelect>
        </label>
        <label>
          Loại khoản
          <SearchSelect
            aria-label="Lọc loại khoản"
            value={filters.category}
            onChange={(event) =>
              setFilters({ ...filters, category: event.target.value })
            }
          >
            <option value="">Tất cả loại khoản</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </SearchSelect>
        </label>
        <label>
          Hình thức
          <SearchSelect
            aria-label="Lọc hình thức"
            value={filters.method}
            onChange={(event) =>
              setFilters({ ...filters, method: event.target.value })
            }
          >
            <option value="">Tất cả hình thức</option>
            <option value="cash">Tiền mặt</option>
            <option value="bank">Ngân hàng</option>
          </SearchSelect>
        </label>
        <label>
          Ngày giao dịch
          <DateRangeInput
            label="Lọc khoảng ngày giao dịch"
            value={filters.dates}
            onChange={(dates) => setFilters({ ...filters, dates })}
          />
        </label>
        <button
          type="button"
          className="btn btn-light"
          onClick={() => setFilters(emptyTransactionFilters())}
        >
          Xóa bộ lọc
        </button>
      </div>
      <p className="chart-foot" aria-live="polite">
        {entries.length} giao dịch · Doanh thu: {money(totals.revenue)} · Chi
        phí: {money(totals.cost)} · Lợi nhuận: {money(totals.profit)}
      </p>
      <p className="chart-foot">
        Lọc trong tháng hạch toán đã chọn. Bộ lọc chỉ áp dụng cho bảng này.
      </p>
      {entries.length ? (
        <div className="table-wrap">
          <SortableTable>
            <thead>
              <tr>
                <th>Ngày giao dịch</th>
                <th>Nội dung</th>
                <th>Võ sinh</th>
                <th>Loại khoản</th>
                <th>Hình thức</th>
                <th>Doanh thu</th>
                <th>Chi phí</th>
                <th>Lợi nhuận</th>
                <th>Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => {
                const values = financialTotals([entry]);
                return (
                  <tr key={entry.id}>
                    <td data-sort-value={entry.date}>
                      {displayDate(entry.date)}
                    </td>
                    <td>{entry.description}</td>
                    <td>
                      {state.students.find(
                        (student) => student.id === entry.studentId,
                      )?.name || "—"}
                    </td>
                    <td>{entry.category.trim() || "Khác"}</td>
                    <td>
                      {entry.kind === "legacy_margin"
                        ? "—"
                        : paymentMethodLabel(entry.paymentMethod)}
                    </td>
                    <td data-sort-value={values.revenue}>
                      {money(values.revenue)}
                    </td>
                    <td data-sort-value={values.cost}>{money(values.cost)}</td>
                    <td data-sort-value={values.profit}>
                      {money(values.profit)}
                    </td>
                    <td>{entry.notes || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </SortableTable>
        </div>
      ) : (
        <p className="muted">Không có giao dịch phù hợp với bộ lọc.</p>
      )}
    </section>
  );
}
