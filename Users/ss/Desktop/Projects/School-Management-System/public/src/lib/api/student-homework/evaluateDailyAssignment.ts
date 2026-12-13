import { trytonApiCall } from "@/lib/utils";

export interface EvaluateDailyAssignmentPayload {
  assignmentId: number;
  studentId: number;
  tenantId: number;
  marks: number;
  remark: string;
  evaluationDate: string;
}

export async function evaluateDailyAssignment(payload: EvaluateDailyAssignmentPayload) {
  const body = {
    // id: 408,
    method: "model.school.daily_assignment.submission.evaluate_daily_assignment",
    params: [
      payload.assignmentId,
      payload.studentId,
      payload.tenantId,
      payload.marks,
      payload.remark,
      payload.evaluationDate,
      {}
    ],
    jsonrpc: "2.0"
  };
  
  return await trytonApiCall(body);
}
