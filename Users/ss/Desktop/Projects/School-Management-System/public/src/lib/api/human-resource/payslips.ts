import { trytonApiCall } from '@/lib/utils';

export async function createPayslip(data: Record<string, unknown>) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.payslip.create',
    id: 1,
    params: [
      [{ ...data }],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function listPayslips() {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.payslip.search_read',
    id: 1,
    params: [
      [["tenant", "=", 1]],
      0,
      null,
      null,
      ['id', 'name', 'status', 'tenant'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function readPayslip(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.payslip.read',
    id: 1,
    params: [
      [id],
      ['id', 'name', 'status', 'tenant'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updatePayslip(id: number, updates: Record<string, unknown>) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.payslip.write',
    id: 1,
    params: [
      [id],
      { ...updates },
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function deletePayslip(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.payslip.delete',
    id: 1,
    params: [
      [id],
      {},
    ],
  };
  return trytonApiCall(body);
}
