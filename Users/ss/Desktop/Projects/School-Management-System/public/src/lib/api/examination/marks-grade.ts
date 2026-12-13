import { trytonApiCall } from '@/lib/utils';

const API_URL =
  process.env.NEXT_PUBLIC_TRYTON_API_URL || "http://192.168.1.24:8000/jsonrpc";


// Create Marks Grade API
export async function createMarksGrade({
  exam_type,
  name,
  percent_upto,
  percent_from,
  grade_point,
  description,
}: {
  exam_type: number;
  name: string;
  percent_upto: number;
  percent_from: number;
  grade_point: string;
  description: string;
}) {
  const body = {
    jsonrpc: "2.0",
    id: 601,
    method: "model.school.marks.grade.create",
    params: [
      [{
        exam_type,
        name,
        percent_upto,
        percent_from,
        grade_point,
        description
      }],
      {}
    ],
  };

  console.log("[createMarksGrade] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[createMarksGrade] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to create marks grade");
  return data?.result;
}

// Fetch Marks Grades API
export async function fetchMarksGrades() {
  const body = {
    jsonrpc: "2.0",
    id: 602,
    method: "model.school.marks.grade.search_read",
    params: [
      [],
      0,
      null,
      [["id", "desc"]], // Order by ID descending (newest first)
      ["id", "name", "exam_type", "percent_from", "percent_upto", "grade_point", "description"],
      {},
    ],
  };

  const data = await trytonApiCall(body);
  return data;
}

// Fetch marks grades with pagination support
export async function fetchMarksGradesPaginated(
  page = 1,
  pageSize = 10,
  search?: string
) {
  const offset = (page - 1) * pageSize;

  // Build domain filter for search
  const domain = search ? [["name", "ilike", `%${search}%`]] : [];
  const body = {
    jsonrpc: "2.0",
    id: 603,
    method: "model.school.marks.grade.search_read",
    params: [
      domain, // Domain filter with search
      offset, // Offset
      pageSize, // Limit
      [["id", "desc"]], // Order by ID descending (newest first)
      ["id", "name", "exam_type.name", "percent_from", "percent_upto", "grade_point", "description"],
      {},
    ],
  };

  const searchCountBody = {
    jsonrpc: "2.0",
    method: "model.school.marks.grade.search_count",
    id: 604,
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

    const marksGrades = data || [];
    const total = countData || 0;

    return {
      data: marksGrades,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  } catch (error) {
    console.error("Error fetching marks grades with pagination:", error);
    throw error;
  }
}

// Read Marks Grade API
export async function readMarksGrade(id: number) {
  const body = {
    jsonrpc: "2.0",
    id: 605,
    method: "model.school.marks.grade.read",
    params: [
      [id],
      ["id", "name", "exam_type", "percent_from", "percent_upto", "grade_point", "description"],
      {},
    ],
  };

  console.log("[readMarksGrade] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[readMarksGrade] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to read marks grade");
  return data?.result?.[0];
}

// Update Marks Grade API
export async function updateMarksGrade({
  id,
  exam_type,
  name,
  percent_upto,
  percent_from,
  grade_point,
  description,
}: {
  id: number;
  exam_type?: number;
  name?: string;
  percent_upto?: number;
  percent_from?: number;
  grade_point?: string;
  description?: string;
}) {
  const updateFields: any = {};
  
  if (exam_type !== undefined) updateFields.exam_type = exam_type;
  if (name !== undefined) updateFields.name = name;
  if (percent_upto !== undefined) updateFields.percent_upto = percent_upto;
  if (percent_from !== undefined) updateFields.percent_from = percent_from;
  if (grade_point !== undefined) updateFields.grade_point = grade_point;
  if (description !== undefined) updateFields.description = description;

  const body = {
    jsonrpc: "2.0",
    id: 606,
    method: "model.school.marks.grade.write",
    params: [
      [id],
      updateFields,
      {},
    ],
  };

  console.log("[updateMarksGrade] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[updateMarksGrade] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to update marks grade");
  return data;
}

// Delete Marks Grade API
export async function deleteMarksGrade(id: number) {
  const body = {
    jsonrpc: "2.0",
    id: 607,
    method: "model.school.marks.grade.delete",
    params: [[id], {}],
  };

  console.log("[deleteMarksGrade] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[deleteMarksGrade] Response:", data);

  if (data?.error) {
    throw new Error(data?.error?.message || "Failed to delete marks grade");
  }

  // Safely return null if data or data.result is missing
  return data && typeof data.result !== "undefined" ? data.result : null;
}
