import { trytonApiCall } from "@/lib/utils";

export interface ExamGroup {
  id: number;
  name: string;
}

export interface Exam {
  id: number;
  name: string;
}

export interface ExamSubject {
  id: number;
  subject: number;
  date: {
    __class__: "date";
    year: number;
    month: number;
    day: number;
  };
  start_time: {
    __class__: "time";
    hour: number;
    minute: number;
    second: number;
    microsecond: number;
  };
  duration: string;
  credit_hours: number;
  room_no: string;
  marks_max: number;
  marks_min: number;
  "subject.": {
    name: string;
    id: number;
  };
}

export interface ExamSubjectMapped {
  id: number;
  name: string;
  date_from: string;
  start_time: string;
  duration: string;
  room_no: string;
  max_marks: string | number;
  min_marks: string | number;
  credit_hours: string | number;
}

export const getExamGroups = async (): Promise<ExamGroup[]> => {
  try {
    const response = await trytonApiCall({
      jsonrpc: "2.0",
      method: "model.school.exam.group.search_read",
      id: 106,
      params: [
        [["is_deleted", "=", false]],
        0,
        null,
        null,
        ["id", "name"],
        {}
      ]
    });
    
    if (response.error) throw new Error(response.error.message);
    return Array.isArray(response) ? response : [];
  } catch (error) {
    console.error("Error fetching exam groups:", error);
    throw error;
  }
};

export const getExamsByGroup = async (examGroupId: number): Promise<Exam[]> => {
  try {
    const domain = [["exam_group", "=", examGroupId]];
    const response = await trytonApiCall({
      jsonrpc: "2.0",
      method: "model.school.exam.search_read",
      id: 107,
      params: [domain, 0, null, null, ["id", "name"], {}],
    });
    
    if (response.error) throw new Error(response.error.message);
    
    const mappedExams = Array.isArray(response) 
      ? response.map((exam: any) => ({
          id: exam.id,
          name: exam.name || "-",
        }))
      : [];
    
    return mappedExams;
  } catch (error) {
    console.error("Error fetching exams:", error);
    throw error;
  }
};

export const getExamSubjectsCount = async (examId: number, searchTerm?: string): Promise<number> => {
  try {
    const domain = [
        ["exam", "=", examId],
        ...(searchTerm
          ? [[
              "OR",
              ["subject.name", "ilike", `%${searchTerm}%`],
              ["duration", "ilike", `%${searchTerm}%`],
              ["room_no", "ilike", `%${searchTerm}%`],
              ...(isNaN(Number(searchTerm)) ? [] : [["marks_min", "=", Number(searchTerm)]]),
              ...(isNaN(Number(searchTerm)) ? [] : [["credit_hours", "=", Number(searchTerm)]]),
              ...(isNaN(Number(searchTerm)) ? [] : [["marks_max", "=", Number(searchTerm)]]),
            ]]
          : [])
      ];      
    
    const response = await trytonApiCall({
      jsonrpc: "2.0",
      method: "model.school.exam.subject.search_count",
      id: 109,
      params: [domain, {}]
    });
    
    if (response.error) throw new Error(response.error.message);
    return response || 0;
  } catch (error) {
    console.error("Error getting count:", error);
    return 0;
  }
};

export const getExamSubjects = async (
  examId: number, 
  offset: number, 
  limit: number, 
  searchTerm?: string
): Promise<ExamSubjectMapped[]> => {
  try {
    const domain = [
        ["exam", "=", examId],
        ...(searchTerm
          ? [[
              "OR",
              ["subject.name", "ilike", `%${searchTerm}%`],
              ["duration", "ilike", `%${searchTerm}%`],
              ["room_no", "ilike", `%${searchTerm}%`],
              ...(isNaN(Number(searchTerm)) ? [] : [["marks_min", "=", Number(searchTerm)]]),
              ...(isNaN(Number(searchTerm)) ? [] : [["credit_hours", "=", Number(searchTerm)]]),
              ...(isNaN(Number(searchTerm)) ? [] : [["marks_max", "=", Number(searchTerm)]]),
            ]]
          : [])
      ];
      
    
    const response = await trytonApiCall({
      jsonrpc: "2.0",
      method: "model.school.exam.subject.search_read",
      id: 108,
      params: [
        domain,
        offset,
        limit,
        null,
        ["subject", "date", "start_time", "duration", "credit_hours", "room_no", "marks_max", "marks_min", "subject.name"],
        {}
      ]
    });
    
    if (response.error) throw new Error(response.error.message);
    
    if (Array.isArray(response) && response.length > 0) {
      // Map the response data to match table structure
      return response.map((item: ExamSubject) => ({
        id: item.id,
        name: item["subject."]?.name || "-",
        date_from: item.date ? `${item.date.year}-${String(item.date.month).padStart(2, '0')}-${String(item.date.day).padStart(2, '0')}` : "-",
        start_time: item.start_time ? `${String(item.start_time.hour).padStart(2, '0')}:${String(item.start_time.minute).padStart(2, '0')}` : "-",
        duration: item.duration || "-",
        room_no: item.room_no || "-",
        max_marks: item.marks_max || "-",
        min_marks: item.marks_min || "-",
        credit_hours: item.credit_hours || "-"
      }));
    }
    
    return [];
  } catch (error) {
    console.error("Error fetching exam subjects:", error);
    throw error;
  }
};