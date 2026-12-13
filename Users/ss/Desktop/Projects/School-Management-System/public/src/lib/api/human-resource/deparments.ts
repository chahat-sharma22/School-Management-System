import { trytonApiCall } from '@/lib/utils';

export async function createDepartment(name: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.department.create',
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

export async function listDepartments(page = 1, pageSize = 10) {
  const offset = (page - 1) * pageSize;
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.department.search_read',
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
export async function listDepartmentsOriginal() {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.department.search_read',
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

export async function readDepartment(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.department.read',
    id: 1,
    params: [
      [id],
      ['id', 'name'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateDepartment(id: number, name: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.department.write',
    id: 1,
    params: [
      [id],
      { name },
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function deleteDepartment(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.department.delete',
    id: 1,
    params: [
      [id],
      {}
    ],
  };
  return trytonApiCall(body);
}
