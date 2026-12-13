import { trytonApiCall } from '@/lib/utils';

export async function fetchStudentAttendance({ classId, sectionId, date }: { classId: number; sectionId: number; date: string }) {
  const selectedSessionId = localStorage.getItem("selectedSessionId");
  const currentSessionId = localStorage.getItem("currentSessionId");
  const tenantId = Number(localStorage.getItem("tenantIDs"));
  let sessionId = Number(selectedSessionId) || Number(currentSessionId);
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.get_with_attendance",
    id: 1,
    params: [
      tenantId,
      classId,
      sectionId,
      date,
      sessionId,
      {},
    ],
  };
  const response = await trytonApiCall(body);
  return response;
}

export async function getStudentAttendanceByIds(ids: number[], fields: string[] = [
  "id",
  "student",
  "student.first_name",
  "student.last_name",
  "student.admission_no",
  "student.roll_number",
  "class_.name",
  "section.name",
  "date",
  "status",
  "entry_time",
  "exit_time",
  "note",
  "source",
]) {
  if (!ids || ids.length === 0) return [];
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.attendance.read",
    id: 2,
    params: [
      ids,
      fields,
      {}
    ],
  };
  const response = await trytonApiCall(body);
  return response;
}

export async function createStudentAttendance(createData: {
  student: number;
  date: string;
  status: string;
  source: string;
  entryTime: string;
  exitTime: string;
  note: string;
}[]) {
  if (!createData || createData.length === 0) {
    return [];
  }

  const formattedData = createData.map(({ student, date, status, source, entryTime, exitTime, note }) => {
    if (!student || !date) {
      console.error("Missing required fields for create:", { student, date });
      throw new Error(`Missing required fields for student ${student}`);
    }

    const parseTimeToSeconds = (time: string): string => {
      if (!time || !/^\d{2}:\d{2}$/.test(time)) return "00:00:00";
      const [hour, minute] = time.split(':').map(Number);
      if (isNaN(hour) || isNaN(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
        console.error("Invalid time format:", time);
        return "00:00:00";
      }
      return `${time}:00`;
    };

    return {
      student,
      date,
      status: status.toLowerCase() === 'half day' || status.toLowerCase() === 'half day' ? 'half day' : (status.toLowerCase() || 'present'),
      source: source || 'manual',
      entry_time: parseTimeToSeconds(entryTime),
      exit_time: parseTimeToSeconds(exitTime),
      note: note || '',
    };
  });

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.student.attendance.create',
    id: 1,
    params: [formattedData, {}],
  };

  try {
    const response = await trytonApiCall(body);
    return response;
  } catch (err: any) {
    console.error("Create API error:", err);
    throw new Error(`Create API failed: ${err.message || 'Unknown error'}`);
  }
}

// export async function updateStudentAttendanceStatus(
//   updates: {
//     student: number;
//     date: string;
//     status: string;
//     source: string;
//     entryTime: string;
//     exitTime: string;
//     note: string;
//     attendanceId?: number | null;
//   }[]
// ) {
//   if (!updates || updates.length === 0) return [];

//   const updatesWithId = updates.filter((u) => u.attendanceId);
//   const toCreate = updates.filter((u) => !u.attendanceId);

//   const validateTime = (time: string): string | null => {
//     if (!time || !/^\d{2}:\d{2}$/.test(time)) return null;
//     const [hour, minute] = time.split(":").map(Number);
//     if (isNaN(hour) || isNaN(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59)
//       return null;
//     return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
//   };

//   let results: any[] = [];

//   // ✅ Batch update all existing attendance records at once
//   if (updatesWithId.length > 0) {
//     const ids = updatesWithId.map((u) => u.attendanceId).filter(Boolean);
//     const vals = updatesWithId.map((u) => ({
//       status: u.status.toLowerCase().replace(/_/g, " "),
//       source: u.source || "manual",
//       entry_time: validateTime(u.entryTime),
//       exit_time: validateTime(u.exitTime),
//       note: u.note || "",
//     }));

//     // Tryton `write` only accepts same vals for all IDs — 
//     // so we must do one-by-one if values differ
//     // 👉 If your backend supports batch updates with differing vals, keep below
//     if (vals.length === 1) {
//       const body = {
//         jsonrpc: "2.0",
//         method: "model.school.student.attendance.write",
//         id: Math.floor(Math.random() * 1000) + 1,
//         params: [ids, vals[0], {}],
//       };
//       results.push(await trytonApiCall(body));
//     } else {
//       // fallback: multiple calls (only if backend doesn’t support bulk write with varying vals)
//       results = await Promise.all(
//         updatesWithId.map(async (u) => {
//           const body = {
//             jsonrpc: "2.0",
//             method: "model.school.student.attendance.write",
//             id: Math.floor(Math.random() * 1000) + 1,
//             params: [[u.attendanceId], {
//               status: u.status.toLowerCase().replace(/_/g, " "),
//               source: u.source || "manual",
//               entry_time: validateTime(u.entryTime),
//               exit_time: validateTime(u.exitTime),
//               note: u.note || "",
//             }, {}],
//           };
//           return await trytonApiCall(body);
//         })
//       );
//     }
//   }

//   // ✅ Batch create all new records in one go
//   if (toCreate.length > 0) {
//     const createResponse = await createStudentAttendance(toCreate);
//     results.push(createResponse);
//   }

//   return results.filter((res) => res !== null);
// }

// export async function batchUpdateStudentAttendance(
//   updates: {
//     attendanceId?: number|null;
//     status?: string;
//     source?: string;
//     entryTime?: string;
//     exitTime?: string;
//     note?: string;
//   }[]
// ) {
//   if (!updates || updates.length === 0) {
//     console.warn("No updates provided for batch update");
//     return [];
//   }

//   // Prepare payload format: [[id, {fields}], [id, {fields}], ...]
//   const formattedUpdates = updates.map((u) => {
//     const fields: any = {};

//     if (u.status)
//       fields.status = u.status.toLowerCase().replace(/_/g, " ");
//     if (u.source)
//       fields.source = u.source;
//     if (u.entryTime)
//       fields.entry_time = /^\d{2}:\d{2}$/.test(u.entryTime)
//         ? `${u.entryTime}:00`
//         : u.entryTime;
//     if (u.exitTime)
//       fields.exit_time = /^\d{2}:\d{2}$/.test(u.exitTime)
//         ? `${u.exitTime}:00`
//         : u.exitTime;
//     if (u.note)
//       fields.note = u.note;

//     return [u.attendanceId, fields];
//   });

//   const body = {
//     jsonrpc: "2.0",
//     method: "model.school.student.attendance.batch_update_student_attendance",
//     id: Math.floor(Math.random() * 1000) + 1,
//     params: [formattedUpdates, {}],
//   };

//   try {
//     const response = await trytonApiCall(body);
//     return response;
//   } catch (err: any) {
//     console.error("Batch update API error:", err);
//     throw new Error(`Batch update failed: ${err.message || "Unknown error"}`);
//   }
// }

export async function saveStudentAttendanceBulk(
  updates: {
    attendanceId?: number | null;
    student: number;
    date: string;
    status: string;
    source: string;
    entryTime: string;
    exitTime: string;
    note: string;
  }[]
) {
  if (!updates || updates.length === 0) return [];

  // Split into two lists
  const toUpdate = updates.filter(u => u.attendanceId !== null && u.attendanceId !== undefined);
  const toCreate = updates.filter(u => !u.attendanceId);

  const results: any[] = [];

  // Prepare and execute batch update (for existing records)
  if (toUpdate.length > 0) {
    const batchPayload = toUpdate.map(u => {
      const vals: any = {};
      if (u.status) vals.status = u.status.toLowerCase().replace(/_/g, " ");
      if (u.source && u.source !== "manual") vals.source = u.source;
      if (u.entryTime) vals.entry_time = u.entryTime;
      if (u.exitTime) vals.exit_time = u.exitTime;
      if (u.note) vals.note = u.note;

      return [u.attendanceId as number, vals];
    });

    const body = {
      jsonrpc: "2.0",
      method: "model.school.student.attendance.batch_update_student_attendance",
      id: Math.floor(Math.random() * 1000) + 1,
      params: [batchPayload, {}],
    };

    try {
      const response = await trytonApiCall(body);
      results.push(response);
    } catch (err: any) {
      console.error("Batch update failed:", err);
      throw new Error(`Batch update failed: ${err.message || "Unknown error"}`);
    }
  }

  //  Prepare and execute create request (for new records)
  if (toCreate.length > 0) {
    try {
      const createResponse = await createStudentAttendance(toCreate);
      results.push(createResponse);
    } catch (err: any) {
      console.error("Create request failed:", err);
      throw new Error(`Create request failed: ${err.message || "Unknown error"}`);
    }
  }

  return results;
}


export async function deleteStudentAttendance(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.attendance.delete",
    id: 1,
    params: [
      [id],
      {}
    ]
  };
  const response = await trytonApiCall(body);
  return response;
}

export async function getStudentMonthAttendance(
  studentId: number,
  tenantId: number,
  dateFrom?: string,
  dateTo?: string
) {
  // If date range not provided, default to the current month's start/end
  let from = dateFrom;
  let to = dateTo;

  if (!from || !to) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const toIsoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    from = from || toIsoDate(start);
    to = to || toIsoDate(end);
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.attendance.get_student_month_attendance",
    id: 1,
    params: [
      studentId,
      tenantId,
      from,
      to,
      {}
    ],
  };
  const response = await trytonApiCall(body);
  return response;
}

// --- Student Leave APIs (unchanged, kept for reference) ---

export async function fetchStudentLeaveRequests({
  classId,
  sectionId,
  status,
  offset = 0,
  limit = 10,
}: {
  classId: number;
  sectionId: number;
  status?: string;
  offset?: number;
  limit?: number;
}) {
  // Validate inputs
  if (!Number.isInteger(classId) || classId <= 0) {
    throw new Error('Invalid classId: Must be a positive integer');
  }
  if (!Number.isInteger(sectionId) || sectionId <= 0) {
    throw new Error('Invalid sectionId: Must be a positive integer');
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error('Invalid offset: Must be a non-negative integer');
  }
  if (!Number.isInteger(limit) || limit <= 0) {
    throw new Error('Invalid limit: Must be a positive integer');
  }

  const domain = [['student.class_', '=', classId], ['student.section', '=', sectionId]];
  if (status) domain.push(['status', '=', status]);

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.student.leave.search_read',
    id: 101,
    params: [domain, { fields: ['id'], offset, limit }],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      console.error('Fetch student leave requests error:', response.error);
      throw new Error(response.error.message || 'Failed to fetch leave requests');
    }

    const result = Array.isArray(response) ? response : response?.result || [];

    // Attempt to fetch total count
    let count;
    try {
      const countBody = {
        jsonrpc: '2.0',
        method: 'model.school.student.leave.search_count',
        id: 102,
        params: [domain, {}],
      };
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
    } catch (countError: any) {
      count = result.length; // Fallback to client-side count
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error('Fetch student leave requests failed:', error);
    throw new Error(`Failed to fetch leave requests: ${error.message || 'Unknown error'}`);
  }
}

export async function getStudentLeaveRequestsByIds(ids: number[], fields: string[] = [
  "id",
  "class_.name",
  "section.name",
  "student.first_name",
  "student.last_name",
  "apply_date",
  "from_date",
  "to_date",
  "reason",
  "status",
  "approved_by.name",
  "document_filename",
  "document",
  "attachment_filename",
  "attachment_url"

]) {
  if (!ids || ids.length === 0) return [];
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.leave.read",
    id: 102,
    params: [
      ids,
      fields,
      {}
    ],
  };
  const response = await trytonApiCall(body);
  return response;
}

export async function updateStudentLeaveStatus(updates: { id: number, status: string }[]) {
  if (!updates || updates.length === 0) return [];
  const results = await Promise.all(updates.map(async ({ id, status }) => {
    const body = {
      jsonrpc: "2.0",
      method: "model.school.student.leave.write",
      id,
      params: [
        [id],
        { status },
        {}
      ],
    };
    const response = await trytonApiCall(body);
    return response;
  }));
  return results;
}

export async function createStudentLeaveRequest(data: any) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.leave.create",
    id: 1,
    params: [
      [data],
      {}
    ]
  };
  const response = await trytonApiCall(body);
  return response;
}

export async function deleteStudentLeaveRequest(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.leave.delete",
    id: 1,
    params: [
      [id],
      {}
    ]
  };
  const response = await trytonApiCall(body);
  return response;
}

export async function fetchAllStudentLeaveRequests({
  offset = 0,
  limit = 10,
}: {
  offset?: number;
  limit?: number;
} = {}) {
  // Validate inputs
  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error('Invalid offset: Must be a non-negative integer');
  }
  if (!Number.isInteger(limit) || limit <= 0) {
    throw new Error('Invalid limit: Must be a positive integer');
  }

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.student.leave.search_read',
    id: 201,
    params: [[], { fields: ['id'], offset, limit }],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch all leave requests');
    }

    const result = Array.isArray(response) ? response : response?.result || [];

    // Attempt to fetch total count
    let count;
    try {
      const countBody = {
        jsonrpc: '2.0',
        method: 'model.school.student.leave.search_count',
        id: 202,
        params: [[], {}],
      };
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
    } catch (countError: any) {
      count = result.length; // Fallback to client-side count
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error('Fetch all student leave requests failed:', error);
    throw new Error(`Failed to fetch all leave requests: ${error.message || 'Unknown error'}`);
  }
}

export async function updateStudentLeaveRequest(id: number, data: any) {
  const userId = Number(localStorage.getItem("userId")) || 1;
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.leave.write",
    id,
    params: [
      [id],
      {
        ...data,
        approved_by: userId,
      },
      {}
    ],
  };
  const response = await trytonApiCall(body);
  return response;
}


