import { trytonApiCall } from "@/lib/utils";

export async function searchFeesPaymentById(paymentId: string | number) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.fees.payment.read",
    id: 2,
    params: [
      [Number(paymentId)],
      [
        "id", "payment_id", "payment_date", "student", "class_", "fees_group",
        "fee_type", "mode", "paid_amount", "discount", "fine"
      ],
      {}
    ]
  });
}

export async function fetchStudentFeesPayments() {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.student.fees.payment.search_read',
    id: 2,
    params: [
      [], // domain: all
      0, // offset
      null, // limit
      null, // order
      [
        'id',
        'payment_id',
        'payment_date',
        'student.first_name',
        'class_.name',
        'fees_group.name',
        'fee_type.name',
        'mode',
        'paid_amount',
        'discount',
        'fine',
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function searchDueFees({ fees_group, classId, sectionId }: { fees_group?: number; classId?: number; sectionId?: number }) {
  const domain = [];
  if (fees_group) domain.push(["fees_groups", "in", [fees_group]]);
  if (classId) domain.push(["student.class_", "=", classId]);
  if (sectionId) domain.push(["student.section", "=", sectionId]);
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.student.fees.search_read',
    id: 105,
    params: [
      domain,
      0,
      null,
      null,
      [
        "id", "student", "student.first_name", "student.admission_no", 
      "amount", "fine", "discount", "paid", "balance", "fees_groups","student.class_","status","due_date"
      ],
      {},
    ],
  };
  return trytonApiCall(body);
} 