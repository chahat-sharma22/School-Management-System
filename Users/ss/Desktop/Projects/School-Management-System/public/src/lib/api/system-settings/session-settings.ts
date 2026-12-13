import { trytonApiCall } from "@/lib/utils";

export async function fetchSessions(offset = 0, limit = 10, filters: any[] = []) {
  const body = {
    id: 303,
    method: "model.school.academic.year.search_read",
    params: [filters, offset, limit, null, ["name", "start_date", "end_date", "is_current"], {}],
  };
  return trytonApiCall(body);
}

export async function fetchSessionCount(filters: any[] = []) {
  const body = {
    id: 303,
    method: "model.school.academic.year.search_count",
    params: [filters, {}],
  };
  return trytonApiCall(body);
}

export async function createSession(data: { name: string; start_date: any; end_date: any }) {
  const body = {
    id: 301,
    method: "model.school.academic.year.create",
    params: [[data], {}],
  };
  return trytonApiCall(body);
}
