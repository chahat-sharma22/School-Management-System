import { trytonApiCall } from '@/lib/utils';

export async function hostelList(
  domain: any[] = [],
  offset: number = 0,
  limit: number | null = null
) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.hostel.search_read',
    id: 1,
    params: [
      domain, // domain: filter by search term
      offset, // offset for pagination
      limit,  // limit for pagination
      null,   // order
      ["id", "name", "type", "intake", "address", "description", "active"],
      {},
    ],
  };
  const response = await trytonApiCall(body);

  // Fetch total count using search_count
  const countBody = {
    jsonrpc: '2.0',
    method: 'model.school.hostel.search_count',
    id: 2,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  return {
    result: response || [],
    count: countResponse || 0,
  };
}


export async function createHostel({
  name,
  type,
  address,
  intake,
  description = ''
}: {
  name: string;
  type: string;
  address: string;
  intake: number;
  description?: string;
  active?: boolean;
}) {
  const body = {
    jsonrpc: '2.0',
    id: 1,
    method: 'model.school.hostel.create',
    params: [
      [
        {
          name,
          type,
          address,
          intake,
          description
        },
      ],
      {},
    ],
  };

  return trytonApiCall(body);
}


export async function fetchHostelOriginal(offset = 0, limit = 10, filters: any[] = []) {
  const body = {
    jsonrpc: '2.0',
    id: 501,
    method: 'model.school.hostel.search_read',
    params: [
      filters,
      offset,
      limit,
      [["id", "desc"]], 
      ["id", "name", "type", "active", "tenant.id",  "description", "address", "intake"],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function fetchHostelCount(filters: any[] = []) {
  const body = {
    jsonrpc: '2.0',
    id: 501,
    method: 'model.school.hostel.search_count',
    params: [
      filters,
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function deleteHostel(id: number) {
  const body = {
    jsonrpc: '2.0',
    id: 504,
    method: 'model.school.hostel.delete',
    params: [
      [id],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function updateHostel({
  id,
  name,
  type,
  address,
  intake,
  description = ''
}: {
  id: number; // hostel record ID
  name?: string;
  type?: string;
  address?: string;
  intake?: number;
  description?: string
}) {
  const body = {
    jsonrpc: '2.0',
    id: 5,
    method: 'model.school.hostel.write',
    params: [
      [id], // List of record IDs to update
      {
        ...(name && { name }),
        ...(type && { type }),
        ...(address && { address }),
        ...(intake !== undefined && { intake }),
        ...(description && { description })
      },
      {},
    ],
  };

  return trytonApiCall(body);
}
