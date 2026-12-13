import { trytonApiCall } from "@/lib/utils";

export const fetchFeeTypes = async () => {
  return { 33: "Tuition Fee" }; 
};

export const submitOfflinePayment = async (paymentData: any) => {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.student.fees.payment.create",
    id: 1,
    params: [
      [paymentData],
      {}
    ]
  };

  return await trytonApiCall(payload);
};

export const submitBulkPayments = async (paymentRecords: any[]) => {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.student.fees.payment.create",
    id: 1,
    params: [
      paymentRecords,
      {}
    ]
  };

  return await trytonApiCall(payload);
};

export const fetchProcessingFees = async (studentId: number) => {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.student.fees.search_read",
    id: 2,
    params: [
      [["student", "=", studentId], ["status", "=", "processing"]],
      0,
      null,
      null,
      ["id", "student", "fees_type", "due_date", "status", "amount", "fine", "discount", "paid", "balance", "payment", "payment_mode", "payment_date"],
      {}
    ]
  };

  return await trytonApiCall(payload);
};
