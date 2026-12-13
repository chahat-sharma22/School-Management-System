import { trytonApiCall } from "@/lib/utils";
import http from "@/shared/services/http";
import type { ExtendedResponse } from "@/shared/services/http";

export type IdName = { id: number; name: string };

export async function fetchExamGroups(): Promise<IdName[]> {
  const res = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.exam.group.search_read",
    id: 2001,
    params: [[["is_deleted", "=", false]], 0, null, null, ["id", "name"], {}],
  });
  if (res?.error) throw new Error(res.error.message);
  return Array.isArray(res) ? res : [];
}

export async function fetchExamsByGroup(examGroupId: number): Promise<IdName[]> {
  const res = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.exam.search_read",
    id: 2002,
    params: [[["exam_group", "=", examGroupId]], 0, null, null, ["id", "name", "session"], {}],
  });
  if (res?.error) throw new Error(res.error.message);
  const list = Array.isArray(res) ? res : [];
  return list.map((x: any) => ({ id: x.id, name: x.name || "-" }));
}

export async function fetchSessions(): Promise<IdName[]> {
  const res = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.academic.year.search_read",
    id: 2003,
    params: [[], 0, null, null, ["id", "name"], {}],
  });
  if (res?.error) throw new Error(res.error.message);
  return Array.isArray(res) ? res : [];
}

export async function fetchClasses(): Promise<IdName[]> {
  const res = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.class.search_read",
    id: 2004,
    params: [[], 0, null, null, ["id", "name"], {}],
  });
  if (res?.error) throw new Error(res.error.message);
  return Array.isArray(res) ? res : [];
}

export async function fetchRoles(): Promise<IdName[]> {
  const res = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.role.search_read",
    id: 2004,
    params: [[], 0, null, null, ["id", "name"], {}],
  });
  if (res?.error) throw new Error(res.error.message);
  return Array.isArray(res) ? res : [];
}

export async function fetchSectionsByClass(classId: number): Promise<IdName[]> {
  const ids = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.class-section.search",
    id: 2005,
    params: [[["class_", "=", classId]], 0, null, null, {}],
  });
  if (ids?.error) throw new Error(ids.error.message);
  const idList: number[] = Array.isArray(ids) ? ids : [];
  if (idList.length === 0) return [];
  const details = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.class-section.read",
    id: 2006,
    params: [idList, ["section", "section.name"], {}],
  });
  if (details?.error) throw new Error(details.error.message);
  const arr: any[] = Array.isArray(details) ? details : [];
  const unique = Array.from(new Map(arr.map((cs: any) => [cs.section, { id: cs.section, name: cs["section."].name || cs.section }])).values());
  return unique as IdName[];
}

export type ResultLine = {
  id: number;
  min_marks: number;
  max_marks: number;
  status: string;
  marks: number;
  "subject.": { id: number; name: string };
};

export type ResultRecord = {
  id: number;
  percent: number;
  rank: number;
  result: string;
  grand_total: number;
  "lines.": ResultLine[];
  "student.": { id: number; roll_number: string; admission_no: string; first_name: string };
};

export async function fetchExamResults(params: {
  examId: number;
  examGroupId: number;
  sessionId: number;
  classId: number;
  sectionId: number;
  offset?: number;
  limit?: number;
  searchTerm?: string;
}): Promise<ResultRecord[]> {
  const { examId, examGroupId, sessionId, classId, sectionId, offset = 0, limit = 20, searchTerm } = params;
  const domain: any[] = [
    ["exam", "=", examId],
    ["exam_group", "=", examGroupId],
    ["exam_group.exam.session", "=", sessionId],
    ["student.class_", "=", classId],
    ["student.section", "=", sectionId],
  ];
  if (searchTerm && searchTerm.trim() !== "") {
    domain.push(["student.first_name", "ilike", `%${searchTerm}%`]);
  }
  const res = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.result.search_read",
    id: 2007,
    params: [
      domain,
      offset,
      limit,
      null,
      [
        "id",
        "student.admission_no",
        "student.roll_number",
        "student.first_name",
        "grand_total",
        "percent",
        "rank",
        "result",
        "lines.subject.name",
        "lines.marks",
        "lines.max_marks",
        "lines.min_marks",
        "lines.status",
      ],
      {},
    ],
  });
  if (res?.error) throw new Error(res.error.message);
  return Array.isArray(res) ? (res as ResultRecord[]) : [];
}

export async function fetchExamResultsCount(params: {
  examId: number;
  examGroupId: number;
  sessionId: number;
  classId: number;
  sectionId: number;
  searchTerm?: string;
}): Promise<number> {
  const { examId, examGroupId, sessionId, classId, sectionId, searchTerm } = params;
  const domain: any[] = [
    ["exam", "=", examId],
    ["exam_group", "=", examGroupId],
    ["exam_group.exam.session", "=", sessionId],
    ["student.class_", "=", classId],
    ["student.section", "=", sectionId],
  ];
  if (searchTerm && searchTerm.trim() !== "") {
    domain.push(["student.first_name", "ilike", `%${searchTerm}%`]);
  }
  const res = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.result.search_count",
    id: 2008,
    params: [domain, {}],
  });
  if (res?.error) throw new Error(res.error.message);
  return typeof res === "number" ? res : 0;
}



export async function fetchStudentsforAdmitCard(params: {
  examId: number;
  examGroupId: number;
  sessionId: number;
  classId: number;
  sectionId: number;
  offset?: number;
  limit?: number;
  searchTerm?: string;
}): Promise<ResultRecord[]> {
  const { examId, examGroupId, sessionId, classId, sectionId, offset = 0, limit = 20, searchTerm } = params;
  const domain: any[] = [
    ["exam", "=", examId],
    ["exam_group", "=", examGroupId],
    ["session", "=", sessionId],
    ["student.class_", "=", classId],
    ["student.section", "=", sectionId],
  ];
  if (searchTerm && searchTerm.trim() !== "") {
    domain.push(["student.first_name", "ilike", `%${searchTerm}%`]);
  }
  const res = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.exam.student.search_read",
    id: 2007,
    params: [
      domain,
      offset,
      limit,
      null,
      [
        "id",
        "student.admission_no",
        "student.roll_number",
        "student.first_name",
        "student.parents.father_name",
        "student.category.name",
        "student.date_of_birth",
        "student.gender",
        "student.mobile_number"
      ],
      {},
    ],
  });
  if (res?.error) throw new Error(res.error.message);
  return Array.isArray(res) ? (res as ResultRecord[]) : [];
}

export async function fetchStudentsforAdmitCardCount(params: {
  examId: number;
  examGroupId: number;
  sessionId: number;
  classId: number;
  sectionId: number;
  searchTerm?: string;
}): Promise<number> {
  const { examId, examGroupId, sessionId, classId, sectionId, searchTerm } = params;
  const domain: any[] = [
    ["exam", "=", examId],
    ["exam_group", "=", examGroupId],
    ["session", "=", sessionId],
    ["student.class_", "=", classId],
    ["student.section", "=", sectionId],
  ];
  if (searchTerm && searchTerm.trim() !== "") {
    domain.push(["student.first_name", "ilike", `%${searchTerm}%`]);
  }
  const res = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.exam.student.search_count",
    id: 2008,
    params: [domain, {}],
  });
  if (res?.error) throw new Error(res.error.message);
  return typeof res === "number" ? res : 0;
}

export async function generateAdmitCard(student_ids: number[], exam_id: number): Promise<string> {
  const { serverBaseUrl } = await import("@/shared/lib/utils/config");
  const response = await http.post(`${serverBaseUrl}/api/admit-card/generate/`, { student_ids, exam_id });
  const newWindow = window.open('', '_blank');
  if (newWindow) {
    newWindow.document.write(response.data.data);
    newWindow.document.close();
    newWindow.onload = () => {
      newWindow.print();
      newWindow.onafterprint = () => {
        newWindow.close();
      };
    };
  } else {
    console.error('Failed to open new window');
  }
  
  return response.data;
}


export async function downloadMarksheet(
  student_ids: number[],
  exam_id: number,
  template_id: number,
  send_email: boolean
): Promise<string> {
  const { serverBaseUrl } = await import("@/shared/lib/utils/config");
  
  const response = await http.post(
    `${serverBaseUrl}/api/marksheet/download/`,
    { 
      student_ids, 
      exam_id, 
      template_id, 
      send_email 
    }
  );
  if(send_email === true) {
    return response.data;
  }
 const newWindow = window.open('', '_blank');
  if (newWindow) {
    newWindow.document.write(response.data.data);
    newWindow.document.close();
    newWindow.onload = () => {
      newWindow.print();
      newWindow.onafterprint = () => {
        newWindow.close();
      };
    };
  } else {
    console.error('Failed to open new window');
  }
  
  return response.data;
}

export async function fetchExamResultsforStudents(params: {
  sessionId: number;
  studentId: number;
  offset?: number;
  limit?: number;
  searchTerm?: string;
}): Promise<ResultRecord[]> {
  const { sessionId, studentId, offset = 0, limit = 20, searchTerm } = params;
  const domain: any[] = [
    ["exam_group.exam.session", "=", sessionId],
    ["student.id", "=", studentId],
    ["exam_group.is_deleted", "=", false],
    ["exam.publish_result","=",true]
];
  if (searchTerm && searchTerm.trim() !== "") {
    domain.push(["student.first_name", "ilike", `%${searchTerm}%`]);
  }
  const res = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.result.search_read",
    id: 2007,
    params: [
      domain,
      offset,
      limit,
      null,
      [
        "id",
        "student.admission_no",
        "student.roll_number",
        "student.first_name",
        "grand_total",
        "percent",
        "rank",
        "result",
        "lines.subject.name",
        "lines.marks",
        "lines.max_marks",
        "lines.min_marks",
        "lines.status",
        "exam.name"
      ],
      {},
    ],
  });
  if (res?.error) throw new Error(res.error.message);
  return Array.isArray(res) ? (res as ResultRecord[]) : [];
}

export async function fetchExamScheduleforStudents(params: {
  student: number;
  offset?: number;
  limit?: number;
  searchTerm?: string;
}): Promise<ResultRecord[]> {
  const { student, offset = 0, limit = 20, searchTerm } = params;
  const domain: any[] = [
    ["student", "=", student],
    ["exam_group.is_deleted","=",false]
  ];
  if (searchTerm && searchTerm.trim() !== "") {
    domain.push(["exam.name", "ilike", `%${searchTerm}%`]);
  }
  const res = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.exam.student.search_read",
    id: 2007,
    params: [
      domain,
      offset,
      limit,
      null,
      [
            "id",
            "exam.name",
            "exam.description",
            "exam.exam_subject.subject.name",
            "exam.exam_subject.marks_max",
            "exam.exam_subject.marks_min",
            "exam.exam_subject.duration",
            "exam.exam_subject.room_no",
            "exam.exam_subject.credit_hours",
            "exam.exam_subject.date",
            "exam.exam_subject.start_time"
      ],
      {},
    ],
  });
  if (res?.error) throw new Error(res.error.message);
  return Array.isArray(res) ? (res as ResultRecord[]) : [];
}

export async function fetchExamScheduleforStudentsCount(params: {
  student: number;
  searchTerm?: string;
}): Promise<ResultRecord[]> {
  const { student, searchTerm } = params;
  const domain: any[] = [
    ["student", "=", student],
    ["exam_group.is_deleted","=",false]
  ];
  if (searchTerm && searchTerm.trim() !== "") {
    domain.push(["exam.name", "ilike", `%${searchTerm}%`]);
  }
  const res = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.exam.student.search_count",
    id: 2007,
    params: [
      domain,
      {},
    ],
  });
  
  return res;
}