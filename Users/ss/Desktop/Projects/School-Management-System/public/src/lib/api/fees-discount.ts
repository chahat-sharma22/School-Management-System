import { trytonApiCall } from "@/lib/utils";

export async function listFeesDiscounts(
  fields?: string[],
  offset: number = 0,
  limit: number = 10,
  domain: any[] = []
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.fees.discount.search_read",
    id: 1,
    params: [
      domain,
      offset,
      limit,
      [["name", "ASC"]],
      fields || [
        "id", "name", "discount_code", "discount_type", "percentage",
        "amount", "use_count", "expiry_date", "description"
      ],
      {}
    ],
  };
  const response = await trytonApiCall(body);

  const countBody = {
    jsonrpc: "2.0",
    method: "model.school.fees.discount.search_count",
    id: 2,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  if (response?.error) throw new Error(response.error.message || "Failed to fetch fees discounts");

  let result = [];
  if (Array.isArray(response)) {
    result = response;
  } else if (response?.result) {
    result = Array.isArray(response.result) ? response.result : [response.result];
  }

  return {
    result,
    count: countResponse?.result || countResponse || 0,
  };
}

export async function createFeesDiscount(data: any) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fees.discount.create",
    id: 1,
    params: [[data], {}],
  });
}

export async function getFeesDiscountById(id: number | string) {
  const result = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fees.discount.read",
    id: 2,
    params: [[parseInt(String(id))], [
      "id", "name", "discount_code", "discount_type", "percentage", "amount", "use_count", "expiry_date", "description"
    ], {}],
  });
  return result ? result[0] : null;
}

export async function updateFeesDiscount(id: number | string, data: any) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fees.discount.write",
    id: 3,
    params: [[parseInt(String(id))], data, {}],
  });
}

export async function deleteFeesDiscount(id: number | string) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fees.discount.delete",
    id: 4,
    params: [[id], {}],
  });
}

export async function searchFeesDiscounts(domain: any[] = []) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fees.discount.search_read",
    id: 105,
    params: [
      domain,
      0,
      null,
      null,
      ["id", "name", "discount_code", "discount_type", "percentage", "amount", "use_count", "expiry_date", "description"],
      {}
    ],
  });
}

// Student Discount Assignment APIs
export async function createStudentDiscountAssignment(data: { student: number; discount: number; operation?: 'add' | 'remove' }) {
  const operation = data.operation || 'add';
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.write",
    id: 106,
    params: [[data.student], { fees_discount_detail: [[operation, [{ fees_discount: data.discount }]]] },
    {}
    ]
  });
}

// Add Batch Student Discount Assignment APIs
export async function batchStudentDiscountAssignment(data: { students: number[]; discount: number; operation: 'add' | 'create' }) {
  const { students, discount, operation } = data;
  
  // For add operation, create new association objects
  const discountObjects = students.map(() => ({ fees_discount: discount }));
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.write",
    id: 107,
    params: [students, { fees_discount_detail: [[operation, discountObjects]] },
    {}
    ]
  });
}

// Function for removing associations by association record IDs
export async function batchRemoveStudentDiscountAssignment(data: { studentsId: number[] | number; associationIds: number[] }) {
  const { studentsId, associationIds } = data;
  
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.write",
    id: 108,
    params: [studentsId, { fees_discount_detail: [["delete", associationIds]] },
    {}
    ]
  });
}

export async function deleteStudentDiscountAssignment(id: number) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.fees.discount.delete",
    id: 107,
    params: [[id], {}],
  });
}

// export async function getStudentDiscountAssignments(discountId: number) {
//   return await trytonApiCall({
//     jsonrpc: "2.0",
//     method: "model.school.student.fees.discount.search_read",
//     id: 108,
//     params: [
//       [['discount', '=', discountId]],
//       0,
//       null,
//       null,
//       ['id', 'student', 'discount'],
//       {}
//     ],
//   });
// }

export async function getStudentDiscountAssignments(discountId: number, domain: any[] = []) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.search_read_by_discount",
    id: 108,
    params: [
      domain,
      discountId,
      [
        "id",
        "admission_no",
        "first_name",
        "last_name",
        "class_.name",
        "category.name",
        "parents.father_name",
        "gender",
        "fees_discount_detail.fees_discount.discount_code",
        "fees_discount_detail.fees_discount.name", 
        "parents.guardian_name",
        "fees_discount_detail.id"  // Add association record ID
      ], {}
    ]
  });
}

// Get association record IDs for students with a specific discount
export async function getStudentDiscountAssociationIds(discountId: number, studentIds: number[]) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.fees.discount.search_read",
    id: 109,
    params: [
      [
        ['student', 'in', studentIds],
        ['fees_discount', '=', discountId]
      ],
      0,
      null,
      null,
      ['id', 'student', 'fees_discount'],
      {}
    ]
  });
}

export async function checkStudentDiscountAssignment(studentId: number, discountId: number) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.fees.discount.search_read",
    id: 109,
    params: [
      [
        ['student', '=', studentId],
        ['discount', '=', discountId]
      ],
      0,
      1,
      null,
      ['id'],
      {}
    ],
  });
}