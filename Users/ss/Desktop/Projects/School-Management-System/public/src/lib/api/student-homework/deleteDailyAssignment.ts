import { trytonApiCall } from "@/lib/utils";

export async function deleteDailyAssignment(id: number) {
  const body = {
    id: 108,
    method: "model.school.homework.daily_assignment.delete",
    params: [[id], {}],
    jsonrpc: "2.0"
  };
  return trytonApiCall(body);
}
