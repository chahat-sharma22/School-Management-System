import { trytonApiCall } from "@/lib/utils";

// Helper function to format date from API response
function formatDate(dateObj: { __class__: string; year: number; month: number; day: number } | string): string {
  if (typeof dateObj === "string") return dateObj;
  if (dateObj && typeof dateObj === "object" && "year" in dateObj) {
    const { year, month, day } = dateObj;
    return `${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}/${year}`;
  }
  return "";
}

// Helper function to format decimal from API response
function formatDecimal(decimalObj: { __class__: string; decimal: string } | number): string {
  if (typeof decimalObj === "number") return decimalObj.toString();
  if (decimalObj && typeof decimalObj === "object" && "decimal" in decimalObj) {
    return decimalObj.decimal;
  }
  return "";
}

// Transform homework response to display format
export function transformHomeworkData(data: HomeworkResponse[]): TransformedHomeworkData[] {
  return data.map((item) => ({
    id: item.id,
    class: item["class_."]?.name || "",
    section: item["section."]?.name || "",
    subjectGroup: item["subject_group."]?.name || "",
    subject: item["subject."]
      ? `${item["subject."].name}${item["subject."].code ? ` (${item["subject."].code})` : ""}`
      : "",
    homeworkDate: formatDate(item.homework_date),
    submissionDate: formatDate(item.submission_date),
    evaluationDate: item.evaluation_date ? formatDate(item.evaluation_date) : "",
    maxMarks: item.max_marks ? formatDecimal(item.max_marks) : "",
    description: item.description,
    attachment_url: item.attachment_url || "",
    attachment_filename: item.attachment_filename || "",
    createdBy: item["created_by."]?.name || "",
    active: item.active
  }));
}

// Homework interfaces
export interface HomeworkData {
  id?: number;
  class_: number;
  section: number;
  subject_group: number;
  subject: number;
  homework_date: string;
  submission_date: string;
  evaluation_date?: string;
  max_marks?: number;
  description: string;
  document_upload?: string | null;
  document_upload_filename?: string | null;
  created_by?: number;
  active?: boolean;
}

export interface HomeworkResponse {
  id: number;
  class_: number;
  "class_.": { id: number; name: string };
  section: number;
  "section.": { id: number; name: string };
  subject_group: number;
  "subject_group.": { id: number; name: string };
  subject: number;
  "subject.": { id: number; name: string; code?: string };
  homework_date: { __class__: string; year: number; month: number; day: number } | string;
  submission_date: { __class__: string; year: number; month: number; day: number } | string;
  evaluation_date?: { __class__: string; year: number; month: number; day: number } | string | null;
  max_marks?: { __class__: string; decimal: string } | number;
  description: string;
  attachment_url?: string | null;
  attachment_filename?: string | null;
  created_by: number;
  "created_by.": { id: number; name: string };
  active: boolean;
}

export interface TransformedHomeworkData {
  id: number;
  class: string;
  section: string;
  subjectGroup: string;
  subject: string;
  homeworkDate: string;
  submissionDate: string;
  evaluationDate?: string;
  maxMarks?: string;
  description: string;
  attachment_url?: string;
  attachment_filename?: string;
  createdBy: string;
  active: boolean;
  [key: string]: unknown;
}

// Create homework
export async function createHomework(homeworkData: HomeworkData) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.homework.create",
    params: [[homeworkData], {}]
  };

  const data = await trytonApiCall(body);
  if (data?.error) {
    throw new Error(data.error.message || "Failed to create homework");
  }
  return data;
}

// Fetch homework with pagination
export async function fetchHomework(page = 1, pageSize = 10) {
  const offset = (page - 1) * pageSize;
  const body = {
    jsonrpc: "2.0",
    id: 702,
    method: "model.school.homework.search_read",
    params: [
      [], // domain
      offset,
      pageSize,
      [["id", "desc"]], // order
      [
        "id",
        "class_",
        "class_.name",
        "section",
        "section.name",
        "subject_group",
        "subject_group.name",
        "subject",
        "subject.name",
        "subject.code",
        "homework_date",
        "submission_date",
        "evaluation_date",
        "max_marks",
        "description",
        "attachment_url",
        "attachment_filename",
        "created_by",
        "created_by.name",
        "active",
      ],
      {}
    ]
  };

  const response = await trytonApiCall(body);

  // Transform the response data
  if (response && Array.isArray(response)) {
    return transformHomeworkData(response);
  } else if (response && response.result && Array.isArray(response.result)) {
    return transformHomeworkData(response.result);
  }

  return [];
}

// Fetch homework with filters
export async function fetchHomeworkWithFilters(
  filters: {
    classId?: number;
    sectionId?: number;
    subjectGroupId?: number;
    subjectId?: number;
    homeworkDate?: string;
    submissionDate?: string;
    status?: "upcoming" | "closed";
  },
  page = 1,
  pageSize = 10
) {
  const offset = (page - 1) * pageSize;

  // Build domain filters
  const domain: any[] = [];

  if (filters.classId) {
    domain.push(["class_", "=", filters.classId]);
  }
  if (filters.sectionId) {
    domain.push(["section", "=", filters.sectionId]);
  }
  if (filters.subjectGroupId) {
    domain.push(["subject_group", "=", filters.subjectGroupId]);
  }
  if (filters.subjectId) {
    domain.push(["subject", "=", filters.subjectId]);
  }
  if (filters.homeworkDate) {
    domain.push(["homework_date", "=", filters.homeworkDate]);
  }
  if (filters.submissionDate) {
    domain.push(["submission_date", "=", filters.submissionDate]);
  }
  if (filters.status === "upcoming") {
    domain.push(["submission_date", ">=", new Date().toISOString().split("T")[0]]);
  } else if (filters.status === "closed") {
    domain.push(["submission_date", "<", new Date().toISOString().split("T")[0]]);
  }

  const body = {
    jsonrpc: "2.0",
    id: 703,
    method: "model.school.homework.search_read",
    params: [
      domain,
      offset,
      pageSize,
      [["id", "desc"]],
      [
        "id",
        "class_",
        "class_.name",
        "section",
        "section.name",
        "subject_group",
        "subject_group.name",
        "subject",
        "subject.name",
        "subject.code",
        "homework_date",
        "submission_date",
        "evaluation_date",
        "max_marks",
        "description",
        "attachment_url",
        "attachment_filename",
        "created_by",
        "created_by.name",
        "active"
      ],
      {}
    ]
  };

  const response = await trytonApiCall(body);

  // Transform the response data
  if (response && Array.isArray(response)) {
    return transformHomeworkData(response);
  } else if (response && response.result && Array.isArray(response.result)) {
    return transformHomeworkData(response.result);
  }

  return [];
}

// Update homework
export async function updateHomework(id: number, homeworkData: Partial<HomeworkData>) {
  const body = {
    jsonrpc: "2.0",
    id: 704,
    method: "model.school.homework.write",
    params: [[id], homeworkData, {}]
  };

  const data = await trytonApiCall(body);
  if (data?.error) {
    throw new Error(data.error.message || "Failed to update homework");
  }
  return data;
}

// Delete homework
export async function deleteHomework(id: number) {
  const body = {
    jsonrpc: "2.0",
    id: 705,
    method: "model.school.homework.delete",
    params: [[id], {}]
  };

  const data = await trytonApiCall(body);
  if (data?.error) {
    throw new Error(data.error.message || "Failed to delete homework");
  }
  return data;
}

// Get homework by ID
export async function getHomeworkById(id: number) {
  const body = {
    jsonrpc: "2.0",
    id: 706,
    method: "model.school.homework.read",
    params: [
      [id],
      [
        "id",
        "class_",
        "class_.name",
        "section",
        "section.name",
        "subject_group",
        "subject_group.name",
        "subject",
        "subject.name",
        "subject.code",
        "homework_date",
        "submission_date",
        "evaluation_date",
        "max_marks",
        "description",
        "attachment_url",
        "attachment_filename",
        "created_by",
        "created_by.name",
        "active"
      ],
      {}
    ]
  };

  const data = await trytonApiCall(body);
  if (data?.error) {
    throw new Error(data.error.message || "Failed to fetch homework");
  }
  return data;
}

// Homework submission interfaces
export interface HomeworkSubmissionResponse {
  id: number;
  homework: number;
  student: number;
  status: string;
  submission_date: { __class__: string; year: number; month: number; day: number } | string;
  marks_obtained?: { __class__: string; decimal: string } | number;
  evaluation_date?: { __class__: string; year: number; month: number; day: number } | string | null;
  evaluated_by?: number;
  remarks?: string;
  submitted_file_url?: string | null;
  submitted_filename?: string | null;
}

export interface TransformedHomeworkSubmission {
  id: number;
  homework: number;
  student: number;
  status: string;
  submissionDate: string;
  marksObtained?: string;
  evaluationDate?: string;
  evaluatedBy?: number;
  remarks?: string;
  submittedFileUrl?: string;
  submittedFilename?: string;
}

// Transform homework submission response to display format
export function transformHomeworkSubmissionData(data: HomeworkSubmissionResponse[]): TransformedHomeworkSubmission[] {
  return data.map((item) => ({
    id: item.id,
    homework: item.homework,
    student: item.student,
    status: item.status,
    submissionDate: formatDate(item.submission_date),
    marksObtained: item.marks_obtained ? formatDecimal(item.marks_obtained) : undefined,
    evaluationDate: item.evaluation_date ? formatDate(item.evaluation_date) : undefined,
    evaluatedBy: item.evaluated_by,
    remarks: item.remarks,
    submittedFileUrl: item.submitted_file_url || undefined,
    submittedFilename: item.submitted_filename || undefined
  }));
}

// Fetch homework submissions by homework ID
export async function fetchHomeworkSubmissions(homeworkId: number) {
  const body = {
    jsonrpc: "2.0",
    id: 707,
    method: "model.school.homework.submission.search_read",
    params: [
      [["homework", "=", homeworkId]],
      0,
      null,
      null,
      [
        "id",
        "homework",
        "student",
        "status",
        "submission_date",
        "marks_obtained",
        "evaluation_date",
        "evaluated_by",
        "remarks",
        "submitted_file_url",
        "submitted_filename"  
      ],
      {}
    ]
  };

  const response = await trytonApiCall(body);

  // Transform the response data
  if (response && Array.isArray(response)) {
    return transformHomeworkSubmissionData(response);
  } else if (response && response.result && Array.isArray(response.result)) {
    return transformHomeworkSubmissionData(response.result);
  }

  return [];
}

// New interfaces for the evaluation API response
export interface StudentSubmissionForEvaluation {
  student_id: number;
  student_name: string;
  admission_no: string;
  submission_id: number;
  status: string;
  submission_date: string;
  marks_obtained?: { __class__: string; decimal: string };
  evaluation_date?: string;
  evaluated_by?: string;
  remarks?: string;
  submitted_file_url?: string | null;
  submitted_filename?: string | null;
  has_submission: boolean;
}

export interface HomeworkForEvaluation {
  id: number;
  description: string;
  homework_date: string;
  submission_date: string;
  created_by: string;
  class_name: string;
  section_name: string;
  subject_group_name: string;
  subject_name: string;
  max_marks: { __class__: string; decimal: string };
}

export interface HomeworkEvaluationResponse {
  homework: HomeworkForEvaluation;
  student_submissions: StudentSubmissionForEvaluation[];
}

// Fetch homework with student submissions for evaluation
const tenantId = Number(localStorage.getItem("tenantIDs")) ?? 0;
export async function fetchHomeworkForEvaluation(homeworkId: number): Promise<HomeworkEvaluationResponse> {
  const body = {
    jsonrpc: "2.0",
    id: 708,
    method: "model.school.homework.get_homework_for_evaluation",
    params: [homeworkId, tenantId, {}]
  };

  const response = await trytonApiCall(body);
  
  if (response?.error) {
    throw new Error(response.error.message || "Failed to fetch homework for evaluation");
  }

  return response;
}

// Bulk evaluate homework interface
export interface BulkEvaluationItem {
  student_id: number;
  marks_obtained: number;
  remarks: string;
}

// Bulk evaluate homework
export async function bulkEvaluateHomework(
  homeworkId: number, 
  evaluations: BulkEvaluationItem[], 
  evaluationDate: string
) {
  const body = {
    jsonrpc: "2.0",
    id: 709,
    method: "model.school.homework.bulk_evaluate_homework",
    params: [homeworkId, tenantId, evaluations, evaluationDate, {}]
  };

  const response = await trytonApiCall(body);
  
  if (response?.error) {
    throw new Error(response.error.message || "Failed to bulk evaluate homework");
  }

  return response;
}

// Student Homework API - Get homework for specific class and section
export async function fetchStudentHomework(isActive: boolean = true, page = 0, pageSize = 10) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.homework.search_read",
    id: 1,
    params: [
      [
        ["active", "=", isActive]
      ],
      page,
      pageSize,
      null,
      [
        "id",
        "class_",
        "class_.name",
        "section",
        "section.name",
        "subject_group",
        "subject_group.name",
        "subject",
        "subject.name",
        "subject.code",
        "homework_date",
        "submission_date",
        "evaluation_date",
        "max_marks",
        "description",
        "attachment_url",
        "attachment_filename",
        "created_by",
        "created_by.name",
        "active",
        "status"
      ],
      {}
    ]
  };

  const data = await trytonApiCall(body);
  
  if (data?.error) {
    throw new Error(data.error.message || "Failed to fetch student homework");
  }

  return data;
}
