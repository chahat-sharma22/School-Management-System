import { trytonApiCall } from '@/lib/utils';

const API_URL =
  process.env.NEXT_PUBLIC_TRYTON_API_URL || "http://192.168.1.24:8000/jsonrpc";


// Create Exam Type API
export async function createExamType({
  name,
}: {
  name: string;
}) {
  const body = {
    jsonrpc: "2.0",
    id: 501,
    method: "model.school.exam.type.create",
    params: [
      [{
        name
      }],
      {}
    ],
  };

  console.log("[createExamType] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[createExamType] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to create exam type");
  return data?.result;
}

// Fetch Exam Types API
export async function fetchExamTypes() {
  const body = {
    jsonrpc: "2.0",
    id: 502,
    method: "model.school.exam.type.search_read",
    params: [
      [],
      0,
      null,
      [["id", "desc"]], // Order by ID descending (newest first)
      ["id", "name"],
      {},
    ],
  };

  const data = await trytonApiCall(body);
  return data;
}

// Fetch exam types with pagination support
export async function fetchExamTypesPaginated(
  page = 1,
  pageSize = 10,
  search?: string
) {
  const offset = (page - 1) * pageSize;

  // Build domain filter for search
  const domain = search ? [["name", "ilike", `%${search}%`]] : [];
  const body = {
    jsonrpc: "2.0",
    id: 503,
    method: "model.school.exam.type.search_read",
    params: [
      domain, // Domain filter with search
      offset, // Offset
      pageSize, // Limit
      [["id", "desc"]], // Order by ID descending (newest first)
      ["id", "name"],
      {},
    ],
  };

  const searchCountBody = {
    jsonrpc: "2.0",
    method: "model.school.exam.type.search_count",
    id: 504,
    params: [
      domain, // Use the same domain for count
      {},
    ],
  };

  try {
    const [data, countData] = await Promise.all([
      trytonApiCall(body),
      trytonApiCall(searchCountBody),
    ]);

    const examTypes = data || [];
    const total = countData || 0;

    return {
      data: examTypes,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  } catch (error) {
    console.error("Error fetching exam types with pagination:", error);
    throw error;
  }
}

// Read Exam Type API
export async function readExamType(id: number) {
  const body = {
    jsonrpc: "2.0",
    id: 505,
    method: "model.school.exam.type.read",
    params: [
      [id],
      ["id", "name"],
      {},
    ],
  };

  console.log("[readExamType] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[readExamType] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to read exam type");
  return data?.result?.[0];
}

// Update Exam Type API
export async function updateExamType({
  id,
  name,
}: {
  id: number;
  name: string;
}) {
  const body = {
    jsonrpc: "2.0",
    id: 506,
    method: "model.school.exam.type.write",
    params: [
      [id],
      {
        name,
      },
      {},
    ],
  };

  console.log("[updateExamType] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[updateExamType] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to update exam type");
  return data;
}

// Delete Exam Type API
export async function deleteExamType(id: number) {
  const body = {
    jsonrpc: "2.0",
    id: 507,
    method: "model.school.exam.type.delete",
    params: [[id], {}],
  };

  console.log("[deleteExamType] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[deleteExamType] Response:", data);

  if (data?.error) {
    throw new Error(data?.error?.message || "Failed to delete exam type");
  }

  // Safely return null if data or data.result is missing
  return data && typeof data.result !== "undefined" ? data.result : null;
}
