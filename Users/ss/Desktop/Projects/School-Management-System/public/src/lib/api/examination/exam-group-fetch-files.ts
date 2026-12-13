import { trytonApiCall } from "@/lib/utils";
import { createExam } from "@/lib/api/examination/exam-group";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";

interface Session {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
}

interface ExamSubject {
  id: number;
  name: string;
  date: string;
  startTime: string;
  duration: string;
  creditHours: string;
  roomNo: string;
  maxMarks: string;
  minMarks: string;
}

interface ExamDetails {
  id: number;
  name: string;
  session: string;
  publish: boolean;
  publish_result: boolean;
  roll_no_type: "admit_card" | "profile";
  description: string;
}

const showToast = (message: string, subText: string = "") => {
  toast.error(`${message}${subText ? `: ${subText}` : ""}`);
};

export const fetchSessions = async (): Promise<Session[]> => {
  try {
    const response = await trytonApiCall({
      jsonrpc: "2.0",
      method: "model.school.academic.year.search_read",
      id: 105,
      params: [[], 0, null, null, ["id", "name", "start_date", "end_date"], {}],
    });
    if (response.error) throw new Error(response.error.message);
    return response as Session[];
  } catch (e: any) {
    showToast("Failed to load sessions", e?.message || "");
    return [];
  }
};

export const fetchExamSubjects = async (examId: number): Promise<ExamSubject[]> => {
  if (!examId) {
    showToast("Invalid exam ID");
    return [];
  }
  try {
    const fields = ["id", "subject", "date", "start_time", "duration", "credit_hours", "room_no", "marks_max", "marks_min"];
    const response = await trytonApiCall({
      jsonrpc: "2.0",
      method: "model.school.exam.subject.search_read",
      id: 106,
      params: [[["exam", "=", examId]], 0, null, ["date", "asc"], fields, {}],
    });
    if (response.error) throw new Error(response.error.message);
    return response.map((sub: any) => ({
      id: sub.id,
      name: sub.subject.toString(),
      date: sub.date || "",
      startTime: sub.start_time?.slice(0, 5) || "12:00",
      duration: sub.duration.toString() || "1",
      creditHours: sub.credit_hours.toString() || "0.0",
      roomNo: sub.room_no || "",
      maxMarks: sub.marks_max.toString() || "100.00",
      minMarks: sub.marks_min.toString() || "35.00",
    }));
  } catch (e: any) {
    showToast("Failed to load exam subjects", e?.message || "");
    return [];
  }
};

export const fetchExamDetails = async (examId: number): Promise<ExamDetails | null> => {
  if (!examId) {
    showToast("Invalid exam ID");
    return null;
  }
  try {
    const response = await trytonApiCall({
      jsonrpc: "2.0",
      method: "model.school.exam.read",
      id: 1,
      params: [[examId], ["id", "name", "session", "exam_group", "publish", "publish_result", "roll_no_type", "description"], {}],
    });
    if (response.error) throw new Error(response.error.message);
    if (Array.isArray(response) && response.length > 0) {
      const exam = response[0];
      return {
        id: exam.id,
        name: exam.name || "",
        session: exam.session?.toString() || "",
        publish: exam.publish || false,
        publish_result: exam.publish_result || false,
        roll_no_type: exam.roll_no_type || "admit_card",
        description: exam.description || "",
      };
    }
    throw new Error("Exam not found");
  } catch (e: any) {
    showToast("Failed to load exam details", e?.message || "");
    return null;
  }
};

export const deleteExam = async (examId: number): Promise<void> => {
  if (!examId) {
    showToast("Invalid exam ID");
    throw new Error("Invalid exam ID");
  }
  try {
    const response = await trytonApiCall({
      jsonrpc: "2.0",
      method: "model.school.exam.delete",
      id: 111,
      params: [[examId], {}],
    });
    if (response?.error) throw new Error(response.error.message);
  } catch (e: any) {
    throw new Error(`Failed to delete exam: ${e?.message || "Unknown error"}`);
  }
};

export const saveExam = async (editingExam: any, examData: any, groupId: number): Promise<void> => {
  if (!examData || !groupId) {
    showToast("Invalid exam data or group ID");
    throw new Error("Invalid exam data or group ID");
  }
  const data = {
    name: examData.name || "",
    session: Number(examData.session) || 0,
    exam_group: groupId,
    publish: examData.publish || false,
    publish_result: examData.publish_result || false,
    roll_no_type: examData.roll_no_type || "admit_card",
    description: examData.description || "",
  };
  try {
    if (editingExam?.id) {
      await trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.exam.write",
        id: 110,
        params: [[editingExam.id], data, {}],
      });
    } else {
      await createExam(data);
    }
  } catch (e: any) {
    throw new Error(`Failed to save exam: ${e?.message || "Unknown error"}`);
  }
};

export const saveSubjects = async (examId: number, subjects: any[], deletedSubjects: number[]): Promise<void> => {
  if (!examId || !subjects) {
    showToast("Invalid exam ID or subjects data");
    throw new Error("Invalid exam ID or subjects data");
  }
  try {
    if (deletedSubjects.length > 0) {
      const delResponse = await trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.exam.subject.delete",
        id: 107,
        params: [deletedSubjects, {}],
      });
      if (delResponse.error) throw new Error(delResponse.error.message);
    }
    const promises = subjects.map((subject) => {
      if (!subject.name) return Promise.resolve();
      const data = {
        exam: examId,
        subject: parseInt(subject.name) || 0,
        date: subject.date || "2025-07-20",
        start_time: subject.startTime ? `${subject.startTime}:00` : "10:00:00",
        duration: parseInt(subject.duration) || 1,
        credit_hours: parseFloat(subject.creditHours) || 0.0,
        room_no: subject.roomNo || "",
        marks_max: parseFloat(subject.maxMarks) || 100.0,
        marks_min: parseFloat(subject.minMarks) || 35.0,
      };
      if (subject.id) {
        return trytonApiCall({
          jsonrpc: "2.0",
          method: "model.school.exam.subject.write",
          id: 108,
          params: [[subject.id], data, {}],
        });
      }
      return trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.exam.subject.create",
        id: 109,
        params: [[data], {}],
      });
    });
    await Promise.all(promises);
  } catch (e: any) {
    throw new Error(`Failed to save subjects: ${e?.message || "Unknown error"}`);
  }
};

export const saveMarks = async (examId: number, marksData: any[]): Promise<void> => {
  if (!examId || !marksData) {
    showToast("Invalid exam ID or marks data");
    throw new Error("Invalid exam ID or marks data");
  }
  try {
    const promises = marksData.map((mark) => {
      if (!mark.subject) return Promise.resolve();
      const data = {
        exam: examId,
        subject: parseInt(mark.subject) || 0,
        date: mark.date || "2025-07-20",
        start_time: mark.startTime ? `${mark.startTime}:00` : "12:00:00",
        duration: parseInt(mark.duration) || 1,
        room_no: mark.roomNo || "",
        marks_max: parseFloat(mark.maxMarks) || 100.0,
        marks_min: parseFloat(mark.minMarks) || 35.0,
      };
      return trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.exam.marks.create",
        id: 112,
        params: [[data], {}],
      });
    });
    await Promise.all(promises);
  } catch (e: any) {
    throw new Error(`Failed to save marks: ${e?.message || "Unknown error"}`);
  }
};