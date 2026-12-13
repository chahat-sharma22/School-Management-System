import { trytonApiCall } from '@/lib/utils';
// export async function createStudentHouse(name: string, description: string) {

//   const body = {
//     jsonrpc: '2.0',
//     method: 'model.school.house.create',
//     id: 1,
//     params: [
//       [
//         {
//           name,
//           description,
//         },
//       ],
//       {},
//     ],
//   };
//   return trytonApiCall(body);
// }
export async function pickupPointList(
  domain: any[] = [],
  offset: number = 0,
  limit: number | null = null
) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.transport.pickup.point.search_read',
    id: 1,
    params: [
      domain, // domain: filter by search term
      offset, // offset for pagination
      limit,  // limit for pagination
      null,   // order
      ["id", "name", "active","latitude","longitude"],
      {},
    ],
  };
  const response = await trytonApiCall(body);

  // Fetch total count using search_count
  const countBody = {
    jsonrpc: '2.0',
    method: 'model.school.transport.pickup.point.search_count',
    id: 2,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  return {
    result: response || [],
    count: countResponse || 0,
  };
}

// export async function readStudentHouse(id: number) {

//   const body = {
//     jsonrpc: '2.0',
//     method: 'model.school.house.read',
//     id: 1,
//     params: [
//       [id],
//       ['name', 'description'],
//       {},
//     ],
//   };
//   return trytonApiCall(body);
// }

// export async function updateStudentHouse(id: number, updates: { name?: string; description?: string }) {

//   const body = {
//     jsonrpc: '2.0',
//     method: 'model.school.house.write',
//     id: 1,
//     params: [
//       [id],
//       { ...updates,  },
//       {},
//     ],
//   };
//   return trytonApiCall(body);
// }

// export async function deleteStudentHouse(id: number) {

//   const body = {
//     jsonrpc: '2.0',
//     method: 'model.school.house.delete',
//     id: 1,
//     params: [
//       [id],
//       {},
//     ],
//   };
//   return trytonApiCall(body);
// }
