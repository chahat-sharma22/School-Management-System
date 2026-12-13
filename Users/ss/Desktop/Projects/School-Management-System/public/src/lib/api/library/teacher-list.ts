import { trytonApiCall } from '@/lib/utils';

export interface Staff {
  id: number;
  staff_id?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  is_disabled?: boolean;
  role?: number;
  date_of_birth?: string | { __class__: 'date'; year: number; month: number; day: number };
  library_card_number?: string;
  has_library_card?: boolean;
  library_member_id?: string;
}

export async function deleteLibraryMember(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.library.member.delete",
    id: 1,
    params: [[id], {}],
  };

  const data = await trytonApiCall(body);

  if (data?.error) {
    throw new Error(data.error.message || "Failed to delete library member");
  }

  return true;
}

export async function getLibraryMember(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.library.member.search_read',
    id: 1,
    params: [
      [["staff", "=", id]],
      0,
      null,
      null,
      ["staff"],
      {}
    ],
  };
  return trytonApiCall(body);
}

export async function listStaffWithRole({ offset = 0, limit = 10, search = "", role }: { offset?: number; limit?: number; search?: string; role?: string | number } = {}) {
  let filteredStaff: any[] = [["is_disabled", "=", false]];
  if (role) {
    filteredStaff.push(['role', '=', Number(role)]);
  }
  if (search) {
    filteredStaff.push([
      'OR',
      ['first_name', 'ilike', `%${search}%`],
      ['last_name', 'ilike', `%${search}%`],
      ['email', 'ilike', `%${search}%`],
      ['phone', 'ilike', `%${search}%`],
      ['library_card_number', 'ilike', `%${search}%`],
      ['library_member_id', 'ilike', `%${search}%`],
    ]);
  }

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff.search_read',
    id: 1,
    params: [
      filteredStaff,
      offset,
      limit,
      null,
      [
        'id',
        'staff_id',
        'first_name',
        'last_name',
        'email',
        'phone',
        'is_disabled',
        'role',
        'date_of_birth',
        'library_card_number',
        'has_library_card',
        'library_member_id',
      ],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch staff');
    }

    const result = Array.isArray(response) ? response : response?.result || [];

    // Get total count
    const countBody = {
      jsonrpc: "2.0",
      method: "model.school.staff.search_count",
      id: 2,
      params: [filteredStaff, {}],
    };

    let count = result.length;
    try {
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
    } catch (error) {
      console.warn('Count method failed, using result length as fallback:', error);
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error('Fetch staff failed:', error);
    throw error;
  }
}

export async function listDisabledStaffWithRole({ offset = 0, limit = 10, role }: { offset?: number; limit?: number; role?: string | number } = {}) {
  let filteredStaff: any[] = [["is_disabled", "=", true]];
  if (role) {
    filteredStaff.push(['role', '=', Number(role)]);
  }

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff.search_read',
    id: 1,
    params: [
      filteredStaff,
      offset,
      limit,
      null,
      [
        'id',
        'staff_id',
        'first_name',
        'last_name',
        'email',
        'department',
        'designation',
        'phone',
        'is_disabled',
        'role',
        'basic_salary',
        'epf_no',
      ],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch disabled staff');
    }

    const result = Array.isArray(response) ? response : response?.result || [];

    // Get total count
    const countBody = {
      jsonrpc: "2.0",
      method: "model.school.staff.search_count",
      id: 2,
      params: [filteredStaff, {}],
    };

    let count = result.length;
    try {
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
    } catch (error) {
      console.warn('Count method failed, using result length as fallback:', error);
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error('Fetch disabled staff failed:', error);
    throw error;
  }
}

export async function updateStaff(id: number, updates: Record<string, unknown>) {
  const updateFields: Record<string, any> = { ...updates };

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.library.member.create',
    id: 1,
    params: [
      [
        {
          "library_card_no": updateFields.library_card_number || "",
          "member_type": "staff",
          "staff": id,
        }
      ],
      {},
    ],
  };

  try {
    const data = await trytonApiCall(body);
    if (data?.error) throw new Error(data.error.message || 'Failed to update staff');
    return data && typeof data.result !== "undefined" ? data.result : null;
  } catch (error: any) {
    console.error('Update staff failed:', error);
    throw error;
  }
}