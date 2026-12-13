"use client"

import CalendarBase, { CalendarBaseEvent } from "@/components/ui/CalendarBase"
import { useEffect, useMemo, useRef, useState } from "react"
import { useAuth } from "@/lib/context/AuthContext"
import { useStudentSelection } from "@/shared/hooks/useStudentSelection"
import { getStudentMonthAttendance } from "@/lib/api/attendance"
import { getCurrentTenantId } from "@/lib/utils";

type AttendanceStatus = "Present" | "Absent" | "Late" | "Half Day" | "Holiday" | "Not Updated"

interface AttendanceRecord {
  date: string // YYYY-MM-DD
  status: AttendanceStatus
}

interface ApiAttendanceRecord {
  date: string
  day: string
  status: string 
}

const STATUS_COLOR: Record<AttendanceStatus, { bg: string; border: string }> = {
  Present: { bg: "#22c55e", border: "#22c55e" }, // green
  Absent: { bg: "#ef4444", border: "#ef4444" },  // red
  Late: { bg: "#facc15", border: "#facc15" },    // yellow
  "Half Day": { bg: "#f59e0b", border: "#f59e0b" }, // orange
  Holiday: { bg: "#9ca3af", border: "#9ca3af" }, // gray
  "Not Updated": { bg: "#6b7280", border: "#6b7280" }, // slate gray
}

// Map API status (lowercase) to component status (proper case)
const mapApiStatusToComponentStatus = (apiStatus: string): AttendanceStatus => {
  const statusMap: Record<string, AttendanceStatus> = {
    present: "Present",
    absent: "Absent",
    late: "Late",
    half_day: "Half Day",
    "half day": "Half Day",
    holiday: "Holiday",
    "not updated": "Not Updated",
    not_updated: "Not Updated",
    notupdated: "Not Updated",
  }
  return statusMap[apiStatus.toLowerCase()] || "Not Updated"
}

// Helper function to get student ID directly from localStorage (fallback)
function getStudentIdFromStorage(user?: any): number | null {
  if (typeof window === "undefined") return null;
  try {
    if (user?.user_type === "SCHOOL_STUDENT") {
      const studentId = localStorage.getItem("studentId");
      return studentId ? Number(studentId) : null;
    } else if (user?.user_type === "SCHOOL_PARENT") {
      const studentId = localStorage.getItem("student");
      return studentId ? Number(studentId) : null;
    }
    // Fallback: try both keys
    const studentId = localStorage.getItem("studentId") || localStorage.getItem("student");
    return studentId ? Number(studentId) : null;
  } catch (err) {
    console.error("Error reading student ID from localStorage:", err);
    return null;
  }
}

export default function AttendancePage() {
  const { user } = useAuth()
  // console.log("USER DATA:", user);
  const [tenantId, setTenantId] = useState<number | null>(null);

  const { studentId: studentIdFromHook } = useStudentSelection(user)
  // Use hook value or fallback to direct localStorage read
  const studentId = studentIdFromHook || getStudentIdFromStorage(user)
  const [heightPx, setHeightPx] = useState<number>(640)
  const [attendanceData, setAttendanceData] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  // Track month as a stable YYYY-MM key to avoid unnecessary changes
  const formatMonthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  const [currentMonthKey, setCurrentMonthKey] = useState<string>(formatMonthKey(new Date()))
  const lastFetchKeyRef = useRef<string | null>(null)
  const isReady = studentId !== null && tenantId !== null


    useEffect(() => {
    const tid = getCurrentTenantId();
    if (tid) {
      setTenantId(tid);
    } else {
      // Retry after a short delay if not ready
      const interval = setInterval(() => {
        const retryTid = getCurrentTenantId();
        if (retryTid) {
          setTenantId(retryTid);
          clearInterval(interval);
        }
      }, 200); // check every 200ms
      return () => clearInterval(interval);
    }
  }, []);

  useEffect(() => {
    const compute = () => {
      const viewport = typeof window !== 'undefined' ? window.innerHeight : 800
      // Reserve space for page header, paddings, and possible toolbars
      const reserved = 220
      const ideal = Math.max(520, Math.min(660, viewport - reserved))
      const next = Math.round(ideal)
      setHeightPx((prev) => (prev !== next ? next : prev))
    }
    compute()
    window.addEventListener('resize', compute)
    return () => window.removeEventListener('resize', compute)
  }, [])

  // Fetch attendance data when studentId or month key changes
  useEffect(() => {
    const fetchAttendance = async () => {
      if (!studentId) {
        setError("Student ID not found")
        setLoading(false)
        return
      }

      // const tenantId = getCurrentTenantId() ?? null;
      // console.log("Current Tenant ID:", tenantId);
      if (!tenantId) {
        setError("Tenant ID not found")
        setLoading(false)
        return
      }

      const fetchKey = `${studentId}-${tenantId}-${currentMonthKey}`
      if (lastFetchKeyRef.current === fetchKey) {
        return
      }

      setLoading(true)
      setError(null)

      try {
        // derive date range (YYYY-MM-01 to YYYY-MM-lastday) from currentMonthKey
        const [yyyy, mm] = currentMonthKey.split("-").map((v) => Number(v))
        const start = new Date(yyyy, (mm || 1) - 1, 1)
        const end = new Date(yyyy, (mm || 1), 0)
        const toIsoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

        const dateFrom = toIsoDate(start)
        const dateTo = toIsoDate(end)

        const response = await getStudentMonthAttendance(studentId, tenantId, dateFrom, dateTo)
        
        // Handle different response formats
        const apiData: ApiAttendanceRecord[] = Array.isArray(response) 
          ? response 
          : (response as any)?.result || []
        
        const mappedData: AttendanceRecord[] = apiData.map((record) => ({
          date: record.date,
          status: mapApiStatusToComponentStatus(record.status),
        }))

        setAttendanceData((prev) => {
          if (
            prev.length === mappedData.length &&
            prev[0]?.date === mappedData[0]?.date &&
            prev[prev.length - 1]?.date === mappedData[mappedData.length - 1]?.date
          ) {
            return prev
          }
          return mappedData
        })
        lastFetchKeyRef.current = fetchKey
      } catch (err: any) {
        console.error("Error fetching attendance:", err)
        setError(err?.message || "Failed to fetch attendance data")
        setAttendanceData([])
      } finally {
        setLoading(false)
      }
    }

    fetchAttendance()
  }, [studentId, currentMonthKey, tenantId])

  const events: CalendarBaseEvent[] = useMemo(() => {
    return attendanceData.map((record, idx) => {
      const color = STATUS_COLOR[record.status]
      return {
        id: `${record.date}-${idx}`,
        title: record.status,
        start: record.date,
        backgroundColor: color.bg,
        borderColor: color.border,
        classNames: ["event-bar"],
      }
    })
  }, [attendanceData])

  const handleDatesSet = (arg: any) => {
    // FullCalendar fires this event when dates are set/changed
    if (arg?.view?.currentStart) {
      const nextKey = formatMonthKey(new Date(arg.view.currentStart))
      setCurrentMonthKey((prev) => (prev !== nextKey ? nextKey : prev))
    }
  }

  if (!isReady) {
    return (
      <div className="w-full h-full">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="px-4 sm:px-6 pt-4 sm:pt-6 pb-2">
            <h2 className="text-lg font-semibold text-gray-800">Attendance</h2>
          </div>
          <div className="p-6 text-center text-red-600">
            Student ID not found. Please contact administrator.
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full h-full">
      <div className="bg-white rounded-lg shadow-sm">
        <div className="px-4 sm:px-6 pt-4 sm:pt-6 pb-2">
          <h2 className="text-lg font-semibold text-gray-800">Attendance</h2>
        </div>
        {error ? (
          <div className="p-6 text-center text-red-600">{error}</div>
        ) : (
          <div className="relative">
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/40 z-10">
                <span className="text-gray-600">Loading attendance...</span>
              </div>
            )}
            <CalendarBase 
              events={events} 
              heightPx={heightPx}
              onDatesSet={handleDatesSet}
            />
          </div>
        )}
      </div>
    </div>
  )
}


