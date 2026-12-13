import { trytonApiCall } from "@/lib/utils";

export async function fetchStudents(
  offset = 0,
  limit = 20,
  filters: any[] = []
) {
  const body = {
    jsonrpc: "2.0",
    id: 501,
    method: "model.school.student.search_read",
    params: [
      filters,
      offset,
      limit,
      [["id", "desc"]],
      [
        "id",
        "class_.name",
        "section.name",
        "first_name",
        "admission_no",
        "parents.father_name",
        "mobile_number",
        "is_active",
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function fetchStudentsCount(filters: any[] = []) {
  const body = {
    jsonrpc: "2.0",
    id: 502,
    method: "model.school.student.search_count",
    params: [filters, {}],
  };
  return trytonApiCall(body);
}

export async function fetchStaffs(offset = 0, limit = 20, filters: any[] = []) {
  const body = {
    jsonrpc: "2.0",
    id: 503,
    method: "model.school.staff.search_read",
    params: [
      filters,
      offset,
      limit,
      [["id", "desc"]],
      [
        "id",
        "first_name",
        "staff_id",
        "designation.name",
        "department.name",
        "role.name",
        "email",
        "phone",
        "is_active",
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function fetchStaffsCount(filters: any[] = []) {
  const body = {
    jsonrpc: "2.0",
    id: 504,
    method: "model.school.staff.search_count",
    params: [filters, {}],
  };
  return trytonApiCall(body);
}

export async function fetchParents(offset = 0, limit = 20, filters: any[] = []) {
  const body = {
    jsonrpc: "2.0",
    id: 505,
    method: "model.school.parent.search_read",
    params: [
      filters,
      offset,
      limit,
      [["id", "desc"]],
      ["id", "guardian_name", "guardian_phone", "is_active"],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function fetchParentsCount(filters: any[] = []) {
  const body = {
    jsonrpc: "2.0",
    id: 506,
    method: "model.school.parent.search_count",
    params: [filters, {}],
  };
  return trytonApiCall(body);
}

export async function updateActiveStatus(
    modelType: "student" | "staff" | "parent",
    id: number,
    isActive: boolean
  ) {
    const body = {
      jsonrpc: "2.0",
      id: 600,
      method: `model.school.${modelType}.write`,
      params: [[id], { is_active: isActive }, {}],
    };
  
    return trytonApiCall(body);
  }