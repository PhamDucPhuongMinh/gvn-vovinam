"use client";
import { useEffect, useRef, useState } from "react";
import type { Entry } from "@/lib/types";
import { monthlyCategories } from "@/lib/financial-report";
import { financialTotals } from "@/lib/finance";
import { isRevenueEntry, paymentMethodLabel } from "@/lib/payment-method";
import { money, monthLabel, displayDate } from "@/lib/utils";
import SortableTable from "./SortableTable";

export default function MonthlyCategoryDetails({
  entries,
  month,
  close,
}: {
  entries: Entry[];
  month: string;
  close: () => void;
}) {
  const [category, setCategory] = useState<string | null>(null);
  const panel = useRef<HTMLElement>(null);
  const groups = monthlyCategories(entries, month);
  const selected = groups.find((group) => group.category === category);
  useEffect(() => {
    panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [month]);
  return (
    <section
      id="monthly-category-details"
      ref={panel}
      className="panel monthly-category-details"
    >
      <div className="panel-head">
        <div>
          <h2>Thu–chi theo danh mục · {monthLabel(month)}</h2>
          <p>Theo tháng hạch toán, không tính giao dịch đã hủy.</p>
        </div>
        <button type="button" className="btn outline" onClick={close}>
          Đóng chi tiết
        </button>
      </div>
      {groups.length ? (
        <div className="table-wrap">
          <SortableTable>
            <thead>
              <tr>
                <th>Danh mục</th>
                <th>Số giao dịch</th>
                <th>Doanh thu</th>
                <th>Chi phí</th>
                <th>Lợi nhuận</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <tr key={group.category}>
                  <td>{group.category}</td>
                  <td data-sort-value={group.count}>{group.count}</td>
                  <td data-sort-value={group.revenue}>
                    {money(group.revenue)}
                    <small className="transaction-notes">
                      Tiền mặt: {money(group.paymentMethods.cash)}
                    </small>
                    <small className="transaction-notes">
                      Ngân hàng: {money(group.paymentMethods.bank)}
                    </small>
                  </td>
                  <td data-sort-value={group.cost}>{money(group.cost)}</td>
                  <td
                    data-sort-value={group.profit}
                    className={group.profit < 0 ? "negative" : "positive"}
                  >
                    {money(group.profit)}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="table-action"
                      aria-expanded={category === group.category}
                      aria-controls="category-transactions"
                      onClick={() =>
                        setCategory(
                          category === group.category ? null : group.category,
                        )
                      }
                    >
                      {category === group.category
                        ? "Ẩn giao dịch"
                        : "Xem giao dịch"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </SortableTable>
        </div>
      ) : (
        <p className="panel-body">Tháng này chưa có giao dịch.</p>
      )}
      {selected && (
        <div id="category-transactions" className="category-transactions">
          <div className="panel-head">
            <h3>Giao dịch · {selected.category}</h3>
          </div>
          <div className="table-wrap">
            <SortableTable>
              <thead>
                <tr>
                  <th>Ngày giao dịch</th>
                  <th>Nội dung</th>
                  <th>Hình thức nhận tiền</th>
                  <th>Doanh thu</th>
                  <th>Chi phí</th>
                  <th>Lợi nhuận</th>
                </tr>
              </thead>
              <tbody>
                {selected.transactions.map((entry) => {
                  const totals = financialTotals([entry]);
                  return (
                    <tr key={entry.id}>
                      <td data-sort-value={entry.date}>
                        {displayDate(entry.date)}
                      </td>
                      <td>
                        {entry.description}
                        {entry.notes && (
                          <small className="transaction-notes">
                            {entry.notes}
                          </small>
                        )}
                        {entry.kind === "legacy_margin" && (
                          <small className="transaction-notes">
                            Chỉ có lợi nhuận lịch sử, chưa có doanh thu và chi
                            phí gốc.
                          </small>
                        )}
                      </td>
                      <td>
                        {isRevenueEntry(entry)
                          ? paymentMethodLabel(entry.paymentMethod)
                          : "—"}
                      </td>
                      <td data-sort-value={totals.revenue}>
                        {money(totals.revenue)}
                      </td>
                      <td data-sort-value={totals.cost}>
                        {money(totals.cost)}
                      </td>
                      <td
                        data-sort-value={totals.profit}
                        className={totals.profit < 0 ? "negative" : "positive"}
                      >
                        {money(totals.profit)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </SortableTable>
          </div>
        </div>
      )}
    </section>
  );
}
