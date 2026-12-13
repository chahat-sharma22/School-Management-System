import { trytonApiCall } from '@/lib/utils';

export async function createLeaveType(name: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.leave_type.create',
    id: 1,
    params: [
      [
        {
          name,
        },
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function listLeaveTypes(page = 1, pageSize = 10) {
  const offset = (page - 1) * pageSize;
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.leave_type.search_read',
    id: 1,
    params: [
      [], // domain: filter by tenant
      offset, // offset
      pageSize, // limit
      [["id", "desc"]], 
      ['id', 'name'], // fields
      {},
    ],
  };
  return trytonApiCall(body);
}

// Keep the original function for backward compatibility
export async function listLeaveTypesOriginal() {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.leave_type.search_read',
    id: 1,
    params: [
      [], // domain: filter by tenant
      0, // offset
      null, // limit
      [["id", "desc"]], 
      ['id', 'name'], // fields
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function readLeaveType(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.leave_type.read',
    id: 1,
    params: [
      [id],
      ['id', 'name', 'tenant'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateLeaveType(id: number, name: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.leave_type.write',
    id: 1,
    params: [
      [id],
      { name },
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function deleteLeaveType(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.leave_type.delete',
    id: 1,
    params: [
      [id],
      {},
    ],
  };
  return trytonApiCall(body);
}
