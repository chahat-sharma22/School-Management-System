import { trytonApiCall } from '@/lib/utils';

export async function updateStudent(id: number, updates: Record<string, unknown>) {
  const { selected_fees, fees_detail, ...updatedReq } = updates;
  if (Array.isArray(selected_fees)) {
    updatedReq.fees_detail = [["add", selected_fees]];
  }
  if (Array.isArray(fees_detail)) {
    updatedReq.fees_detail = fees_detail;
  }
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.library.member.create',
    id: 1,
    params: [
      [
      {
        "library_card_no": updatedReq.library_card_number || "",
        "member_type": "student",
        "student": id,
      }
    ],{}
    ],
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to update student');
  return data && typeof data.result !== "undefined" ? data.result : null;
}

export async function deleteLibraryMember(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.library.member.delete",
    id: 1,
    params: [[id], {}],
  };

  const data = await trytonApiCall(body);

  if (data?.error) {
    throw new Error(data.error.message || "Failed to delete library member");
  }

  // Treat success (even if result = null) as true
  return true;
}

export async function getLibraryMamber(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.library.member.search_read',
    id: 1,
    params: [
      [["student", "=", id]],
      0,
      null,
      null,
      [
        "student"
      ],
      {}
    ],
  };
  return trytonApiCall(body);
}

export async function deleteStudent(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.student.delete',
    id: 1,
    params: [
      [id],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function listStudents({
  domain = [],
  page = 1,
  size = 10,
  fields = [
    'id',
    'admission_no',
    'first_name',
    'last_name',
    'roll_number',
    'class_',
    'section',
    'gender',
    'date_of_birth',
    'category',
    'mobile_number',
    'status',
    'email',
    'father_name',
    'has_library_card',
    'library_card_number',
    'library_member_id',
  ],
}: {
  domain?: any[];
  page?: number;
  size?: number;
  fields?: string[];   // 👈 allow fields
} = {}) {
  const offset = (page - 1) * size;
  const limit = size;

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.student.search_read',
    id: 1,
    params: [
      domain ?? [],
      offset,
      limit,
      [['write_date', 'DESC'], ['create_date', 'DESC']],
      fields,   // 👈 use fields param
      {},
    ],
  };

  const response = await trytonApiCall(body);

  const countBody = {
    jsonrpc: '2.0',
    method: 'model.school.student.search_count',
    id: 2,
    params: [domain ?? [], {}],
  };
  const countResponse = await trytonApiCall(countBody);

  return {
    result: response || [],
    count: countResponse || 0,
  };
}

export async function fetchStudentsByClassAndSection(classId: number, sectionId: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.student.search_read',
    id: 2,
    params: [
      [
        ['class_sections.class_', '=', classId],
        ['class_sections.section', '=', sectionId],
      ],
      0,
      null,
      null,
      [
        'id',
        'admission_no',
        'first_name',
        'date_of_birth',
        'roll_number',
        'father_name',
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}