// hooks/useStaffLeaves.ts
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { trytonApiCall } from '@/lib/utils';

// Base API payload
const baseApiPayload = {
  id: 304,
  method: "model.school.staff.search_read",
  params: [
    [], // Domain will be updated based on id
    0,
    50,
    null,
    [
      "id",
      "first_name",
      "last_name",
      "staff_id",
      "maternity_leave",
      "sick_leave",
      "casual_leave",
      "medical_leave",
      "leaves.id",
      "leaves.apply_date",
      "leaves.leave_type.name",
      "leaves.leave_from",
      "leaves.leave_to",
      "leaves.days",
      "leaves.reason",
      "leaves.note",
      "leaves.status",
      "leaves.created_by",
      "leaves.attachment_url",
      "leaves.attachment_filename",
      "leaves.document_upload_filename",
      "leaves.medical_leave_used",
      "leaves.medical_leave_available",
      "leaves.casual_leave_used",
      "leaves.casual_leave_available",
      "leaves.maternity_leave_used",
      "leaves.maternity_leave_available"
    ],
    {}
  ],
  jsonrpc: "2.0"
};

export type LeaveEntry = {
  id: number;
  leaveType: string;
  leaveDate: string;
  days: number;
  applyDate: string;
  status: string;
  name: string;
  staffId: number;
  reason: string;
  note: string;
  medical_leave: number;
  casual_leave: number;
  maternity_leave: number;
};

export type Balances = {
  medical: { used: number; available: number };
  casual: { used: number; available: number };
  maternity: { used: number; available: number };
};

export const useStaffLeaves = () => {
  const [leaveData, setLeaveData] = useState<LeaveEntry[]>([]);
  const [balances, setBalances] = useState<Balances>({
    medical: { used: 0, available: 0 },
    casual: { used: 0, available: 0 },
    maternity: { used: 0, available: 0 }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [medicalLeaveTotal, setMedicalLeaveTotal] = useState(0);
  const [casualLeaveTotal, setCasualLeaveTotal] = useState(0);
  const [maternityLeaveTotal, setMaternityLeaveTotal] = useState(0);
  const searchParams = useSearchParams();

  // Helper function to parse date object
  const parseDate = (dateObj: any): Date | null => {
    if (!dateObj || !dateObj.__class__ || dateObj.__class__ !== "date") return null;
    const { year, month, day } = dateObj;
    return new Date(year, month - 1, day); // month is 1-based
  };

  // Helper function to format date
  const formatDate = (dateObj: any): string => {
    const date = parseDate(dateObj);
    return date ? date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    }) : "Invalid Date";
  };

  // Helper function to calculate days gap (inclusive)
  const calculateDaysGap = (fromDateObj: any, toDateObj: any): number => {
    const fromDate = parseDate(fromDateObj);
    const toDate = parseDate(toDateObj);
    if (!fromDate || !toDate) return 0;
    const diffTime = toDate.getTime() - fromDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 3600 * 24));
    return diffDays + 1; // Inclusive count
  };

  // Function to get the ID to use for filtering
  const getFilterId = (): string | null => {
    const urlId = searchParams.get('id');
    if (urlId) {
      return urlId;
    }
    return localStorage.getItem('staffId');
  };

  // Function to construct API payload based on filter ID
  const getApiPayload = () => {
    const payload = { ...baseApiPayload };
    const filterId = getFilterId();
    payload.params[0] = filterId ? [["id", "=", filterId]] : [];
    return payload;
  };

  // Fetch data from API
  const fetchStaffLeaves = async () => {
    try {
      setLoading(true);
      setError(null);
      const payload = getApiPayload();
      const json = await trytonApiCall(payload);
      if (json && json.length > 0) {
        const staff = json[0];
        const medical_leave = staff.medical_leave || 0;
        const casual_leave = staff.casual_leave || 0;
        const maternity_leave = staff.maternity_leave || 0;

        // Set the new states for totals
        setMedicalLeaveTotal(medical_leave);
        setCasualLeaveTotal(casual_leave);
        setMaternityLeaveTotal(maternity_leave);

        const leaves = staff["leaves."] || [];
        if (leaves.length > 0) {
          // Aggregate balances across all leaves
          const totalUsed = {
            medical: leaves.reduce((sum: any, leave: any) => sum + (leave.medical_leave_used || 0), 0),
            casual: leaves.reduce((sum: any, leave: any) => sum + (leave.casual_leave_used || 0), 0),
            maternity: leaves.reduce((sum: any, leave: any) => sum + (leave.maternity_leave_used || 0), 0),
          };
          const firstLeave = leaves[0];
          const newBalances: Balances = {
            medical: {
              used: totalUsed.medical,
              available: firstLeave.medical_leave_available || 0
            },
            casual: {
              used: totalUsed.casual,
              available: firstLeave.casual_leave_available || 0
            },
            maternity: {
              used: totalUsed.maternity,
              available: firstLeave.maternity_leave_available || 0
            }
          };
          setBalances(newBalances);

          // Extract staff details once
          const name = `${staff.first_name || ''} ${staff.last_name || ''}`.trim() || 'Unknown';
          const staffId = staff.staff_id || 0;

          const transformedLeaves = leaves.map((leave: any) => {
            const leaveType = leave.leave_type?.name || leave["leave_type."]?.name || "Unknown";
            const leaveDate = `${formatDate(leave.leave_from)} - ${formatDate(leave.leave_to)}`;
            const days = Number(leave.days?.decimal || calculateDaysGap(leave.leave_from, leave.leave_to));
            const applyDate = formatDate(leave.apply_date);
            const reason = leave.reason;
            const note = leave.note;
            const status = leave.status
              ? leave.status.charAt(0).toUpperCase() + leave.status.slice(1)
              : "Unknown";

            return {
              id: leave.id,
              leaveType,
              leaveDate,
              days,
              applyDate,
              status,
              name,
              staffId,
              reason,
              note,
              medical_leave: medical_leave,
              casual_leave: casual_leave,
              maternity_leave: maternity_leave
            };
          });
          setLeaveData(transformedLeaves);
        } else {
          setLeaveData([]);
        }
      } else {
        setLeaveData([]);
      }
    } catch (err) {
      console.error("Error fetching leave data:", err);
      setError("Failed to fetch leave data");
      setLeaveData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffLeaves();
  }, [searchParams]); // Re-fetch if searchParams change

  // Log leaveData changes
  useEffect(() => {
  }, [leaveData]);

  // Log balances changes
  useEffect(() => {
  }, [balances]);

  const refetch = () => fetchStaffLeaves();

  return {
    leaveData,
    balances,
    loading,
    error,
    refetch,
    medicalLeaveTotal,
    casualLeaveTotal,
    maternityLeaveTotal
  };
};