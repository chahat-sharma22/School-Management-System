import { trytonApiCall } from "@/lib/utils";

export async function createStudentTimeline(
  studentId: number,
  data: {
    title: string;
    timeline_date: string;
    description: string;
    document_upload?: string;
    document_filename?: string;
  }
) {
  const payload = {
    student: studentId,
    title: data.title,
    timeline_date: data.timeline_date,
    description: data.description,
    ...(data.document_upload && { document_upload: data.document_upload }),
    ...(data.document_filename && { document_filename: data.document_filename }),
  };

  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.timeline.create",
    id: 1,
    params: [[payload], {}],
  };

  return await trytonApiCall(body); // returns { result: timeline_id } or { error: ... }
}