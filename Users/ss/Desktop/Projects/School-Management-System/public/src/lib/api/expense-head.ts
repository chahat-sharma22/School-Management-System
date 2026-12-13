import { trytonApiCall } from '@/lib/utils';

// Create Expense Head
export async function createExpenseHead({ name, description }: { name: string; description?: string }) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.expense.head.create',
    id: 1,
    params: [
      [
        { name, description }
      ],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to create expense head');
  return data.result;
}

// Fetch Expense Heads (List)
export async function fetchExpenseHeads() {
  const body = {
    jsonrpc: '2.0',
    id: 2,
    method: 'model.school.expense.head.search_read',
    params: [
      [], // domain
      0, // offset
      null, // limit
      null, // order
      ['id', 'name', 'description'],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  
  if (data?.error) throw new Error(data.error.message || 'Failed to fetch expense heads');
  return data;
}

// Update Expense Head
export async function updateExpenseHead(id: number, updateFields: Record<string, unknown>) {
  const body = {
    jsonrpc: '2.0',
    id: 3,
    method: 'model.school.expense.head.write',
    params: [
      [id],
      updateFields,
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to update expense head');
  // Safely return null if data or data.result is missing
  return data && typeof data.result !== "undefined" ? data.result : null;
}

// Delete Expense Head
export async function deleteExpenseHead(id: number) {
  const body = {
    jsonrpc: '2.0',
    id: 4,
    method: 'model.school.expense.head.delete',
    params: [
      [id],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to delete expense head');
  // Safely return null if data or data.result is missing
  return data && typeof data.result !== "undefined" ? data.result : null;
} 