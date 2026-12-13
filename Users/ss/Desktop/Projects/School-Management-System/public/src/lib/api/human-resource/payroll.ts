import { trytonApiCall } from '@/lib/utils';

export async function createPayroll(data: Record<string, unknown>) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.payroll.create',
    id: 1,
    params: [
      [{ ...data }],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function listPayrolls(filters: { role?: number | string; month?: string; year?: string | number } = {}) {
  const { role, month, year } = filters;
  const domain = [["tenant", "=", 1]];
  
  // Add filters only if they are provided
  if (role && role !== "all") {
    domain.push(["staff.role", "=", Number(role)]);
  }
  if (month) {
    domain.push(["month", "=", month]);
  }
  if (year) {
    domain.push(["year", "=", Number(year)]);
  }

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.payroll.search_read',
    id: 1,
    params: [
      domain,
      0,
      null,
      null,
      ['id', 'name', 'status', 'tenant', 'staff', 'month', 'year'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function readPayroll(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.payroll.read',
    id: 1,
    params: [
      [id],
      ['id', 'name', 'status', 'tenant'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updatePayroll(id: number, updates: Record<string, unknown>) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.payroll.write',
    id: 1,
    params: [
      [id],
      { ...updates },
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function deletePayroll(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.payroll.delete',
    id: 1,
    params: [
      [id],
      { tenant: 1 },
    ],
  };
  return trytonApiCall(body);
}

export async function getPayroll(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.payroll.read',
    id: 1,
    params: [
      [id],
      [
        'id', 'name', 'status', 'tenant', 'staff', 'month', 'year',
        'basic_salary', 'earnings', 'deductions', 'net_salary'
      ],
      {},
    ],
  };
  const res = await trytonApiCall(body);
  if (Array.isArray(res) && res.length > 0) return res[0];
  if (res && res.result && Array.isArray(res.result) && res.result.length > 0) return res.result[0];
  return null;
}