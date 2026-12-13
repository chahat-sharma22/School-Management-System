import { trytonApiCall } from "@/lib/utils";

export type StudentLeaveRecord = any;

export const studentLeaveSearchRead = async (
  offset: number,
  limit: number | null,
  studentId?: number | null
): Promise<{ result: StudentLeaveRecord[]; count: number }> => {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.student.leave.search_read",
    params: [
      [
        ["is_deleted", "=", false],
        ...(studentId ? [["student", "=", Number(studentId)]] : []),
      ],
      offset,
      limit,
      null,
      [
        "id",
        "student.first_name",
        "student.last_name",
        "class_.name",
        "section.name",
        "apply_date",
        "from_date",
        "to_date",
        "reason",
        "status",
        "approved_by.name",
        "created_by",
        "attachment_url",
        "attachment_filename",
        "attachment_size",
        "attachment_mime_type"
      ],
      {},
    ],
  };

  const data = await trytonApiCall(payload);
  if ((data as any)?.error) throw new Error((data as any).error.message);
  return { result: (data as any) || [], count: (data as any)?.length ?? 0 };
};

export const studentLeaveSoftDelete = async (id: number): Promise<void> => {
  await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.student.leave.write",
    params: [[Number(id)], { is_deleted: true }, {}],
  });
};

export const studentLeaveUpdate = async (
  id: number,
  data: {
    apply_date?: string;
    from_date?: string;
    to_date?: string;
    reason?: string;
    document_upload_base64?: string | undefined;
    document_upload_filename?: string | null;
  }
): Promise<void> => {
  const payload: any = {
    jsonrpc: "2.0",
    method: "model.school.student.leave.write",
    params: [
      [Number(id)],
      {
        ...(data.apply_date ? { apply_date: data.apply_date } : {}),
        ...(data.from_date ? { from_date: data.from_date } : {}),
        ...(data.to_date ? { to_date: data.to_date } : {}),
        ...(data.reason ? { reason: data.reason } : {}),
        ...(data.document_upload_base64
          ? {
            document_upload: { __class__: "bytes", base64: data.document_upload_base64 },
            document_upload_filename: data.document_upload_filename || null,
          }
          : {}),
      },
      {},
    ],
  };
  const res = await trytonApiCall(payload);
  if ((res as any)?.error) throw new Error((res as any).error?.message || "Failed to update student leave");
};

export const studentLeaveCreate = async (data: {
  student: number;
  class_: number;
  section: number;
  apply_date: string;
  from_date: string;
  to_date: string;
  reason: string;
  document_upload_base64?: string | undefined;
  document_upload_filename?: string | null;
}): Promise<void> => {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.student.leave.create",
    params: [
      [
        {
          student: Number(data.student),
          class_: Number(data.class_),
          section: Number(data.section),
          apply_date: data.apply_date,
          from_date: data.from_date,
          to_date: data.to_date,
          reason: data.reason,
          document_upload: data.document_upload_base64
            ? { __class__: "bytes", base64: data.document_upload_base64 }
            : null,
          document_upload_filename: data.document_upload_filename || null,
        },
      ],
      {},
    ],
  };

  const res = await trytonApiCall(payload);
  if ((res as any)?.error) throw new Error((res as any).error?.message || "Failed to create student leave");
};


