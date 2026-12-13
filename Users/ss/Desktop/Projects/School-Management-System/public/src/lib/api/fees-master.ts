import { trytonApiCall } from "@/lib/utils";

export async function listFeesMasters() {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fee.master.search_read",
    id: 1,
    params: [[],0,null,null, [
      "id", "fees_group", "fees_type.name", "due_date",
      "amount", "fine_type", "fine_percentage", "fine_fixed"
    ],{}],
  });
}

export async function createFeesMaster(data: any) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fee.master.create",
    id: 1,
    params: [[data], {}],
  });
}

export async function getFeesMasterById(id: number | string) {
  const result = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fee.master.read",
    id: 2,
    params: [[parseInt(String(id))], [
      "id", "fees_group.name", "fees_type.name", "due_date",
      "amount", "fine_type", "fine_percentage", "fine_fixed","cumulative_fines.fine_amount","cumulative_fines.total_overdue","per_day"
    ],{}],
  });
  return result ? result[0] : null;
}

export async function updateFeesMaster(id: number | string, data: any) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fee.master.write",
    id: 3,
    params: [[parseInt(String(id))], data, {}],
  });
}

export async function deleteFeesMaster(id: number | string) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fee.master.delete",
    id: 4,
    params: [[id], {}],
  });
} 

export async function searchFeesMasters(domain: any[] = []) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fee.master.search_read",
    id: 105,
    params: [
      domain,
      0,
      null,
      null,
      ["id", "fees_group", "fees_type", "due_date", "amount", "fine_type", "fine_percentage", "fine_fixed"],
      {}
    ],
  });
}

// Student Fee Master Assignment APIs
export async function createStudentFeeMasterAssignment(data: { student: number; fee_master: number }) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.fees.create",
    id: 106,
    params: [[data], {}],
  });
}

export async function deleteStudentFeeMasterAssignment(id: number) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.fees.delete",
    id: 107,
    params: [[id], {}],
  });
}

export async function getStudentFeeMasterAssignments(feeMasterId: number, domain: any[] = []) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.search_read_by_fee_masters",
    id: 108,
    params: [
      domain,
      feeMasterId,  
      [
        "id",
        "admission_no",
        "first_name",
        "last_name",
        "class_.name",
        "category.name",
        "parents.father_name",
        "gender",
        "fees_detail.fee_master"
      ], {}
    ]
  });
}

export async function checkStudentFeeMasterAssignment(studentId: number, feeMasterId: number) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.fees.search_read",
    id: 109,
    params: [
      [
        ['student', '=', studentId],
        ['fees_type', '=', feeMasterId]
      ],
      0,
      1,
      null,
      ['id'],
      {}
    ],
  });
}

// Add Batch Student Fee Master Assignment APIs
export async function batchStudentFeeMasterAssignment(data: { students: number[]; fee_master: number; operation: 'add' | 'create' }) {
  const { students, fee_master, operation } = data;
  
  // For add operation, create new association objects
  const feeMasterObjects = students.map(() => ({ fee_master: fee_master }));
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.write",
    id: 110,
    params: [students, { fees_detail: [[operation, feeMasterObjects]] },
    {}
    ]
  });
}

// Function for removing associations by association record IDs
export async function batchRemoveStudentFeeMasterAssignment(data: { studentsId: number[] | number; associationIds: number[] }) {
  const { studentsId, associationIds } = data;
  
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.write",
    id: 111,
    params: [studentsId, { fees_detail: [["delete", associationIds]] },
    {}
    ]
  });
}

// Get association record IDs for students with a specific fee master
export async function getStudentFeeMasterAssociationIds(feeMasterId: number, studentIds: number[]) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.fees.search_read",
    id: 112,
    params: [
      [
        ['student', 'in', studentIds],
        ['fees_type', '=', feeMasterId]
      ],
      0,
      null,
      null,
      ['id', 'student', 'fees_type'],
      {}
    ]
  });
} 