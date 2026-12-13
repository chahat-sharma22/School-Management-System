import { trytonApiCall } from '@/lib/utils';

const API_URL =
  process.env.NEXT_PUBLIC_TRYTON_API_URL || "http://192.168.1.24:8000/jsonrpc";


// Create Subject API
export async function createSubject({
  name,
  type,
  code,
}: {
  name: string;
  type: string;
  code: string;
}) {
  const body = {
    jsonrpc: "2.0",
    id: 301,
    method: "model.school.subject.create",
    params: [[{ name, type, code }], {}],
  };

  console.log("[createSubject] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[createSubject] Response:", data);

  if (data.error)
    throw new Error(data.error.message || "Failed to create subject");
  return data.result;
}

// Fetch Subject IDs API
export async function fetchSubjectIds() {
  const body = {
    jsonrpc: "2.0",
    id: 305,
    method: "model.school.subject.search",
    params: [
      [], 
      0,
      100,
    ],
  };
  
  const data = await trytonApiCall(body);
  if (data.error)
    throw new Error(data?.error?.message || "Failed to fetch subject IDs");

  return data;
}

// Fetch Subjects API with pagination
export async function fetchSubjects(page = 1, pageSize = 10) {
  const offset = (page - 1) * pageSize;
  const body = {
    jsonrpc: "2.0",
    id: 301,
    method: "model.school.subject.search_read",
    params: [
      [],
      offset,
      pageSize,
      [["id", "desc"]],
      ["id", "name", "type", "code"],
      {}
    ]
  };
  return trytonApiCall(body);
}

// Keep the original function for backward compatibility
export async function fetchSubjectsOriginal() {
  const body = {
    jsonrpc: "2.0",
    id: 301,
    method: "model.school.subject.search_read",
    params: [
      [],
      0,
      null,
      [["id", "desc"]],
      ["id", "name", "type", "code"],
      {}
    ]
  };
  return trytonApiCall(body);
}

// Fetch subjects with pagination support
export async function fetchSubjectsPaginated(page = 1, pageSize = 10, search?: string) {
  const offset = (page - 1) * pageSize;
  
  // Build domain filter for search
  const domain = search ? [["name", "ilike", `%${search}%`]] : [];
  
  const body = {
    jsonrpc: "2.0",
    id: 306,
    method: "model.school.subject.search_read",
    params: [
      domain, // Domain filter with search
      offset,     // Offset
      pageSize,   // Limit
      [["id", "desc"]], // Order by ID descending (newest first)
      ["id", "name", "type", "code"],
      {}
    ]
  };

  const searchCountBody = {
    jsonrpc: "2.0",
    method: "model.school.subject.search_count",
    id: 307,
    params: [
      domain, // Domain filter with search
      {}
    ]
  };

  try {
    const [data, countData] = await Promise.all([
      trytonApiCall(body),
      trytonApiCall(searchCountBody)
    ]);

    const subjects = data || [];
    const total = countData || 0;

    return {
      data: subjects,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    };
  } catch (error) {
    console.error("Error fetching subjects with pagination:", error);
    throw error;
  }
}

// Update Subject API
export async function updateSubject(
  ids: number[],
  updateFields: Record<string, unknown>
) {
  const body = {
    jsonrpc: "2.0",
    id: 303,
    method: "model.school.subject.write",
    params: [ids, updateFields, {}],
  };

  console.log("[updateSubject] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[updateSubject] Response:", data);

  if (!data) {
    // Treat null as success (no error)
    return null;
  }
  if (data.error)
    throw new Error(data.error.message || "Failed to update subject");
  return typeof data.result !== "undefined" ? data.result : null;
}

// Delete Subject API
export async function deleteSubject(id: number) {
  const body = {
    jsonrpc: "2.0",
    id: 304,
    method: "model.school.subject.delete",
    params: [[id], {}],
  };

  console.log("[deleteSubject] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[deleteSubject] Response:", data);

  if (data?.error) {
    throw new Error(data?.error?.message || "Failed to delete subject");
  }

  // Safely return null if data or data.result is missing
  return data && typeof data.result !== "undefined" ? data.result : null;
}
