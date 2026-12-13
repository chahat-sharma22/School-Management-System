import { trytonApiCall } from "@/lib/utils";

export interface UpdateDailyAssignmentPayload {
  id: number;
  title?: string;
  description?: string;
  active?: boolean;
  subject?: number;
  document_upload?: string | null;
  document_upload_filename?: string | null;
}

export async function updateDailyAssignment(payload: UpdateDailyAssignmentPayload) {
  const { id, ...fields } = payload;
  const body = {
    id: 307,
    method: "model.school.homework.daily_assignment.write",
    params: [
      [id],
      fields,
      {}
    ],
    jsonrpc: "2.0"
  };
  return await trytonApiCall(body);
}
