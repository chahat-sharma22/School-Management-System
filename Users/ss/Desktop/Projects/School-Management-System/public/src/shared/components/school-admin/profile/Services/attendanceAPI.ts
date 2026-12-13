import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { trytonApiCall } from '@/lib/utils';

// Define the structure of the API payload
interface ApiPayload {
  id: number;
  method: string;
  params: [
    [string, string, string | number | null][], // conditions
    number, // offset
    number, // limit
    null, // unused parameter
    string[], // fields
    Record<string, any> // context
  ];
  jsonrpc: string;
}

// Base API payload for staff attendance
const baseStaffApiPayload: ApiPayload = {
  id: 304,
  method: "model.school.staff.search_read",
  params: [
    [], // Domain will be updated based on id
    0,
    50,
    null,
    [
      "attendances.id",
      "attendances.date",
      "attendances.status",
      "attendances.entry_time",
      "attendances.exit_time",
      "attendances.source",
      "attendances.note",
      "attendances.total_present",
      "attendances.total_late",
      "attendances.total_absent",
      "attendances.total_half_day",
      "attendances.total_holiday",
      "attendances.total_half_day_second_shift"
    ],
    {}
  ],
  jsonrpc: "2.0"
};

// Base API payload for student attendance
const baseStudentApiPayload: ApiPayload = {
  id: 305,
  method: "model.school.student.search_read",
  params: [
    [], // Domain will be updated based on id
    0,
    50,
    null,
    [
      "attendance_records.id",
      "attendance_records.date",
      "attendance_records.status",
      "attendance_records.entry_time",
      "attendance_records.exit_time",
      "attendance_records.source",
      "attendance_records.note",
      "total_present",
      "total_late",
      "total_absent",
      "total_half_day",
      "total_holiday"
    ],
    {}
  ],
  jsonrpc: "2.0"
};

export type AttendanceEntry = {
  id: number;
  date: string;
  status: string;
  entryTime: string;
  exitTime: string;
  source: string;
  note: string;
  total_present: number;
  total_late: number;
  total_absent: number;
  total_half_day: number;
  total_holiday: number;
  total_half_day_second_shift?: number;
};

export const useAttendance = () => {
  const [attendanceData, setAttendanceData] = useState<AttendanceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();

  const parseDate = (dateObj: any): Date | null => {
    if (!dateObj || !dateObj.__class__ || dateObj.__class__ !== "date") return null;
    const { year, month, day } = dateObj;
    return new Date(year, month - 1, day);
  };

  const formatDate = (dateObj: any): string => {
    const date = parseDate(dateObj);
    return date ? date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    }) : "Invalid Date";
  };

  const parseTime = (timeObj: any): string => {
    if (!timeObj || timeObj.__class__ !== "time") return "Invalid Time";
    const { hour, minute } = timeObj;
    return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
  };

  // Function to get the role and ID for filtering
  const getFilterParams = (): { role: string | undefined; id: string | null } => {
    const urlRole = searchParams.get('role');
    const urlId = searchParams.get('id');
    const storedRole = localStorage.getItem('productRole')?.toLowerCase();
    
    // For Parent role, use studentId; otherwise, use studentId for student and staffId for staff
    let storedId: string | null;
    if (storedRole === 'parent') {
      storedId = localStorage.getItem('studentId') || localStorage.getItem('student');
    } else {
      storedId = storedRole === 'student' ? localStorage.getItem('studentId') : localStorage.getItem('staffId');
    }

    return {
      role: urlRole ? urlRole.toLowerCase() : storedRole,
      id: urlId || storedId || "0"
    };
  };

  // Function to construct API payload based on role and ID
  const getApiPayload = (): ApiPayload => {
    const { role, id } = getFilterParams();
    // Treat "parent" as equivalent to "student" for API purposes
    const isStudentOrParent = role === 'student' || role === 'parent';
    const payload = isStudentOrParent ? { ...baseStudentApiPayload } : { ...baseStaffApiPayload };
    payload.params[0] = id !== "0" ? [["id", "=", id]] : [];
    return payload;
  };

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      setError(null);

      const { role } = getFilterParams();
      // Treat "parent" as equivalent to "student" for API purposes
      const isStudentOrParent = role === 'student' || role === 'parent';
      const apiPayload = getApiPayload();

      const json = await trytonApiCall(apiPayload);

      if (json && json.length > 0) {
        const record = json[0];
        const attendances = isStudentOrParent
          ? record["attendance_records."] || record["attendance_records"] || []
          : record["attendances."] || record["attendances"] || [];

        if (attendances.length > 0) {
          const transformedAttendances = attendances.map((attendance: any) => {
            const status = attendance.status
              ? attendance.status.charAt(0).toUpperCase() + attendance.status.slice(1)
              : "Unknown";

            return {
              id: attendance.id,
              date: formatDate(attendance.date),
              status,
              entryTime: parseTime(attendance.entry_time),
              exitTime: parseTime(attendance.exit_time),
              source: attendance.source || "Unknown",
              note: attendance.note || "",
              total_present: isStudentOrParent ? record.total_present || 0 : attendance.total_present || 0,
              total_late: isStudentOrParent ? record.total_late || 0 : attendance.total_late || 0,
              total_absent: isStudentOrParent ? record.total_absent || 0 : attendance.total_absent || 0,
              total_half_day: isStudentOrParent ? record.total_half_day || 0 : attendance.total_half_day || 0,
              total_holiday: isStudentOrParent ? record.total_holiday || 0 : attendance.total_holiday || 0,
              total_half_day_second_shift: isStudentOrParent ? 0 : attendance.total_half_day_second_shift || 0
            };
          });
          setAttendanceData(transformedAttendances);
        } else {
          setAttendanceData([]);
        }
      } else {
        setAttendanceData([]);
      }
    } catch (err) {
      console.error("Error fetching attendance data:", err);
      setError("Failed to fetch attendance data");
      setAttendanceData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [searchParams]); // Re-fetch if searchParams change

  useEffect(() => {
  }, [attendanceData]);

  const refetch = () => fetchAttendance();

  return {
    attendanceData,
    loading,
    error,
    refetch
  };
};