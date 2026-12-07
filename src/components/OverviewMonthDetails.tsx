"use client";
import type { ClubState } from "@/lib/types";
import { overviewMonth } from "@/lib/overview-month";
import { money, monthLabel } from "@/lib/utils";
import { outstanding } from "@/lib/finance";
import SortableTable from "./SortableTable";
import MonthlyTransactions from "./MonthlyTransactions";

type Slice = { key: string; label: string; amount: number; color: string };
function BreakdownPie({
  title,
  totalLabel,
  slices,
  description,
}: {
  title: string;
  totalLabel: string;
  slices: Slice[];
  description?: string;
}) {
  const total = slices.reduce((sum, slice) => sum + slice.amount, 0);
  let position = 0;
  const stops = slices.map((slice) => {
    const start = position;
    position += total ? (slice.amount / total) * 100 : 0;
    return `${slice.color} ${start}% ${position}%`;
  });
  const label = `${title}: ${slices.map((slice) => `${slice.label} ${money(slice.amount)}`).join(", ")}. ${totalLabel} ${money(total)}.`;
  return (
    <article className="payment-pie-card">
      <h3>{title}</h3>
      <div className="payment-pie-content">
        {total > 0 ? (
          <div
            className="payment-pie"
            role="img"
            aria-label={label}
            style={{ background: `conic-gradient(${stops.join(", ")})` }}
          />
        ) : (
          <div
            className="payment-pie empty"
            role="img"
            aria-label={`${title}: chưa có dữ liệu`}
          />
        )}
        <div>
          <small className="muted">{totalLabel}</small>
          <br />
          <strong>{money(total)}</strong>
          <ul className="payment-pie-legend">
            {slices.map((slice) => (
              <li key={slice.key}>
                <i style={{ background: slice.color }} />
                {slice.label}
                <b>{money(slice.amount)}</b>
                <small>
                  {total ? ((slice.amount / total) * 100).toFixed(1) : 0}%
                </small>
              </li>
            ))}
          </ul>
          {!total && <p className="muted">Chưa có giao dịch trong tháng.</p>}
        </div>
      </div>
      {description && <p className="chart-foot">{description}</p>}
    </article>
  );
}
export default function OverviewMonthDetails({
  state,
  period,
}: {
  state: ClubState;
  period: string;
}) {
  const detail = overviewMonth(state, period);
  return (
    <section
      id="overview-month-detail"
      className="panel overview-month-detail"
      aria-label={`Báo cáo chi tiết tháng ${monthLabel(period)}`}
    >
      <div className="panel-head">
        <div>
          <h2>Báo cáo chi tiết tháng {monthLabel(period)}</h2>
          <p>Cập nhật theo tháng đã chọn trên biểu đồ hoặc đầu trang.</p>
        </div>
      </div>
      <div className="panel-body">
        <div className="payment-pie-grid">
          {[
            {
              title: "Thu theo loại khoản",
              totalLabel: "Tổng tiền thu",
              slices: detail.incomeCategories,
            },
            {
              title: "Chi theo loại khoản",
              totalLabel: "Tổng tiền chi",
              slices: detail.expenseCategories,
            },
          ].map((chart) => (
            <BreakdownPie
              key={chart.title}
              title={chart.title}
              totalLabel={chart.totalLabel}
              slices={chart.slices.map((slice, index) => ({
                ...slice,
                color: [
                  "#0063cd",
                  "#d49721",
                  "#17815d",
                  "#bd4056",
                  "#7756b3",
                  "#148b9b",
                  "#b86b39",
                  "#6a7b2b",
                ][index % 8],
              }))}
            />
          ))}
          <BreakdownPie
            title="Tiền thu theo hình thức"
            totalLabel="Tổng tiền thu"
            slices={[
              {
                key: "cash",
                label: "Tiền mặt",
                amount: detail.receipts.cash,
                color: "#0063cd",
              },
              {
                key: "bank",
                label: "Ngân hàng",
                amount: detail.receipts.bank,
                color: "#d49721",
              },
            ]}
          />
        </div>
        <p className="chart-foot">
          Theo tháng hạch toán, không tính giao dịch đã hủy.
          {detail.hasLegacy
            ? " Dữ liệu chỉ có lợi nhuận lịch sử không được suy thành khoản thu hoặc chi."
            : ""}
        </p>
        <MonthlyTransactions key={period} state={state} period={period} />
        <div className="month-roster-heading">
          <h3>Danh sách học viên theo lớp</h3>
          <p>
            {detail.studentCount} học viên · Theo mốc tham gia/nghỉ đã lưu; lớp
            lấy từ hồ sơ hiện tại.
          </p>
        </div>
        {detail.groups.length ? (
          detail.groups.map((group) => (
            <div className="month-class-roster" key={group.id}>
              <h4>
                {group.name} · {group.students.length} học viên
              </h4>
              <div className="table-wrap">
                <SortableTable>
                  <thead>
                    <tr>
                      <th>Học viên</th>
                      <th>Tham gia</th>
                      <th>Cấp đai</th>
                      <th>Học phí tháng {monthLabel(period)}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.students.map((student) => {
                      const bill = state.bills.find(
                        (bill) =>
                          bill.studentId === student.id &&
                          bill.month === period,
                      );
                      return (
                        <tr key={student.id}>
                          <td>{student.name}</td>
                          <td data-sort-value={student.joined}>
                            {monthLabel(student.joined)}
                          </td>
                          <td>{student.belt || "Nhập môn"}</td>
                          <td>
                            {!bill
                              ? "Chưa lập khoản phải thu"
                              : outstanding(state, bill) > 0
                                ? `Còn thiếu ${money(outstanding(state, bill))}`
                                : "Đã hoàn tất"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </SortableTable>
              </div>
            </div>
          ))
        ) : (
          <p className="muted">Không có học viên phù hợp với tháng đã chọn.</p>
        )}
      </div>
    </section>
  );
}
