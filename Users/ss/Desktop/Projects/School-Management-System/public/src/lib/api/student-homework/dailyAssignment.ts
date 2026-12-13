import { trytonApiCall } from "@/lib/utils";

export interface DailyAssignmentPayload {
  title: string;
  description: string;
  subject: number; // subject id from dropdown
  document_upload?: string | null;
  document_upload_filename?: string | null;
  active?: boolean;
}

export async function createDailyAssignment(payload: DailyAssignmentPayload) {
  const classId = localStorage.getItem("classId");
  const sectionId = localStorage.getItem("sectionId");
  const subjectGroupsRaw = localStorage.getItem("studentSubjects");
  let subjectGroupId: number | null = null;
  if (subjectGroupsRaw) {
    try {
      const subjectGroups = JSON.parse(subjectGroupsRaw);
      const foundGroup = subjectGroups.find(
        (group: any) => Array.isArray(group.subjects) && group.subjects.includes(payload.subject)
      );
      if (foundGroup) {
        subjectGroupId = foundGroup.id;
      }
    } catch (e) {
      console.error("Failed to parse subjectGroups from localStorage", e);
    }
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.homework.daily_assignment.create",
    id: 302,
    params: [
      [
        {
          class_: classId ? Number(classId) : 111,
          section: sectionId ? Number(sectionId) : null,
          subject_group: subjectGroupId,
          title: payload.title,
          description: payload.description,
          subject: payload.subject,
          document_upload: payload.document_upload || null,
          document_upload_filename: payload.document_upload_filename || null,
          active: payload.active !== undefined ? payload.active : true
        }
      ],
      {}
    ]
  };

  const response = await trytonApiCall(body);
  if (response?.error) {
    throw new Error(response.error.message || "Failed to create assignment");
  }
  return response.result;
}

export interface DailyAssignmentFilters {
  classId?: number;
  sectionId?: number;
  subjectId?: number;
  createdDate?: string | { op: string; value: string };
  offset?: number;
  limit?: number;
  search?: string;
}

export async function fetchDailyAssignments(filters: DailyAssignmentFilters = {}) {
  const domain = [];
  if (filters.classId) domain.push(["class_", "=", filters.classId]);
  if (filters.sectionId) domain.push(["section", "=", filters.sectionId]);
  if (filters.subjectId) domain.push(["subject", "=", filters.subjectId]);
  if (filters.createdDate) {
    if (typeof filters.createdDate === "object" && filters.createdDate.op && filters.createdDate.value) {
      domain.push(["create_date", filters.createdDate.op, filters.createdDate.value]);
    } else {
      domain.push(["create_date", "=", filters.createdDate]);
    }
  }
  if (filters.search) {
    domain.push([
      "OR",
      [["subject.name", "ilike", `%${filters.search}%`]],
      [["title", "ilike", `%${filters.search}%`]],
      [["description", "ilike", `%${filters.search}%`]]
    ]);
  }

  const body = {
    id: 304,
    method: "model.school.homework.daily_assignment.search_read",
    params: [
      domain,
      filters.offset || 0,
      filters.limit || null,
      null,
      [
        "id",
        "title",
        "description",
        "subject.name",
        "attachment_url",
        "attachment_filename",
        "created_by.name",
        "create_date",
        "active",
        "class_.name",
        "section.name",
        "submissions.remarks",
        "submissions.evaluation_date",
        "submissions.student",
        "document_upload_filename",
        "document_upload"
      ],
      {}
    ],
    jsonrpc: "2.0"
  };

  const countBody = {
    jsonrpc: "2.0",
    method: "model.school.homework.daily_assignment.search_count",
    id: 3,
    params: [domain, {}]
  };

  const [countResponse, dataResponse] = await Promise.all([
    trytonApiCall(countBody),
    trytonApiCall(body)
  ]);

  if (countResponse?.error) {
    throw new Error(countResponse.error.message || "Failed to fetch assignment count");
  }
  if (dataResponse?.error) {
    throw new Error(dataResponse.error.message || "Failed to fetch assignments");
  }

  return {
    data: Array.isArray(dataResponse) ? dataResponse : [],
    total: countResponse || 0
  };
}

export async function fetchStudentDailyAssignments(filters: DailyAssignmentFilters = {}) {

  const body = {
    id: 304,
    method: "model.school.homework.daily_assignment.search_read",
    params: [
      [],
      filters.offset || 0,
      filters.limit || null,
      null,
      [
        "id",
        "title",
        "description",
        "subject.name",
        "attachment_url",
        "attachment_filename",
        "created_by.name",
        "create_date",
        "active",
        "class_.name",
        "section.name",
        "submissions.remarks",
        "submissions.evaluation_date",
        "document_upload_filename",
        "document_upload"
      ],
      {}
    ],
    jsonrpc: "2.0"
  };

  const countBody = {
    jsonrpc: "2.0",
    method: "model.school.homework.daily_assignment.search_count",
    id: 3,
    params: [[], {}]
  };

  const [countResponse, dataResponse] = await Promise.all([
    trytonApiCall(countBody),
    trytonApiCall(body)
  ]);

  if (countResponse?.error) {
    throw new Error(countResponse.error.message || "Failed to fetch assignment count");
  }
  if (dataResponse?.error) {
    throw new Error(dataResponse.error.message || "Failed to fetch assignments");
  }

  return {
    data: Array.isArray(dataResponse) ? dataResponse : [],
    total: countResponse || 0
  };
}

export async function fetchDailyAssignmentDetails(assignmentId: number) {
  const body = {
    id: 309,
    method: "model.school.homework.daily_assignment.read",
    params: [
      [assignmentId],
      [
        "id",
        "title",
        "description",
        "subject.name",
        "subject.code",
        "subject_group.name",
        "class_.name",
        "section.name",
        "created_by.name",
        "homework_date",
        "submission_date",
        "evaluation_date",
        "max_marks",
        "document_upload",
        "document_upload_filename",
        "active",
        "create_date"
      ],
      {}
    ],
    jsonrpc: "2.0"
  };

  const response = await trytonApiCall(body);
  if (response?.error) {
    throw new Error(response.error.message || "Failed to fetch assignment details");
  }
  return response.result;
}