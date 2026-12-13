import { trytonApiCall } from '@/lib/utils';

// Create assignment
export async function createClassTeacherAssignment({ classId, sectionId, teacherIds }: { classId: number; sectionId: number; teacherIds: number[] }) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.assign.class.teacher.create',
    id: 1,
    params: [
      [{
        class_: classId,
        section: sectionId,
        teachers: [['add', teacherIds]],
      }],
      {},
    ],
  };
  return trytonApiCall(body);
}

// Read assignment by ID
export async function readClassTeacherAssignment(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.assign.class.teacher.read',
    id: 2,
    params: [
      [id],
      ['id', 'class_', 'section', 'teachers'],
      {},
    ],
  };
  return trytonApiCall(body);
}

// Update assignment by ID
export async function updateClassTeacherAssignment(
  id: number, 
  updates: Partial<{ class_: number; section: number; teachers: number[] }>,
  originalTeacherIds: number[] = []
) {
  // Calculate teachers to add and remove
  const teachersToAdd = updates.teachers?.filter(id => !originalTeacherIds.includes(id)) ?? [];
  const teachersToRemove = originalTeacherIds.filter(id => !updates.teachers?.includes(id));

  const payload: any = { ...updates };
  payload.teachers = [
    ...(teachersToRemove.length > 0 ? [["remove", teachersToRemove]] : []),
    ...(teachersToAdd.length > 0 ? [["add", teachersToAdd]] : [])
  ];

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.assign.class.teacher.write',
    id: 3,
    params: [
      [id],
      payload,
      {},
    ],
  };
  return trytonApiCall(body);
}

// Delete assignment by ID
export async function deleteClassTeacherAssignment(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.assign.class.teacher.delete',
    id: 4,
    params: [
      [id],
      {}
    ],
  };
  return trytonApiCall(body);
}

// Fetch all class teacher assignments
export async function fetchClassTeacherAssignments(page = 1, pageSize = 10) {
  const offset = (page - 1) * pageSize;
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.assign.class.teacher.search_read',
    id: 5,
    params: [
      [],
      offset,
      pageSize,
      [["id", "desc"]],
      ['id', 'class_', 'section', 'teachers'],
      {}
    ]
  };
  return trytonApiCall(body);
}

// Keep the original function for backward compatibility
export async function fetchClassTeacherAssignmentsOriginal() {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.assign.class.teacher.search_read',
    id: 5,
    params: [
      [],
      0,
      null,
      [["id", "desc"]],
      ['id', 'class_', 'section', 'teachers'],
      {}
    ]
  };
  return trytonApiCall(body);
}

// Fetch class teacher assignments with pagination support
export async function fetchClassTeacherAssignmentsPaginated(page = 1, pageSize = 10, search?: string) {
  const offset = (page - 1) * pageSize;
  
  // Build domain filter for search
  const domain = search ? [["class_.name", "ilike", `%${search}%`]] : [];
  
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.assign.class.teacher.search_read',
    id: 6,
    params: [
      domain, // Domain filter with search
      offset,     // Offset
      pageSize,   // Limit
      [["id", "desc"]], // Order by ID descending (newest first)
      ['id', 'class_', 'section', 'teachers'],
      {}
    ]
  };

  const searchCountBody = {
    jsonrpc: '2.0',
    method: 'model.school.assign.class.teacher.search_count',
    id: 7,
    params: [
      domain, // Domain filter with search
      {}
    ]
  };

  try {
    const [data, countData] = await Promise.all([
      trytonApiCall(body),
      trytonApiCall(searchCountBody)
    ]);

    const assignments = data || [];
    const total = countData || 0;

    return {
      data: assignments,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    };
  } catch (error) {
    console.error("Error fetching class teacher assignments with pagination:", error);
    throw error;
  }
}

export async function listStaff(filters: { role?: string | number; month?: string; year?: string | number } = {}) {
  const domain = [];
  if (filters.role && filters.role !== "all") {
    domain.push(["role", "=", filters.role]);
  }
  // Note: month and year filters would typically be applied to payroll data,
  // but since we're filtering staff, we might need to join with payroll data
  // This example assumes the API can handle these filters
  if (filters.month) {
    domain.push(["payroll.month", "=", filters.month]);
  }
  if (filters.year) {
    domain.push(["payroll.year", "=", filters.year]);
  }

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff.search_read',
    id: 1,
    params: [
      domain,
      0, // offset
      null, // limit
      null, // order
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
        // 'entry_time',
        // 'exit_time',
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}