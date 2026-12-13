import { trytonApiCall } from '@/lib/utils';

export async function createStudentCategory(name: string, description: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.student_category.create',
    id: 1,
    params: [
      [
        {
          name,
          description,
        },
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function listStudentCategories(domain: any[] = [], offset: number = 0, limit: number | null = null) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.student_category.search_read',
    id: 1,
    params: [
      domain, // domain: filter by search term
      offset, // offset for pagination
      limit, // limit for pagination
      null, // order
      ['id', 'name', 'description'],
      {},
    ],
  };
  const response = await trytonApiCall(body);
  console.log('Response:', response);

  // Fetch total count using search_count
  const countBody = {
    jsonrpc: '2.0',
    method: 'model.school.student_category.search_count',
    id: 2,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  return {
    result: response || [],
    count: countResponse || 0,
  };
}

export async function readStudentCategory(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.student_category.read',
    id: 1,
    params: [
      [id],
      ['id', 'name', 'description', 'serial'], // Include serial for consistency
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateStudentCategory(id: number, updates: { name?: string; description?: string }) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.student_category.write',
    id: 1,
    params: [
      [id],
      { ...updates },
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function deleteStudentCategory(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.student_category.delete',
    id: 1,
    params: [
      [id],
      {},
    ],
  };
  return trytonApiCall(body);
}