import { trytonApiCall } from '@/lib/utils';

export async function createRole(name: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.role.create',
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

export async function listRoles(tenantId?: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.role.search_read',
    id: 1,
    params: [
      [], // domain: filter by tenant if provided
      0, // offset
      null, // limit
      null, // order
      ['id', 'name'], // fields
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function readRole(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.role.read',
    id: 1,
    params: [
      [id],
      ['id', 'name'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateRole(id: number, name: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.role.write',
    id: 1,
    params: [
      [id],
      {
        name,
      },
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function deleteRole(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.role.delete',
    id: 1,
    params: [
      [id],
      {},
    ],
  };
  return trytonApiCall(body);
}
