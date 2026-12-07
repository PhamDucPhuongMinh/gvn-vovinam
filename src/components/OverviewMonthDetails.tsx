"use client";
import type { ClubState } from "@/lib/types";
import { overviewMonth } from "@/lib/overview-month";
import { money, monthLabel } from "@/lib/utils";
import { outstanding } from "@/lib/finance";
import SortableTable from "./SortableTable";

function PaymentPie({
  title,
  values,
}: {
  title: string;
  values: { cash: number; bank: number };
}) {
  const total = values.cash + values.bank;
  const cashPercent = total ? (values.cash / total) * 100 : 0;
  const label = `${title}: Tiền mặt ${money(values.cash)}, Ngân hàng ${money(values.bank)}. Tổng ${money(total)}.`;
  return (
    <article className="payment-pie-card">
      <h3>{title}</h3>
      <div className="payment-pie-content">
        {total > 0 ? (
          <div
            className="payment-pie"
            role="img"
            aria-label={label}
            style={{
              background: `conic-gradient(#0063cd 0% ${cashPercent}%, #d49721 ${cashPercent}% 100%)`,
            }}
          />
        ) : (
          <div
            className="payment-pie empty"
            role="img"
            aria-label={`${title}: chưa có dữ liệu`}
          />
        )}
        <div>
          <strong>{money(total)}</strong>
          <ul className="payment-pie-legend">
            <li>
              <i className="cash" />
              Tiền mặt <b>{money(values.cash)}</b>
              <small>{total ? cashPercent.toFixed(1) : 0}%</small>
            </li>
            <li>
              <i className="bank" />
              Ngân hàng <b>{money(values.bank)}</b>
              <small>{total ? (100 - cashPercent).toFixed(1) : 0}%</small>
            </li>
          </ul>
          {!total && <p className="muted">Chưa có giao dịch trong tháng.</p>}
        </div>
      </div>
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
          <PaymentPie
            title="Tiền thu theo hình thức"
            values={detail.receipts}
          />
          <PaymentPie
            title="Tiền chi theo hình thức"
            values={detail.expenses}
          />
        </div>
        <p className="chart-foot">
          Theo tháng hạch toán, không tính giao dịch đã hủy.
          {detail.hasLegacy
            ? " Dữ liệu chỉ có lợi nhuận lịch sử không được suy thành khoản thu hoặc chi."
            : ""}
        </p>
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
