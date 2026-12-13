import { trytonApiCall } from "@/lib/utils";

export async function listQuickFeeMasters(ids: number[] = []) {
  // If no ids provided, fetch all (empty array)
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.quick.fee.master.read",
    id: 1,
    params: [ids, [
      "id", "class_", "section", "student", "total_fees", "first_installment", "balance_fees", "no_of_installment", "monthly_due_day", "fine_type", "fine_type_value"
    ], {}],
  });
}

export async function createQuickFeeMaster(data: any) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.quick.fee.master.create",
    id: 2,
    params: [[data], {}],
  });
}

export async function searchQuickFeeMasterByCriteria(classId: number, sectionId: number, studentId: number) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.quick.fee.master.search_read",
    id: 3,
    params: [
      [
        ["class_", "=", classId],
        ["section", "=", sectionId],
        ["student", "=", studentId]
      ],
      0,
      null,
      null,
      [
        "id", "class_", "section", "student", "total_fees", "first_installment", "balance_fees", "no_of_installment", "monthly_due_day", "fine_type", "fine_type_value"
      ],
      {}
    ],
  });
}

export async function deleteQuickFeeMaster(ids: number[]) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.quick.fee.master.delete",
    id: 4,
    params: [ids, {}],
  });
} 