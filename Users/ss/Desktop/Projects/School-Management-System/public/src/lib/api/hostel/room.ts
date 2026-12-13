import { trytonApiCall } from '@/lib/utils';

export async function roomList(
  domain: any[] = [],
  offset: number = 0,
  limit: number | null = null
) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.hostel_room.search_read',
    id: 1,
    params: [
      domain, // domain: filter by search term
      offset, // offset for pagination
      limit,  // limit for pagination
      null,   // order
      ["id", "name", "active","hostel"],
      {},
    ],
  };
  const response = await trytonApiCall(body);

  // Fetch total count using search_count
  const countBody = {
    jsonrpc: '2.0',
    method: 'model.school.hostel_room.search_count',
    id: 2,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  return {
    result: response || [],
    count: countResponse || 0,
  };
}