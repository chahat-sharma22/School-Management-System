import { trytonApiCall } from '@/lib/utils';

export async function createLeave(data: Record<string, unknown>) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.leave.create',
    id: 1,
    params: [
      [{ ...data }],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function listLeaves(
  fields: string[] = [
    "id",
    "staff_name",
    "leave_type",
    "apply_date",
    "leave_from",
    "leave_to",
    "days",
    "reason",
    "note",
    "document",
    "document_filename",
    "status",
  ],
  offset: number = 0,
  limit: number = 10,
  domain: any[] = []
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.leave.search_read",
    id: 2,
    params: [
      domain, // Domain for filtering
      offset, // Offset for pagination
      limit,  // Limit for pagination
      [["apply_date", "DESC"], ["id", "DESC"]], // Order
      fields, // Fields to retrieve
      {},     // Context
    ],
  };

  const response = await trytonApiCall(body);

  const countBody = {
    jsonrpc: "2.0",
    method: "model.school.leave.search_count",
    id: 3,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  if (response?.error) {
    throw new Error(response.error.message || "Failed to fetch leaves");
  }

  let result = [];
  if (Array.isArray(response)) {
    result = response;
  } else if (response?.result) {
    result = Array.isArray(response.result) ? response.result : [response.result];
  }

  return {
    result,
    count: countResponse?.result || countResponse || 0,
  };
}

export async function listLeavesOriginal() {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.leave.search_read',
    id: 1,
    params: [
      [],
      0,
      null,
      [["apply_date", "DESC"], ["id", "DESC"]],
      ['id', 'staff_name', 'leave_type', 'days', 'leave_from', 'leave_to', 'apply_date', 'status', 'reason', 'note', 'document', 'document_filename'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function readLeave(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.leave.read',
    id: 1,
    params: [
      [id],
      ['id', 'name', 'status', 'role', 'staff_name', 'leave_type', 'leave_from', 'leave_to', 'apply_date', 'days', 'reason', 'note', 'document', 'document_filename', 'tenant'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateLeave(id: number, updates: Record<string, unknown>) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.leave.write',
    id: 1,
    params: [
      [id],
      { ...updates },
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function deleteLeave(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.leave.delete',
    id: 1,
    params: [
      [id],
      {},
    ],
  };
  return trytonApiCall(body);
}