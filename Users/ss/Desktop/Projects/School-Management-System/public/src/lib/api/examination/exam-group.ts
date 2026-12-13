import { trytonApiCall } from '@/lib/utils';

const API_URL =
  process.env.NEXT_PUBLIC_TRYTON_API_URL || "http://192.168.1.24:8000/jsonrpc";
console.log("API_URL:", API_URL);

// Create Exam Group API
export async function createExamGroup({
  name,
  exam_type,
  description,
}: {
  name: string;
  exam_type: number; 
  description?: string;
}) {
  const body = {
    jsonrpc: "2.0",
    id: 601,
    method: "model.school.exam.group.create",
    params: [
      [{
        name,
        exam_type,
        description,
      }],
      {},
    ],
  };

  console.log("[createExamGroup] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[createExamGroup] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to create exam group");
  return data?.result;
}

// Create Exam API
export async function createExam({
  name,
  session,
  exam_group,
  publish,
  publish_result,
  roll_no_type,
  description,
}: {
  name: string;
  session: number;
  exam_group: number;
  publish: boolean;
  publish_result: boolean;
  roll_no_type: "admit_card" | "profile";
  description?: string;
}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.exam.create",
    id: 608, // Unique ID for this method
    params: [
      [{
        name,
        session,
        exam_group,
        publish,
        publish_result,
        roll_no_type,
        description,
      }],
      {},
    ],
  };

  console.log("[createExam] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[createExam] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to create exam");
  return data?.result;
}

// Fetch Exam Groups API
export async function fetchExamGroups() {
  const body = {
    jsonrpc: "2.0",
    id: 602,
    method: "model.school.exam.group.search_read",
    params: [
      [],
      0,
      null,
      [["id", "desc"]], // Order by ID descending (newest first)
      ["id", "name", "exam_type", "description"],
      {},
    ],
  };

  const data = await trytonApiCall(body);
  return data;
}

// Fetch exam groups with pagination support
export async function fetchExamGroupsPaginated(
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
    method: "model.school.exam.group.search_read",
    params: [
      domain, // Domain filter with search
      offset, // Offset
      pageSize, // Limit
      [["id", "desc"]], // Order by ID descending (newest first)
      ["id", "name", "exam_type", "description"],
      {},
    ],
  };

  const searchCountBody = {
    jsonrpc: "2.0",
    method: "model.school.exam.group.search_count",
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

    const examGroups = data || [];
    const total = countData || 0;

    return {
      data: examGroups,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  } catch (error) {
    console.error("Error fetching exam groups with pagination:", error);
    throw error;
  }
}

// Read Exam Group API
export async function readExamGroup(id: number) {
  const body = {
    jsonrpc: "2.0",
    id: 605,
    method: "model.school.exam.group.read",
    params: [
      [id],
      ["id", "name", "exam_type.name", "description"],
      {},
    ],
  };

  console.log("[readExamGroup] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[readExamGroup] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to read exam group");
  return data ? data : null;
}

// Update Exam Group API
export async function updateExamGroup({
  id,
  name,
  exam_type,
  description,
}: {
  id: number;
  name: string;
  exam_type: number;
  description?: string;
}) {
  const body = {
    jsonrpc: "2.0",
    id: 606,
    method: "model.school.exam.group.write",
    params: [
      [id],
      {
        name,
        exam_type,
        description,
      },
      {},
    ],
  };

  console.log("[updateExamGroup] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[updateExamGroup] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to update exam group");
  return data;
}

// Delete Exam Group API
export async function deleteExamGroup(id: number) {
  const body = {
    jsonrpc: "2.0",
    id: 607,
    method: "model.school.exam.group.delete",
    params: [[id], {}],
  };

  console.log("[deleteExamGroup] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[deleteExamGroup] Response:", data);

  if (data?.error) {
    throw new Error(data?.error?.message || "Failed to delete exam group");
  }

  return data && typeof data.result !== "undefined" ? data.result : null;
}
export async function searchExams(
  domain: any[] = [],
  offset = 0,
  limit = 10,
  order: [string, string][] = [["id", "desc"]]
) {
  const body = {
    jsonrpc: "2.0",
    id: 609,
    method: "model.school.exam.search_read",
    params: [
      domain,
      offset,
      limit,
      order,
      ["id", "name", "session", "publish", "publish_result", "description", "roll_no_type"],
      {},
    ],
  };

  console.log("[searchExams] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[searchExams] Response:", data);

  if (data?.error)
    throw new Error(data.error.message || "Failed to search exams");
  return data;
}
export default {
  createExamGroup,
  createExam,
  fetchExamGroups,
  fetchExamGroupsPaginated,
  readExamGroup,
  updateExamGroup,
  deleteExamGroup,
};