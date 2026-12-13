import { trytonApiCall } from '@/lib/utils';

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

  // Treat success (even if result = null) as true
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
      [
        "staff"
      ],
      {}
    ],
  };
  return trytonApiCall(body);
}

export async function listLibraryMembers({ offset = 0, limit = 10, search = "" }: { offset?: number; limit?: number; search?: string } = {}) {
  let filters: any[] = [];
  
  if (search) {
    filters.push([
      'OR',
      ['member_id', 'ilike', `%${search}%`],
      ['library_card_no', 'ilike', `%${search}%`],
      ['name', 'ilike', `%${search}%`],
      ['email', 'ilike', `%${search}%`],
      ['phone', 'ilike', `%${search}%`],
      ['admission_no', 'ilike', `%${search}%`],
      ['member_type', 'ilike', `%${search}%`],
    ]);
  }

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.library.member.search_read',
    id: 1,
    params: [
      filters,
      offset,
      limit,
      null,
      [
        'id',
        'member_id',
        'library_card_no',
        'member_type',
        'student',
        'staff',
        'phone',
        'email',
        'admission_no',
        'name'
      ],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch library members');
    }

    const result = Array.isArray(response) ? response : response?.result || [];

    // Get total count
    const countBody = {
      jsonrpc: "2.0",
      method: "model.school.library.member.search_count",
      id: 2,
      params: [filters, {}],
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
    console.error('Fetch library members failed:', error);
    throw error;
  }
}

export async function listStaffWithRole(filters: { role?: string | number  } = {}) {
  
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.library.member.search_read',
    id: 1,
    params: [
      [],
      0,
      null,
      null,
      [
        'id',
        'member_id',
        'library_card_no',
        'member_type',
        'student',
        'staff',
        'phone',
        'email',
        'admission_no',
        'name'
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function listDisabledStaffWithRole(filters: { role?: string | number  } = {}) {
  let filteredStaff;
  if (filters.role) {
    const roleFilter = filters.role ? ['role', '=', Number(filters.role)] : [];
    filteredStaff = [roleFilter, ["is_disabled", "=", true]]
  } else {
    filteredStaff = [["is_disabled", "=", true]]
  }
  
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff.search_read',
    id: 1,
    params: [
      filteredStaff,
      0,
      null,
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
  return trytonApiCall(body);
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

  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to update staff');
  return data && typeof data.result !== "undefined" ? data.result : null;
}