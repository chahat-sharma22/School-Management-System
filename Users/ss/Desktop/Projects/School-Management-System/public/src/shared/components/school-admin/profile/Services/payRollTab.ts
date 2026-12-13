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
    null,
    null,
    [
      "id",
      "first_name",
      "last_name",
      "address",
      "phone",
      "email",
      "staff_id",
      "department.name",
      "designation.name",
      "payrolls.id",
      "payrolls.number",
      "payrolls.payment_date",
      "payrolls.month",
      "payrolls.year",
      "payrolls.status",
      "payrolls.payment_mode",
      "payrolls.basic_salary",
      "payrolls.gross_salary",
      "payrolls.net_salary",
      "payrolls.tax",
      "total_net_paid",
      "total_gross_salary",
      "total_earnings",
      "total_deductions",
      "payrolls.earnings.description",
      "payrolls.earnings.amount",
      "payrolls.deductions.description",
      "payrolls.deductions.amount"
    ],
    {}
  ],
  jsonrpc: "2.0"
};

export type EarningsEntry = {
  description: string;
  amount: number;
};

export type DeductionsEntry = {
  description: string;
  amount: number;
};

export type PayrollEntry = {
  id: number;
  name: string;
  staffId: string;
  number: string;
  address: string;
  phone: string;
  email: string;
  department: string;
  designation: string;
  paymentDate: string;
  month: string;
  year: string;
  status: string;
  paymentMode: string;
  basicSalary: number;
  grossSalary: number;
  netSalary: number;
  tax: number;
  totalNetPaid: number;
  totalGrossSalary: number;
  totalEarnings: number;
  totalDeductions: number;
  earnings: EarningsEntry[];
  deductions: DeductionsEntry[];
};

export const useStaffPayrolls = () => {
  const [payrollData, setPayrollData] = useState<PayrollEntry[]>([]);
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

  // Helper function to parse Decimal to number
  const parseDecimal = (decObj: any): number => {
    if (decObj && decObj.__class__ === "Decimal" && decObj.decimal) {
      return parseFloat(decObj.decimal);
    }
    return 0;
  };

  // Helper function to capitalize string
  const capitalize = (str: string): string => {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : "Unknown";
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
  const fetchStaffPayrolls = async () => {
    try {
      setLoading(true);
      setError(null);
      const payload = getApiPayload();
      const json = await trytonApiCall(payload);
      if (json && json.length > 0) {
        const staff = json[0];
        const payrolls = staff["payrolls."] || [];
        const name = `${staff.first_name || ''} ${staff.last_name || ''}`.trim();
        const staffId = staff.staff_id || '';
        const department = staff["department."]?.name || '';
        const designation = staff["designation."]?.name || '';
        const address = staff.address || '';
        const phone = staff.phone || 'N/A';
        const email = staff.email || "N/A";
        const totalNetPaid = parseDecimal(staff.total_net_paid);
        const totalGrossSalary = parseDecimal(staff.total_gross_salary);
        const totalEarnings = parseDecimal(staff.total_earnings);
        const totalDeductions = parseDecimal(staff.total_deductions);
        if (payrolls.length > 0) {
          const transformedPayrolls = payrolls.map((payroll: any) => {
            return {
              id: payroll.id,
              number: payroll.number || "Unknown",
              paymentDate: formatDate(payroll.payment_date),
              month: payroll.month || "Unknown",
              year: payroll.year || "Unknown",
              status: capitalize(payroll.status || ""),
              paymentMode: payroll.payment_mode || "Unknown",
              basicSalary: parseDecimal(payroll.basic_salary),
              grossSalary: parseDecimal(payroll.gross_salary),
              netSalary: parseDecimal(payroll.net_salary),
              tax: parseDecimal(payroll.tax),
              totalNetPaid,
              totalGrossSalary,
              totalEarnings,
              totalDeductions,
              name,
              staffId,
              department,
              designation,
              address,
              phone,
              email,
              earnings: (payroll["earnings."] || []).map((earning: any) => ({
                description: earning.description || "Unknown",
                amount: parseDecimal(earning.amount)
              })),
              deductions: (payroll["deductions."] || []).map((deduction: any) => ({
                description: deduction.description || "Unknown",
                amount: parseDecimal(deduction.amount)
              }))
            };
          });
          setPayrollData(transformedPayrolls);
        } else {
          setPayrollData([]);
        }
      } else {
        setPayrollData([]);
      }
    } catch (err) {
      console.error("Error fetching payroll data:", err);
      setError("Failed to fetch payroll data");
      setPayrollData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffPayrolls();
  }, [searchParams]); // Re-fetch if searchParams change

  // Log payrollData changes
  useEffect(() => {
  }, [payrollData]);

  const refetch = () => fetchStaffPayrolls();

  return {
    payrollData,
    loading,
    error,
    refetch
  };
};