import { MongoClient } from "mongodb";
import { randomUUID } from "node:crypto";
if (!process.env.MONGODB_URI)
  throw new Error("Chưa cấu hình MongoDB; không thay đổi dữ liệu.");
const client = new MongoClient(process.env.MONGODB_URI, {
  serverSelectionTimeoutMS: 10000,
});
try {
  await client.connect();
  const collection = client
    .db(process.env.MONGODB_DB || "vovinam")
    .collection("club_state");
  for (let attempt = 0; attempt < 5; attempt++) {
    const state = await collection.findOne({ _id: "club" });
    if (!state)
      throw new Error("Không có dữ liệu CLB; không thay đổi database.");
    const missing = state.entries.filter(
      (entry) => !entry.paymentMethod,
    ).length;
    console.log(
      JSON.stringify({
        missingPaymentMethod: missing,
        totalEntries: state.entries.length,
        execute: process.argv.includes("--execute"),
      }),
    );
    if (!missing || !process.argv.includes("--execute")) break;
    const entries = state.entries.map((entry) =>
      entry.paymentMethod ? entry : { ...entry, paymentMethod: "bank" },
    );
    const audit = {
      id: randomUUID(),
      at: new Date().toISOString(),
      action: "Bổ sung hình thức nhận tiền",
      detail: `Đặt Ngân hàng cho ${missing} giao dịch cũ chưa có hình thức; giữ nguyên giá trị và phân bổ.`,
    };
    const result = await collection.updateOne(
      { _id: "club", revision: state.revision },
      {
        $set: { entries, audit: [audit, ...(state.audit || [])] },
        $inc: { revision: 1 },
      },
    );
    if (result.modifiedCount) {
      const after = await collection.findOne({ _id: "club" });
      if (after.entries.some((entry) => !entry.paymentMethod))
        throw new Error("Cần kiểm tra lại giao dịch chưa có hình thức.");
      const withoutMethod = (rows) =>
        JSON.stringify(rows.map(({ paymentMethod, ...entry }) => entry));
      if (
        after.revision === state.revision + 1 &&
        withoutMethod(after.entries) !== withoutMethod(state.entries)
      )
        throw new Error(
          "Nội dung giao dịch khác ngoài hình thức nhận tiền; cần kiểm tra lại.",
        );
      console.log(JSON.stringify({ updated: missing, remainingMissing: 0 }));
      break;
    }
    if (attempt === 4)
      throw new Error("Dữ liệu đang được cập nhật đồng thời; hãy chạy lại.");
  }
} catch (error) {
  console.error(
    error?.code
      ? `Database operation failed (${error.code}).`
      : /mongo|connect|URI/i.test(error.message)
        ? "Không thể kết nối MongoDB; chưa xác nhận được cập nhật."
        : error.message,
  );
  process.exitCode = 1;
} finally {
  await client.close();
}
