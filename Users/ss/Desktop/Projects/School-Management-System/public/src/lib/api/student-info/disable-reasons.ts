import { trytonApiCall } from '@/lib/utils';

export async function createDisableReason(reason: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.disable_reason.create',
    id: 1,
    params: [
      [{ reason }],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function listDisableReasons(page = 1, pageSize = 10) {
  const offset = (page - 1) * pageSize;

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.disable_reason.search_read',
    id: 1,
    params: [
      [],                 // domain
      offset,             // offset
      pageSize,           // limit
      [['id', 'desc']],   // order
      ['id', 'reason'],   // fields
      {},
    ],
  };

  const searchCountBody = {
    jsonrpc: '2.0',
    method: 'model.school.disable_reason.search_count',
    id: 2,
    params: [
      [], // domain
      {},
    ],
  };

  const [listResponse, countResponse] = await Promise.all([
    trytonApiCall(body),
    trytonApiCall(searchCountBody),
  ]);

  return {
    result: {
      records: listResponse || [],
      total: countResponse|| 0,
    },
  };
}

export async function readDisableReason(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.disable_reason.read',
    id: 1,
    params: [
      [id],
      ['id', 'reason'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateDisableReason(id: number, reason: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.disable_reason.write',
    id: 1,
    params: [
      [id],
      { reason },
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function deleteDisableReason(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.disable_reason.delete',
    id: 1,
    params: [
      [id],
      {},
    ],
  };
  return trytonApiCall(body);
}
