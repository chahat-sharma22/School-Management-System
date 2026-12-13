import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import http, { batchRequest } from "../http";
import type { ExtendedResponse } from "../http";
import { formatDate } from "@/shared/lib/utils/helper";
import { useTenantStore } from "@/lib/store/tenantStore";

// === Tenant Id from tenantstore
const { getTenantId } = useTenantStore.getState();
const tenantId = getTenantId?.();

// ===== Utility: Inject tenant filter into domains =====
export function injectTenantInFilters(filters: any[] = []): any[] {
  const tenantFilter: any[] = ["tenant", "=", tenantId];

  // No filters provided or empty array: just return tenant filter
  if (!filters || filters.length === 0) {
    return [tenantFilter];
  }

  // If special "AND" case is used, place tenant filter after the "AND"
  if (filters[0] === "AND") {
    return ["AND", ...filters.slice(1), tenantFilter];
  }

  // Default: append tenant filter to existing filters
  return [...filters, tenantFilter];
}

// ===== Types, Enums & Interfaces =====
// =====  Enums =====
export enum RollNoType {
  ADMIT_CARD = "admit_card",
  PROFILE = "profile"
}

// ===== Constants =====
export const ROLL_NO_TYPE_OPTIONS = {
  [RollNoType.ADMIT_CARD]: "Admit Card Roll No",
  [RollNoType.PROFILE]: "Profile Roll No"
};

// ====================================================================================================================
// ===== Session Year =====
export type SessionYear = {
  id?: number;
  name: string;
};

export async function readSessionYears({
  filter = [],
  options = {}
}: {
  filter?: any[];
  options?: {
    offset?: number;
    limit?: number | null;
    sort?: any[] | null;
    fields?: any[];
    hideTotal?: boolean;
  };
}): Promise<ExtendedResponse<{ data: Record<string, SessionYear>; total: number }>> {
  const { offset = 0, limit = 10, sort = [["create_date", "asc"]], fields } = options || {};
  const tenantInjectFilters = injectTenantInFilters(filter);
  const [{ data: data, ...rest }, { data: total = 0 } = {}] = await batchRequest([
    {
      method: "model.school.academic.year.search_read",
      params: [tenantInjectFilters, offset, limit, sort, fields || ["name", "start_date", "end_date"], {}]
    },
    ...(!options?.hideTotal
      ? [
          {
            method: "model.school.academic.year.search_count",
            params: [tenantInjectFilters, {}]
          }
        ]
      : [])
  ]);

  return {
    ...rest,
    data: {
      total,
      data: data.reduce((acc: Record<string, Record<string, SessionYear>>, item: any, index: number) => {
        acc[`session-year-${item.id}`] = {
          serialNo: offset + index + 1,
          ...(acc[`session-year-${item.id}`] || {}),
          ...item
        };
        return acc;
      }, {})
    }
  };
}

// ====================================================================================================================
// ===== Exam Type =====
export type ExamType = {
  id?: number;
  name: string;
  // academic_year?: number;
};

// ===== Exam Type CRUD Operations =====
// ===== Create Exam Type =====
export async function createExamType(payload: Partial<ExamType>): Promise<ExtendedResponse<{ data: ExamType }>> {
  const { data } = await http.post("/", {
    method: "model.school.exam.type.create",
    params: [[{ ...payload, tenant: tenantId }], {}]
  });
  return data;
}

// ===== Read Exam Types =====
export async function readExamTypes({
  filter = [],
  options = {}
}: {
  filter?: any[];
  options?: {
    offset?: number;
    limit?: number | null;
    sort?: any[] | null;
    fields?: any[];
    hideTotal?: boolean;
  };
}): Promise<ExtendedResponse<{ data: Record<string, ExamType>; total: number }>> {
  const { offset = 0, limit = 10, sort = [["create_date", "asc"]], fields } = options || {};
  console.log("calling read exam types api : filter, ", filter)
  const tenantInjectFilters = injectTenantInFilters(filter);
  const [{ data: data, ...rest }, { data: total = 0 } = {}] = await batchRequest([
    {
      method: "model.school.exam.type.search_read",
      params: [tenantInjectFilters, offset, limit, sort, fields || ["name"], {}]
    },
    ...(!options?.hideTotal
      ? [
          {
            method: "model.school.exam.type.search_count",
            params: [tenantInjectFilters, {}]
          }
        ]
      : [])
  ]);

  return {
    ...rest,
    data: {
      total,
      data: data.reduce((acc: Record<string, Record<string, ExamType>>, item: any, index: number) => {
        acc[`exam-type-${item.id}`] = {
          serialNo: offset + index + 1,
          ...(acc[`exam-type-${item.id}`] || {}),
          ...item
        };
        return acc;
      }, {})
    }
  };
}

// ===== Update Exam Type =====
export async function updateExamType(payload: Partial<ExamType>): Promise<ExtendedResponse<{ data: ExamType }>> {
  const updatePaylod = {name : payload.name};
  const { data } = await http.post("/", {
    method: "model.school.exam.type.write",
    params: [[payload.id], updatePaylod, {}]
  });
  return data;
}

// ===== Delete Exam Type =====
export async function deleteExamType(id: number): Promise<ExtendedResponse<{ data: ExamType }>> {
  const { data } = await http.post("/", {
    method: "model.school.exam.type.write",
    params: [[id], { is_deleted: true }, {}]
  });
  return data;
}

// ====================================================================================================================
// ===== Exam Group =====
export type ExamGroup = {
  id?: number;
  name: string;
  exam?: any[];
  description?: string;
  exam_type?: number;
  examType?: ExamType;
  serialNo?: number;
  noOfExams?: number;
};

// ===== Exam Group CRUD Operations =====
// ===== Create Exam Group =====
export async function createExamGroup(payload: Partial<ExamGroup>): Promise<ExtendedResponse<{ data: ExamGroup }>> {
  const { data } = await http.post("/", {
    method: "model.school.exam.group.create",
    params: [[{ ...payload, tenant: tenantId }], {}]
  });
  return data;
}

// ===== Read Exam Groups =====
export async function readExamGroups({
  filter = [],
  options = {}
}: {
  filter?: any[];
  options?: {
    offset?: number;
    limit?: number | null;
    sort?: any[] | null;
    fields?: any[];
    hideTotal?: boolean;
  };
}): Promise<ExtendedResponse<{ data: Record<string, ExamGroup>; total: number }>> {
  const { offset = 0, limit = 10, sort = [["create_date", "asc"]], fields } = options || {};
  const tenantInjectFilters = injectTenantInFilters(filter);
  const [{ data: data, ...rest }, { data: total = 0 } = {}] = await batchRequest([
    {
      method: "model.school.exam.group.search_read",
      params: [
        tenantInjectFilters,
        offset,
        limit,
        sort,
        fields || ["name", "active_exam", "exam_type", "exam_type.name", "description"],
        {}
      ]
    },
    ...(!options?.hideTotal
      ? [
          {
            method: "model.school.exam.group.search_count",
            params: [tenantInjectFilters, {}]
          }
        ]
      : [])
  ]);

  return {
    ...rest,
    data: {
      total,
      data: data.reduce((acc: Record<string, ExamGroup>, item: any, index: number) => {
        acc[`exam-group-${item.id}`] = {
          ...(acc[`exam-group-${item.id}`] || {}),
          serialNo: offset + index + 1,
          noOfExams: item.active_exam.length,
          examType: item?.["exam_type."],
          description: item?.description,
          name: item?.name,
          id: item?.id || 0
        };
        return acc;
      }, {})
    }
  };
}

// ===== Update Exam Group =====
export async function updateExamGroup(payload: Partial<ExamGroup>): Promise<ExtendedResponse<{ data: ExamGroup }>> {
  const { data } = await http.post("/", {
    method: "model.school.exam.group.write",
    params: [[payload.id], payload, {}]
  });
  return data;
}

// ===== Delete Exam Group =====
export async function deleteExamGroup(id: number): Promise<ExtendedResponse<{ data: ExamGroup }>> {
  const { data } = await http.post("/", {
    method: "model.school.exam.group.write",
    params: [[id], { is_deleted: true }, {}]
  });
  return data;
}

// ====================================================================================================================
// ===== Exam =====
export type Exam = {
  id?: number;
  name: string;
  description?: string;
  serialNo?: number;
  session?: number;
  exam_group?: number;
  publish?: boolean;
  publish_result?: boolean;
  roll_no_type?: RollNoType;
  examGroup?: ExamGroup;
  sessionYear?: SessionYear;
};

export const initialExam: Exam = {
  id: 0,
  exam_group: 0,
  session: 0,
  name: "",
  description: "",
  publish: false,
  publish_result: false,
  roll_no_type: RollNoType.ADMIT_CARD
};

// ===== Exam Group CRUD Operations =====
// ===== Create Exam Group =====
export async function createExam(payload: Partial<Exam>): Promise<ExtendedResponse<{ data: Exam }>> {
  const { data } = await http.post("/", {
    method: "model.school.exam.create",
    params: [[{ ...payload, tenant: tenantId }], {}]
  });
  return data;
}

// ===== Read Exam Groups =====
export async function readExams({
  filter = [],
  options = {}
}: {
  filter?: any[];
  options?: {
    offset?: number;
    limit?: number | null;
    sort?: any[] | null;
    fields?: any[];
    hideTotal?: boolean;
  };
}): Promise<ExtendedResponse<{ data: Record<string, ExamGroup>; total: number }>> {
  const { offset = 0, limit = 10, sort = [["create_date", "asc"]], fields } = options || {};
  const tenantInjectFilters = injectTenantInFilters(filter);
  const [{ data: data, ...rest }, { data: total = 0 } = {}] = await batchRequest([
    {
      method: "model.school.exam.search_read",
      params: [
        tenantInjectFilters,
        offset,
        limit,
        sort,
        fields || [
          "id",
          "name",
          "session.name",
          "publish",
          "publish_result",
          "description",
          "roll_no_type",
          "exam_group.name"
        ],
        {}
      ]
    },
    ...(!options?.hideTotal
      ? [
          {
            method: "model.school.exam.search_count",
            params: [tenantInjectFilters, {}]
          }
        ]
      : [])
  ]);

  return {
    ...rest,
    data: {
      total,
      data: data.reduce((acc: Record<string, Exam>, item: any, index: number) => {
        acc[`exam-${item.id}`] = {
          ...(acc[`exam-${item.id}`] || {}),
          serialNo: offset + index + 1,
          sessionYear: item?.["session."],
          session: item?.["session."]?.id,
          examGroup: item?.["exam_group."],
          exam_group: item?.["exam_group."]?.id,
          description: item?.description,
          name: item?.name,
          publish: item?.publish,
          publish_result: item?.publish_result,
          roll_no_type: item?.roll_no_type,
          id: item?.id || 0
        };
        return acc;
      }, {})
    }
  };
}

// ===== Update Exam Group =====
export async function updateExam(payload: Partial<Exam>): Promise<ExtendedResponse<{ data: Exam }>> {
  const { data } = await http.post("/", {
    method: "model.school.exam.write",
    params: [[payload.id], payload, {}]
  });
  return data;
}

// ===== Delete Exam Group =====
export async function deleteExam(id: number): Promise<ExtendedResponse<{ data: Exam }>> {
  const { data } = await http.post("/", {
    method: "model.school.exam.write",
    params: [[id], { is_deleted: true }, {}]
  });
  return data;
}

// ===== Exam Student =====
export type ExamStudent = {
  id?: number;
  exam: number;
  student: number;
};

// ====================================================================================================================
// ===== Exam Group Actions =====
// ===== Assign Students =====
export async function assignStudents(payload: Partial<any>): Promise<ExtendedResponse<{ data: Exam }>> {
  const { data } = await http.post("/", {
    method: "model.school.exam.write",
    params: [[payload.id], payload, {}]
  });
  return data;
}

// ====================================================================================================================
// ===== Exam Subjects =====
export type ExamSubject = {
  id?: number;
  exam: number;
  exam_group: number;
  subject: string;
  start_time: string | Dayjs;
  duration: string;
  date: string;
  credit_hours: string;
  room_no: string;
  marks_max: string;
  marks_min: string;
  serialNo?: number;
  subjectName?: string;
};

// ===== Exam Subject CRUD Operations =====
// ===== Create Exam Subject =====
export async function createExamSubject(
  payload: Partial<ExamSubject>
): Promise<ExtendedResponse<{ data: ExamSubject }>> {
  const { data } = await http.post("/", {
    method: "model.school.exam.subject.create",
    params: [[{ ...payload, tenant: tenantId }], {}]
  });
  return data;
}

// ===== Read Exam Subjects =====
export async function readExamSubjects({
  filter = [],
  options = {}
}: {
  filter?: any[];
  options?: {
    offset?: number;
    limit?: number | null;
    sort?: any[] | null;
    fields?: any[];
    hideTotal?: boolean;
  };
}): Promise<ExtendedResponse<{ data: Record<string, ExamSubject>; total: number }>> {
  const { offset = 0, limit = 10, sort = [["create_date", "asc"]], fields } = options || {};
  const tenantInjectFilters = injectTenantInFilters(filter);
  const [{ data: data, ...rest }, { data: total = 0 } = {}] = await batchRequest([
    {
      method: "model.school.exam.subject.search_read",
      params: [
        tenantInjectFilters,
        offset,
        limit,
        sort,
        fields || ["subject", "date", "start_time", "duration", "credit_hours", "room_no", "marks_max", "marks_min", "subject.name"],
        {}
      ]
    },
    ...(!options?.hideTotal
      ? [
          {
            method: "model.school.exam.subject.search_count",
            params: [tenantInjectFilters, {}]
          }
        ]
      : [])
  ]);
  return {
    ...rest,
    data: {
      total,
      data: data.reduce((acc: Record<string, ExamSubject>, item: any, index: number) => {
        acc[`exam-subject-${item.id}`] = {
          ...(acc[`exam-subject-${item.id}`] || {}),
          serialNo: offset + index + 1,
          subject: item?.subject,
          subjectName: item?.["subject."]?.name,
          date: `${item?.date.year}-${String(item?.date.month).padStart(2, "0")}-${String(item?.date.day).padStart(2, "0")}`,
          start_time: dayjs(
            formatDate(new Date()) +
              `${item?.start_time?.hour?.toString().padStart(2, "0")}:${item?.start_time?.minute?.toString().padStart(2, "0")}:${item?.start_time?.second?.toString().padStart(2, "0")}`
          ),
          duration: item?.duration,
          credit_hours: item?.credit_hours?.toString(),
          room_no: item?.room_no,
          marks_max: item?.marks_max?.toString(),
          marks_min: item?.marks_min,
          id: item?.id || 0
        };
        return acc;
      }, {})
    }
  };
}

// ===== Update Exam Subject =====
export async function updateExamSubject(
  payload: Partial<ExamSubject>
): Promise<ExtendedResponse<{ data: ExamSubject }>> {
  const { data } = await http.post("/", {
    method: "model.school.exam.subject.write",
    params: [[payload.id], payload, {}]
  });
  return data;
}

// ===== Delete Exam Subject =====
export async function deleteExamSubject(
  payload: Partial<ExamSubject>
): Promise<ExtendedResponse<{ data: ExamSubject }>> {
  const { data } = await http.post("/", {
    method: "model.school.exam.subject.write",
    params: [[payload.id], { ...payload, is_deleted: true }, {}]
  });
  return data;
}


export async function fetchStudentsByMarks({
  classId,
  sectionId,
  examId,
  sessionId,
  examSubjectId
}: {
  classId: number;
  sectionId: number;
  examId: number;
  sessionId?: number;
  examSubjectId?: number;
}): Promise<ExtendedResponse<any>> {
  const domain: any[] = [
    ["tenant", "=", tenantId],
    ["class_", "=", classId],
    ["section", "=", sectionId],
    ["exam", "=", examId]
  ];
  if (sessionId) domain.push(["session", "=", sessionId]);

  const { data } = await http.post("/", {
    jsonrpc: "2.0",
    method: "model.school.exam.student.search_read",
    params: [
      domain,
      0,
      null,
      null,
      [
        "id",
        "student",
        "exam_marks.marks",
        "exam_marks.attendance",
        "exam_marks.note",
        "student.admission_no",
        "student.roll_number",
        "student.first_name",
        "student.parents.father_name",
        "student.category.name",
        "student.gender",
        "exam_marks"
      ],
      {"exam_subject_filter": examSubjectId}
    ]
  });
  return data;
}

// Fetch students for an exam filtered only by examId (no class/section/session filters)
export async function fetchStudentsByExam({
  examId,
  offset = 0,
  limit = 20
}: {
  examId: number;
  offset?: number;
  limit?: number;
}): Promise<ExtendedResponse<{ data: any[]; total: number }>> {
  const [listRes, countRes] = await batchRequest([
    {
      method: "model.school.exam.student.search_read",
      params: [
        [["tenant", "=", tenantId], ["exam", "=", examId]],
        offset,
        limit,
        null,
        [
          "id",
          "student",
          "teacher_remarks",
          "student.class_.name",
          "student.section.name",
          "student.admission_no",
          "student.roll_number",
          "student.first_name",
          "student.parents.father_name",
          "student.category.name",
          "student.gender", 
          "exam_marks",
          "exam_marks.marks",
          "exam_marks.attendance",
          "exam_marks.note"
        ],
        {}
      ]
    },
    {
      method: "model.school.exam.student.search_count",
      params: [[["tenant", "=", tenantId], ["exam", "=", examId]], {}]
    }
  ]);

  return {
    ...listRes,
    data: {
      data: listRes.data,
      total: Number((countRes as any)?.data || 0)
    }
  } as unknown as ExtendedResponse<{ data: any[]; total: number }>;
}

// ===== Update Teacher Remarks on exam students =====
export async function updateExamTeacherRemarks({
  examId,
  remarks
}: {
  examId: number;
  remarks: Array<{ examStudentId: number; teacher_remarks: string }>;
}): Promise<ExtendedResponse<any>> {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.exam.write",
    params: [
      [examId],
      {
        exam_student: remarks.map((item) => [
          "write",
          [item.examStudentId],
          { teacher_remarks: item.teacher_remarks }
        ])
      },
      {}
    ]
  };
  const { data } = await http.post("/", payload);
  return data;
}

// ===== Read Exam Results (for Ranking) =====
export async function readExamResultsByExam({
  examId,
  offset = 0,
  limit = 20,
  sort = [["rank", "asc"]]
}: {
  examId: number;
  offset?: number;
  limit?: number | null;
  sort?: any[] | null;
}): Promise<ExtendedResponse<{ data: any[]; total: number }>> {
  const [listRes, countRes] = await batchRequest([
    {
      method: "model.school.result.search_read",
      params: [
        [["tenant", "=", tenantId], ["exam", "=", examId]],
        offset,
        limit,
        sort,
        [
          "student.admission_no",
          "student.roll_number",
          "student.class_.name",
          "student.section.name",
          "grand_total",
          "percent",
          "rank",
          "student.first_name"
        ],
        {}
      ]
    },
    {
      method: "model.school.result.search_count",
      params: [[["tenant", "=", tenantId], ["exam", "=", examId]], {}]
    }
  ]);

  return {
    ...listRes,
    data: {
      data: listRes.data,
      total: Number((countRes as any)?.data || 0)
    }
  } as unknown as ExtendedResponse<{ data: any[]; total: number }>;
}

// ===== Generate Rank (custom endpoint) =====
export async function generateExamRank({ examId }: { examId: number }): Promise<ExtendedResponse<any>> {
  const { serverBaseUrl } = await import("@/shared/lib/utils/config");
  const { data } = await http.post(`${serverBaseUrl}/api/generate-rank/`, {
    exam_id: examId
  });
  return data;
}

// ===== Academic Years (Sessions) =====
export async function readAcademicYears(): Promise<ExtendedResponse<any[]>> {
  const { data } = await http.post("/", {
    jsonrpc: "2.0",
    method: "model.school.academic.year.search_read",
    params: [
      [["tenant", "=", tenantId]],
      0,
      null,
      null,
      ["id", "name", "start_date", "end_date"],
      {}
    ]
  });
  return data;
}

// ===== Save Exam Marks =====
export async function saveExamMarks({
  examSubjectId,
  marksData
}: {
  examSubjectId: number;
  marksData: Array<{
    student: number;
    exam_subject: number;
    class_: number;
    section: number;
    session: number;
    attendance: boolean;
    marks: number;
    note: string;
    exam_student?: number;
  }>;
}): Promise<ExtendedResponse<any>> {
  
  const requestPayload = {
    jsonrpc: "2.0",
    method: "model.school.exam.subject.write",
    params: [
      [examSubjectId],
      {
        exam_marks: [
          [
            "create",
            marksData
          ]
        ]
      },
      {}
    ]
  };
    
  const { data } = await http.post("/", requestPayload);
  return data;
}

// ===== Update Exam Marks =====
export async function updateExamMarks({
  examSubjectId,
  marksData
}: {
  examSubjectId: number;
  marksData: Array<{
    id: number;
    student: number;
    exam_subject: number;
    class_: number;
    section: number;
    session: number;
    attendance: boolean;
    marks: number;
    note: string;
    exam_student?: number;
  }>;
}): Promise<ExtendedResponse<any>> {
  
  const requestPayload = {
    jsonrpc: "2.0",
    method: "model.school.exam.subject.write",
    params: [
      [examSubjectId],
      {
        exam_marks: marksData.map(mark => [
          "write",
          [mark.id],
          {
            student: mark.student,
            class_: mark.class_,
            section: mark.section,
            session: mark.session,
            attendance: mark.attendance,
            marks: mark.marks,
            note: mark.note,
            exam_student: mark.exam_student
          }
        ])
      },
      {}
    ]
  };  
  const { data } = await http.post("/", requestPayload);
  return data;
}

// ====================================================================================================================
// ===== Subjects =====
export type Subject = {
  id?: number;
  name: string;
  code?: string;
  type?: string;
  serialNo?: number;
};

// ===== Subjects CRUD Operations =====
// ===== Create Subject =====
// export async function createSubject(payload: Partial<Subject>): Promise<ExtendedResponse<{ data: Subject }>> {
//   const { data } = await http.post("/", {
//     method: "model.school.subject.create",
//     params: [[payload], {}]
//   });
//   return data;
// }

// ===== Read Subjects =====
export async function readSubjects({
  filter = [],
  options = {}
}: {
  filter?: any[];
  options?: {
    offset?: number;
    limit?: number | null;
    sort?: any[] | null;
    fields?: any[];
    hideTotal?: boolean;
  };
}): Promise<ExtendedResponse<{ data: Record<string, Subject>; total: number }>> {
  const { offset = 0, limit = 10, sort = [["create_date", "asc"]], fields } = options || {};
  const tenantInjectFilters = injectTenantInFilters(filter);
  const [{ data: data, ...rest }, { data: total = 0 } = {}] = await batchRequest([
    {
      method: "model.school.subject.search_read",
      params: [tenantInjectFilters, offset, limit, sort, fields || ["id", "name", "code", "type"], {}]
    },
    ...(!options?.hideTotal
      ? [
          {
            method: "model.school.subject.search_count",
            params: [tenantInjectFilters, {}]
          }
        ]
      : [])
  ]);

  return {
    ...rest,
    data: {
      total,
      data: data.reduce((acc: Record<string, Subject>, item: any, index: number) => {
        acc[`subject-${item.id}`] = {
          ...(acc[`subject-${item.id}`] || {}),
          serialNo: offset + index + 1,
          code: item?.code,
          type: item?.type,
          name: item?.name,
          id: item?.id || 0
        };
        return acc;
      }, {})
    }
  };
}
