import { trytonApiCall } from '@/lib/utils';

export async function createRole(data: Record<string, unknown>) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.role.create',
    id: 1,
    params: [
      [{ ...data }],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function  listRoles  ()  {
  try {
    const response = await trytonApiCall({
      jsonrpc: "2.0",
      method: "model.school.role.search_read",
      id: 1,
      params: [[],0,null,null,["name"], {}],
    });
    const filteredRoles = response.filter(
      (role: { name: string }) =>
        !["Student", "Parent", "Super Admin", "Product Super Admin", "Product Admin"].includes(role.name)
    );
    return filteredRoles;
  } catch (e: any) {
    console.error("Error in listRoles:", e);
    throw new Error(e.message || "Failed to fetch roles");
  }
};

export async function readRole(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.role.read',
    id: 1,
    params: [
      [id],
      ['id', 'name', 'tenant'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateRole(id: number, updates: Record<string, unknown>) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.role.write',
    id: 1,
    params: [
      [id],
      { ...updates },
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