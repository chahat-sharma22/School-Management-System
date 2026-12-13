import { trytonApiCall } from "@/lib/utils";

export interface ExamGroup {
  id: number;
  name: string;
}

export interface Exam {
  id: number;
  name: string;
}

export interface ExamStudentRecord {
  id: number;
  exam_group: ExamGroup;
  exam: Exam;
}

export interface ResultLine {
  subject: { name: string };
  marks: number;
  max_marks: number;
  min_marks: number;
  status: "Pass" | "Fail";
  remarks?: string;
}

export interface StudentResultRecord {
  id: number;
  rank: number;
  percent: number;
  student: {
    first_name: string;
    last_name: string;
    roll_number: string;
    class_: string;
    section: string;
    admission_no: string;
  };
  lines: ResultLine[];
  exam_group_name: string;
}

let cachedExamRecords: ExamStudentRecord[] = [];
let examCacheLoaded = false;

let cachedResultRecords: StudentResultRecord[] = [];
let resultCacheLoaded = false;

export async function fetchStudentExams(
  admissionNo: string
): Promise<ExamStudentRecord[]> {
  if (examCacheLoaded) return cachedExamRecords;

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.exam.student.search_read",
    id: 1,
    params: [
      [["student.admission_no", "=", admissionNo],["tenant","=",Number(localStorage.getItem('tenantIDs'))]],
      0,
      null,
      null,
      ["exam_group.id", "exam_group.name", "exam.id", "exam.name"],
      {},
    ],
  };

  try {
    const result = await trytonApiCall(payload);
    const mapped: ExamStudentRecord[] = result.map((item: any) => ({
      id: item.id,
      exam_group: {
        id: item["exam_group."].id,
        name: item["exam_group."].name || "Unnamed Group",
      },
      exam: {
        id: item["exam."].id,
        name: item["exam."].name || "Unnamed Exam",
      },
    }));
    cachedExamRecords = mapped;
    examCacheLoaded = true;
    return mapped;
  } catch (e) {
    console.error("fetchStudentExams error:", e);
    throw e;
  }
}

export async function fetchStudentResult(
    admissionNo: string,
    selectedGroup?: string
  ): Promise<StudentResultRecord[]> {
    if (resultCacheLoaded && cachedResultRecords.length) {
      if (selectedGroup) {
        return cachedResultRecords.filter(r => r.exam_group_name === selectedGroup);
      }
      return cachedResultRecords;
    }
    const domain: any[] = [["student.admission_no", "=", admissionNo]];
    if (selectedGroup) {
      domain.push(["exam.exam_group.name", "=", selectedGroup]);
    } else {
      // Fallback – keep the old “General Purpose” filter only when
      // nothing is selected (e.g. first load).  You can remove this
      // completely if you never want a default.
      domain.push(["exam.exam_group.exam_type.name", "ilike", "General Purpose"]);
    }
  
    const payload = {
      jsonrpc: "2.0",
      method: "model.school.result.search_read",
      id: 2,
      params: [
        domain,
        0,
        null,
        null,
        [
          "lines.subject.name",
          "lines.marks",
          "lines.max_marks",
          "lines.min_marks",
          "lines.status",
          "lines.remarks",
          "rank",
          "percent",
          "student.first_name",
          "student.last_name",
          "student.roll_number",
          "student.class_.name",
          "student.section.name",
          "student.admission_no",
        ],
        {},
      ],
    };
  
    try {
      const result = await trytonApiCall(payload);
      console.log(result,"result list........")
  
      const mapped: StudentResultRecord[] = result.map((rec: any) => ({
        id: rec.id,
        rank: rec.rank ?? 0,
        percent: rec.percent ?? 0,
        student: {
          first_name: rec["student."]?.first_name ?? "",
          last_name: rec["student."]?.last_name ?? "",
          roll_number: rec["student."]?.roll_number ?? "",
          class_: rec["student."]["class_."]?.name ?? "",
          section: rec["student."]["section."]?.name ?? "",
          admission_no: rec["student."]?.admission_no ?? "",
        },
        lines: (rec["lines."] ?? []).map((l: any) => ({
          subject: { name: l["subject."]?.name ?? "Unknown" },
          marks: l.marks ?? 0,
          max_marks: l.max_marks ?? 100,
          min_marks: l.min_marks ?? 35,
          status: l.status === "pass" ? "Pass" : "Fail",
          remarks: l.remarks ?? "",
        })),
        exam_group_name: selectedGroup ?? "",
      }));
      console.log(mapped,"mapped list........")
  
      cachedResultRecords = mapped;
      resultCacheLoaded = true;
  
      return selectedGroup
        ? mapped.filter(r => r.exam_group_name === selectedGroup)
        : mapped;
    } catch (e) {
      console.error("fetchStudentResult error:", e);
      throw e;
    }
  }

export function clearExamCache() {
  cachedExamRecords = [];
  examCacheLoaded = false;
}
export function clearResultCache() {
  cachedResultRecords = [];
  resultCacheLoaded = false;
}
export function clearAllExamCaches() {
  clearExamCache();
  clearResultCache();
}