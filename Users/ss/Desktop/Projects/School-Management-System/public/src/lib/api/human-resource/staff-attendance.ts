import { trytonApiCall } from '@/lib/utils';

export async function createStaffAttendance(data: {
  staff: number;
  date: string;
  status: string;
  note?: string;
  source?: string;
}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.attendance.create",
    id: 1,
    params: [
      [
        {
          staff: data.staff,     // staff record ID (integer)
          date: data.date,       // e.g., "2025-11-06"
          status: data.status,   // e.g., "present", "absent"
          note: data.note || "", // optional note
          source: data.source || "manual", // default to manual
        },
      ],
      {},
    ],
  };

  return trytonApiCall(body);
}

export async function createBatchStaffAttendance(records: Array<{
  staff: number;
  date: string;
  status: string;
  note?: string;
  source?: string;
  entry_time?: string | null;
  exit_time?: string | null;
  session?: number | null;
  tenant?: number | null;
}>) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.attendance.create",
    id: 1,
    params: [
      records.map(record => ({
        staff: record.staff,
        date: record.date,
        status: record.status,
        note: record.note || "",
        source: record.source || "manual",
        entry_time: record.entry_time ?? null, // Send null if empty/undefined
        exit_time: record.exit_time ?? null, // Send null if empty/undefined
        session: record.session ?? null,
        tenant: record.tenant ?? null,
      })),
      {},
    ],
  };

  return trytonApiCall(body);
}


export async function listStaffAttendance(body: Record<string, any>) {
  return trytonApiCall(body);
}

export async function readStaffAttendance(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff_attendance.read',
    id: 1,
    params: [
      [id],
      ['id', 'name', 'date', 'status', 'tenant'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateStaffAttendance(attendanceId: number, updates: Record<string, unknown>) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.attendance.write",
    id: 1,
    params: [
      [attendanceId], // must be a valid attendance record ID
      {
        ...updates,
      },
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateBatchStaffAttendance(updates: Array<[number, Record<string, unknown>]>) {
  // updates is an array of [attendance_id, updates] pairs
  // Example: [[213, {"note": "updated note"}], [214, {"status": "present"}]]
  const body = {
    jsonrpc: "2.0",
    method: "model.school.attendance.batch_update_attendance",
    id: 1,
    params: [
      updates,
      {},
    ],
  };
  return trytonApiCall(body);
}


export async function deleteStaffAttendance(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff_attendance.delete',
    id: 1,
    params: [
      [id],
      { tenant: 1 },
    ],
  };
  return trytonApiCall(body);
}