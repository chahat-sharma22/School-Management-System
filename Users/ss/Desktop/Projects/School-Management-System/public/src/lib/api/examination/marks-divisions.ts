import { trytonApiCall } from '@/lib/utils';

const API_URL =
  process.env.NEXT_PUBLIC_TRYTON_API_URL || "http://192.168.1.24:8000/jsonrpc";


// Create Marks Division API
export async function createMarksDivision({
  name,
  percent_from,
  percent_upto,
}: {
  name: string;
  percent_from: number;
  percent_upto: number;
}) {
  const body = {
    jsonrpc: "2.0",
    id: 401,
    method: "model.school.marks.division.create",
    params: [
      [{
        name,
        percent_from,
        percent_upto
      }],
      {}
    ],
  };

  console.log("[createMarksDivision] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[createMarksDivision] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to create marks division");
  return data?.result;
}

// Fetch Marks Divisions API
export async function fetchMarksDivisions() {
  const body = {
    jsonrpc: "2.0",
    id: 402,
    method: "model.school.marks.division.search_read",
    params: [
      [],
      0,
      null,
      [["id", "desc"]], // Order by ID descending (newest first)
      ["id", "name", "percent_from", "percent_upto"],
      {},
    ],
  };

  const data = await trytonApiCall(body);
  return data;
}

// Fetch marks divisions with pagination support
export async function fetchMarksDivisionsPaginated(
  page = 1,
  pageSize = 10,
  search?: string
) {
  const offset = (page - 1) * pageSize;

  // Build domain filter for search
  const domain = search ? [["name", "ilike", `%${search}%`]] : [];
  const body = {
    jsonrpc: "2.0",
    id: 403,
    method: "model.school.marks.division.search_read",
    params: [
      domain, // Domain filter with search
      offset, // Offset
      pageSize, // Limit
      [["id", "desc"]], 
      ["id", "name", "percent_from", "percent_upto"],
      {},
    ],
  };

  const searchCountBody = {
    jsonrpc: "2.0",
    method: "model.school.marks.division.search_count",
    id: 404,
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

    const marksDivisions = data || [];
    const total = countData || 0;

    return {
      data: marksDivisions,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  } catch (error) {
    console.error("Error fetching marks divisions with pagination:", error);
    throw error;
  }
}

// Read Marks Division API
export async function readMarksDivision(id: number) {
  const body = {
    jsonrpc: "2.0",
    id: 405,
    method: "model.school.marks.division.read",
    params: [
      [id],
      ["id", "name", "percent_from", "percent_upto"],
      {},
    ],
  };

  console.log("[readMarksDivision] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[readMarksDivision] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to read marks division");
  return data?.result?.[0];
}

// Update Marks Division API
export async function updateMarksDivision({
  id,
  name,
  percent_from,
  percent_upto,
}: {
  id: number;
  name: string;
  percent_from: number;
  percent_upto: number;
}) {
  const body = {
    jsonrpc: "2.0",
    id: 406,
    method: "model.school.marks.division.write",
    params: [
      [id],
      {
        name,
        percent_from,
        percent_upto,
      },
      {},
    ],
  };

  console.log("[updateMarksDivision] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[updateMarksDivision] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to update marks division");
  return data;
}

// Delete Marks Division API
export async function deleteMarksDivision(id: number) {
  const body = {
    jsonrpc: "2.0",
    id: 407,
    method: "model.school.marks.division.delete",
    params: [[id], {}],
  };

  console.log("[deleteMarksDivision] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[deleteMarksDivision] Response:", data);

  if (data?.error) {
    throw new Error(data?.error?.message || "Failed to delete marks division");
  }

  // Safely return null if data or data.result is missing
  return data && typeof data.result !== "undefined" ? data.result : null;
}
