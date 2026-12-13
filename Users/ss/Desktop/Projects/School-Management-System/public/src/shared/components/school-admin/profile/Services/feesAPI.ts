import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { trytonApiCall } from '@/lib/utils';

// Base API payload
const baseApiPayload = {
  id: 305,
  method: "model.school.student.fees.search_read",
  params: [
    [], // Domain will be updated based on student id
    0,
    50,
    null,
    [
      "due_date",
      "fees_type.name",
      "fees_type.fees_code",
      "payment.payment_date",
      "status",
      "amount",
      "paid",
      "discount",
      "balance",
      "fine",
      "payment.mode",
      "payment.payment_id"
    ],
    {}
  ],
  jsonrpc: "2.0"
};

export type FeeEntry = {
  id: number;
  dueDate: string;
  feesType: string;
  feesCode: string;
  paymentDate: string;
  status: string;
  amount: number;
  paid: number;
  discount: number;
  balance: number;
  fine: number;
  paymentMode: string;
  paymentId: string;
};

export const useStudentFees = () => {
  const [feeData, setFeeData] = useState<FeeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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

  // Function to get the student ID to use for filtering
  const getFilterId = (): string | null => {
    const urlId = searchParams.get('id');
    if (urlId) {
      return urlId;
    }
    return localStorage.getItem('studentId') || localStorage.getItem('student');
  };

  // Function to construct API payload based on filter ID
  const getApiPayload = () => {
    const payload = { ...baseApiPayload };
    const filterId = Number(getFilterId());
    payload.params[0] = filterId ? [["student", "=", filterId]] : [];
    return payload;
  };

  // Fetch data from API
  const fetchStudentFees = async () => {
    try {
      setLoading(true);
      setError(null);
      const payload = getApiPayload();
      const json = await trytonApiCall(payload);
      
      if (json && Array.isArray(json) && json.length > 0) {
        const transformedFees = json.map((fee: any) => {
          const dueDate = formatDate(fee.due_date);
          const feesType = fee["fees_type."]?.name || "Unknown";
          const feesCode = fee["fees_type."]?.fees_code || "Unknown";
          const paymentDate = fee["payment."] ? formatDate(fee["payment."].payment_date) : "Invalid Date";
          const status = fee.status
            ? fee.status.charAt(0).toUpperCase() + fee.status.slice(1)
            : "Unknown";
          
          return {
            id: fee.id || 0,
            dueDate,
            feesType,
            feesCode,
            paymentDate,
            status,
            amount: Number(fee.amount?.decimal || fee.amount || 0),
            paid: Number(fee.paid?.decimal || fee.paid || 0),
            discount: Number(fee.discount?.decimal || fee.discount || 0),
            balance: Number(fee.balance?.decimal || fee.balance || 0),
            fine: Number(fee.fine?.decimal || fee.fine || 0),
            paymentMode: fee["payment."]?.mode || "Unknown",
            paymentId: fee["payment."]?.payment_id || "N/A"
          };
        });
        setFeeData(transformedFees);
      } else {
        setFeeData([]);
      }
    } catch (err) {
      console.error("Error fetching fee data:", err);
      setError("Failed to fetch fee data");
      setFeeData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentFees();
  }, [searchParams]); // Re-fetch if searchParams change

  // Log feeData changes
  useEffect(() => {
  }, [feeData]);

  const refetch = () => fetchStudentFees();

  return {
    feeData,
    loading,
    error,
    refetch
  };
};