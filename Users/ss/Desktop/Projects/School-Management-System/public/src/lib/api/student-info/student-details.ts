import { trytonApiCall } from "@/lib/utils";

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Object.prototype.toString.call(value) === "[object Object]";

const sanitizeEmptyStrings = (value: unknown): unknown => {
  if (typeof value === "string") {
    return value.trim() === "" ? null : value;
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeEmptyStrings);
  }
  if (value && isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, val]) => [key, sanitizeEmptyStrings(val)])
    );
  }
  return value;
};

export async function createStudent(data: Record<string, unknown>) {
  // Ensure siblings is always in the [['add', [id1, id2, ...]]] format
  const payload = sanitizeEmptyStrings({ ...data }) as Record<string, unknown>;
  if (payload.siblings) {
    let siblingIds = payload.siblings;
    // If siblings is a single number, wrap it in an array
    if (typeof siblingIds === "number") {
      siblingIds = [siblingIds];
    }
    // If siblings is an array of numbers, wrap as needed
    if (Array.isArray(siblingIds)) {
      // If already in [['add', [...]]] format, do nothing
      if (siblingIds.length === 1 && Array.isArray(siblingIds[0]) && siblingIds[0][0] === "add") {
        // do nothing
      } else {
        // wrap in [['add', [ids...]]]
        payload.siblings = [["add", siblingIds]];
      }
    }
  }
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.create",
    id: 1,
    params: [[{ ...payload }], {}]
  };
  return await trytonApiCall(body); // returns { result: student_id } or { error: ... }
}

export async function readStudent(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.read",
    id: 1,
    params: [
      [id],
      [
        "first_name",
        "last_name",
        "email",
        "class_",
        "section",
        "status",
        "parents.father_name",
        "parents.mother_name",
        "parents.father_phone",
        "parents.mother_phone",
        "parents.father_occupation",
        "parents.mother_occupation",
        "parents.father_photo_filename",
        "parents.father_photo_url",
        "parents.mother_photo_filename",
        "parents.mother_photo_url",
        "parents.guardian_is",
        "parents.guardian_name",
        "parents.guardian_relation",
        "parents.guardian_email",
        "parents.guardian_phone",
        "parents.guardian_occupation",
        "parents.guardian_address",
        "parents.guardian_photo_filename",
        "parents.guardian_photo_url",
        "admission_no",
        "roll_number",
        "category.name",
        "rte",
        "gender",
        "date_of_birth",
        "religion",
        "caste",
        "mobile_number",
        "admission_date",
        "student_photo_filename",
        "student_photo_url",
        "blood_group",
        "house",
        "height",
        "weight",
        "measurement_date",
        "route",
        "pickup_point",
        "fees_month",
        "hostel",
        "room",
        "current_address",
        "permanent_address",
        "guardian_address_is_current",
        "permanent_address_is_current",
        "bank_account_number",
        "bank_name",
        "ifsc_code",
        "national_id_number",
        "local_id_number",
        "previous_school_details",
        "note",
        "medical_history",
        "fees_detail.fee_master",
        "fees_discount_detail.fees_discount",
        // Nested siblings fields
        // 'siblings.sibling_name',
        "siblings.class_",
        "siblings.section",
        // 'siblings.sibling_relation',
        // Nested documents fields
        "siblings.first_name",
        "documents.title",
        "documents.document_url",
        "documents.document_filename",
        "qr_code_url",
        "tenant",
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function updateStudent(id: number, updates: Record<string, unknown>) {
  const { selected_fees, fees_detail, ...updatedReq } = updates;
  if (Array.isArray(selected_fees)) {
    updatedReq.fees_detail = [["create", selected_fees.map(id => ({ fee_master: id }))]];
  }
  if (Array.isArray(fees_detail)) {
    updatedReq.fees_detail = fees_detail;
  }
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.write",
    id: 1,
    params: [[id], { ...updates }, {}]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to update student");
  return data && typeof data.result !== "undefined" ? data.result : null;
}

export async function deleteStudent(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.delete",
    id: 1,
    params: [[id], {}]
  };
  return trytonApiCall(body);
}

export async function listStudents({
  domain = [],
  page = 1,
  size = 10
}: {
  domain?: any[];
  page?: number;
  size?: number;
} = {}) {
  const offset = (page - 1) * size;
  const limit = size;

  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.search_read",
    id: 1,
    params: [
      domain ?? [],
      offset, // offset for pagination
      limit, // limit for pagination
      null, // order
      [
        "id",
        "admission_no",
        "first_name",
        "last_name",
        "roll_number",
        "class_",
        "section",
        "gender",
        "date_of_birth",
        "category",
        "mobile_number",
        "status",
        "email",
        "parents.father_name"
      ],
      {}
    ]
  };
  const response = await trytonApiCall(body);

  // Fetch total count for pagination
  const countBody = {
    jsonrpc: "2.0",
    method: "model.school.student.search_count",
    id: 2,
    params: [domain ?? [], {}]
  };
  const countResponse = await trytonApiCall(countBody);

  return {
    result: response || [],
    count: countResponse || 0
  };
}

export async function fetchStudentsByClassAndSection(classId: number, sectionId: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.search_read",
    id: 2,
    params: [
      [
        ["class_sections.class_", "=", classId],
        ["class_sections.section", "=", sectionId]
      ],
      0,
      null,
      null,
      ["id", "admission_no", "first_name", "date_of_birth", "roll_number", "parents.father_name"],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function fetchStudentsForCollectFees(domain: any[]) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.search_read",
    id: 2,
    params: [
      domain,
      0,
      null,
      null,
      ["class_", "section", "admission_no", "first_name", "parents.father_name", "date_of_birth", "mobile_number"],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function fetchStudentFees(studentId: number, filterType: "eq" | "like" = "eq") {
  const domain = filterType === "like" ? [["id", "like", studentId]] : [["student", "=", studentId]];
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.fees.search_read",
    id: 2,
    params: [
      domain,
      // [],
      0,
      null,
      null,
      [
        "id",
        "student",
        "fees_type",
        "fees_type.name",
        "due_date",
        "status",
        "amount",
        "fine",
        "discount",
        "paid",
        "balance",
        "payment",
        "payment_mode",
        "payment_date"
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function saveCarryForwardBalances(balances: Array<{ student: number; balance: number }>) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.fees.create",
    id: 1,
    params: [balances, {}]
  };
  return trytonApiCall(body);
}

export async function updateStudentFees(feeId: number, updates: { balance: number }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.fees.payment.update",
    id: 1,
    params: [[feeId], { balance: updates.balance }, {}]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to update student fees");
  return data && typeof data.result !== "undefined" ? data.result : null;
}

export async function readStudentFees(ids: number[], filters?: { class_?: number; section?: number }) {
  const domain: any[] = ids.length > 0 ? ids.map((id) => ["id", "=", id]) : [];
  if (filters) {
    if (filters.class_) domain.push(["class_", "=", filters.class_]);
    if (filters.section) domain.push(["section", "=", filters.section]);
  }
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.fees.search_read",
    id: 2,
    params: [
      domain,
      ,
      0,
      null,
      null,
      [
        "id",
        "student",
        "student.first_name",
        "student.admission_no",
        "fees_type",
        "due_date",
        "status",
        "amount",
        "fine",
        "discount",
        "paid",
        "balance",
        "payment",
        "payment_mode",
        "payment_date",
        "student.roll_number",
        "student.admission_date",
        "student.father_name"
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function searchStudentFees(filters: { class_?: number; section?: number }) {
  const domain = [];
  if (filters.class_) domain.push(["student.class_", "=", filters.class_]);
  if (filters.section) domain.push(["student.section", "=", filters.section]);
  // if (filters.class_) domain.push(["student.class_", "=", 1]);
  // if (filters.section) domain.push(["student.section", "=", 1]);
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.fees.search_read",
    id: 1,
    params: [
      domain,
      0,
      null,
      null,
      [
        "student.first_name",
        "student.admission_no",
        "student.admission_date",
        "student.roll_number",
        "student.parents.father_name",
        "balance"
        // "klk"
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function fetchInactiveStudents({
  classId,
  sectionId,
  keyword,
  page = 1,
  size = 10
}: {
  classId?: number;
  sectionId?: number;
  keyword?: string;
  page?: number;
  size?: number;
}) {
  const domain: any[] = [["status", "=", "inactive"]];
  if (classId) domain.push(["class_sections.class_", "=", classId]);
  if (sectionId) domain.push(["class_sections.section", "=", sectionId]);
  if (keyword) {
    domain.push([
      "OR",
      ["first_name", "ilike", keyword],
      ["last_name", "ilike", keyword],
      ["admission_no", "ilike", keyword],
      ["roll_number", "ilike", keyword],
      ["national_id_number", "ilike", keyword],
      ["local_id_number", "ilike", keyword]
    ]);
  }
  const offset = (page - 1) * size;
  const limit = size;
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.search_read",
    id: 1,
    params: [
      domain,
      offset,
      limit,
      null,
      [
        "id",
        "admission_no",
        "first_name",
        "last_name",
        "roll_number",
        "class_",
        "section",
        "gender",
        "date_of_birth",
        "category",
        "mobile_number",
        "parents.father_name",
        "parents.mother_name",
        "status",
        "email"
      ],
      {}
    ]
  };
  const response = await trytonApiCall(body);

  // Fetch total count using correct model
  const countBody = {
    jsonrpc: "2.0",
    method: "model.school.student.search_count",
    id: 2,
    params: [domain, {}]
  };
  const countResponse = await trytonApiCall(countBody);

  return {
    result: response || [],
    count: countResponse || 0
  };
}
