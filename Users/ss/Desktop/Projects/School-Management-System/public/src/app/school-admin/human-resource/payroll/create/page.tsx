"use client";
import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { toast } from "react-hot-toast";
import { trytonApiCall } from "@/lib/utils";
import Toast from "@/components/ui/Toast";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { useTranslation } from "react-i18next";

// Define types for API responses
interface Staff {
  staff_id?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  email?: string;
  role?: string;
  department?: string;
  designation?: string;
  epf_no?: string;
  basic_salary?: { decimal?: string } | number;
}

interface AttendanceRecord {
  month: string;
  P: number;
  L: number;
  A: number;
  F: number;
  H: number;
  SH: number;
}

interface PayrollSummary {
  basicSalary: number;
  totalEarnings: number;
  totalDeductions: number;
  grossSalary: number;
  tax: number;
  netSalary: number;
}

interface EarningsDeductions {
  type: string;
  amount: number;
}

export default function CreatePayrollPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useTranslation();
  const staffId = searchParams.get("staffId") || "";
  const month = searchParams.get("month") || "";
  const year = searchParams.get("year") || "";
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const [personalDetails, setPersonalDetails] = useState({
    name: "",
    staffId: "",
    phone: "",
    email: "",
    role: "",
    department: "",
    designation: "",
    epfNo: "",
  });
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [earnings, setEarnings] = useState<EarningsDeductions[]>([
    { type: "", amount: 0 },
  ]);
  const [deductions, setDeductions] = useState<EarningsDeductions[]>([
    { type: "", amount: 0 },
  ]);
  const [payrollSummary, setPayrollSummary] = useState<PayrollSummary>({
    basicSalary: 0,
    totalEarnings: 0,
    totalDeductions: 0,
    grossSalary: 0,
    tax: 0,
    netSalary: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPersonalDetails = async () => {
      if (!staffId || isNaN(parseInt(staffId, 10))) {
        setError(t('humanResource.payrollCreate.errors.invalidStaffId'));
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const response = await trytonApiCall({
          jsonrpc: "2.0",
          method: "model.school.staff.read",
          id: 1,
          params: [
            [parseInt(staffId, 10)],
            [
              "staff_id",
              "first_name",
              "last_name",
              "phone",
              "email",
              "role",
              "department",
              "designation",
              "epf_no",
              "basic_salary",
            ],
            {},
          ],
        });
        console.log("Staff API Response:", response);
        const staff = response[0] || {};
        const basicSalary = staff.basic_salary?.decimal
          ? parseFloat(staff.basic_salary.decimal)
          : typeof staff.basic_salary === "number"
          ? staff.basic_salary
          : 0;
        setPersonalDetails({
          name: `${staff.first_name || ""} ${staff.last_name || ""}`.trim(),
          staffId: staff.staff_id || "",
          phone: staff.phone || "",
          email: staff.email || "",
          role: staff.role || "",
          department: staff.department || "",
          designation: staff.designation || "",
          epfNo: staff.epf_no || "",
        });
        setPayrollSummary((prev) => ({ ...prev, basicSalary }));
        console.log("Parsed Personal Details:", personalDetails);
        console.log("Parsed Basic Salary:", basicSalary);
      } catch (e: any) {
        setError(e.message || t('humanResource.payrollCreate.errors.fetchPersonalFailed'));
      } finally {
        setLoading(false);
      }
    };

    const fetchAttendance = async () => {
      if (!staffId || isNaN(parseInt(staffId, 10))) {
        setError(t('humanResource.payrollCreate.errors.invalidStaffId'));
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const response = await trytonApiCall({
          jsonrpc: "2.0",
          method: "model.school.attendance.get_staff_attendance_count",
          params: [staffId, {}],
          id: 1,
        });
        console.log("Attendance API Response:", response);
        setAttendance(response || []);
      } catch (e: any) {
        setError(e.message || t('humanResource.payrollCreate.errors.fetchAttendanceFailed'));
      } finally {
        setLoading(false);
      }
    };

    fetchPersonalDetails();
    fetchAttendance();
  }, [staffId]);

  const handleEarningsChange = (
    index: number,
    field: keyof EarningsDeductions,
    value: string
  ) => {
    const newEarnings = [...earnings];
    if (field === "amount") {
      newEarnings[index][field] = Number(value) || 0;
    } else {
      newEarnings[index][field] = value;
    }
    setEarnings(newEarnings);
  };

  const addEarningsRow = () => {
    setEarnings([...earnings, { type: "", amount: 0 }]);
  };

  const handleDeductionsChange = (
    index: number,
    field: keyof EarningsDeductions,
    value: string
  ) => {
    const newDeductions = [...deductions];
    if (field === "amount") {
      newDeductions[index][field] = Number(value) || 0;
    } else {
      newDeductions[index][field] = value;
    }
    setDeductions(newDeductions);
  };

  const addDeductionsRow = () => {
    setDeductions([...deductions, { type: "", amount: 0 }]);
  };

  const handleSummaryChange = (field: keyof PayrollSummary, value: string) => {
    setPayrollSummary({ ...payrollSummary, [field]: Number(value) || 0 });
  };

  const handleCalculate = () => {
    const totalEarnings = earnings.reduce((sum, e) => sum + (e.amount || 0), 0);
    const totalDeductions = deductions.reduce(
      (sum, d) => sum + (d.amount || 0),
      0
    );
    const grossSalary =
      payrollSummary.basicSalary + totalEarnings - totalDeductions;
    const netSalary = grossSalary - payrollSummary.tax;

    setPayrollSummary({
      ...payrollSummary,
      totalEarnings,
      totalDeductions,
      grossSalary,
      netSalary,
    });
  };

  const handleSave = async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = {
        jsonrpc: "2.0",
        method: "model.school.staff.payroll.create",
        id: 1,
        params: [
          [
            {
              payment_date: new Date().toISOString().split("T")[0],
              staff: parseInt(staffId, 10),
              department: personalDetails.department || 1,
              designation: personalDetails.designation || 1,
              payment_mode: "Bank Transfer",
              basic_salary: payrollSummary.basicSalary,
              gross_salary: payrollSummary.grossSalary,
              tax: payrollSummary.tax,
              net_salary: payrollSummary.netSalary,
              earnings: [
                [
                  "create",
                  earnings.map((e) => ({
                    description: e.type,
                    amount: e.amount,
                  })),
                ],
              ],
              deductions: [
                [
                  "create",
                  deductions.map((d) => ({
                    description: d.type,
                    amount: d.amount,
                  })),
                ],
              ],
            },
          ],
          {},
        ],
      };
      await trytonApiCall(payload);

      toast.custom((toastItem) => (
        <Toast
          type="success"
          message={t('humanResource.payrollCreate.toast.created')}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
      router.push(
        `/school-admin/human-resource/payroll?staffId=${staffId}&month=${month}&year=${year}`
      );
    } catch (e: any) {
      setError(e.message || t('humanResource.payrollCreate.errors.saveFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack gap={6} className="p-6 bg-white shadow-lg rounded-lg">
      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Details */}
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
          <h3 className="text-lg font-medium text-gray-700 mb-4">
            {t('humanResource.payrollCreate.sections.personalDetails')}
          </h3>
          <div className="flex items-start gap-4">
            <img
              src="https://via.placeholder.com/80"
              alt="Profile"
              className="w-20 h-20 rounded-full border-2 border-gray-300"
            />
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-gray-600">
                  <strong>{t('humanResource.payrollCreate.labels.name')}:</strong> {personalDetails.name}
                </p>
                <p className="text-gray-600">
                  <strong>{t('humanResource.payrollCreate.labels.staffId')}:</strong> {personalDetails.staffId}
                </p>
                <p className="text-gray-600">
                  <strong>{t('humanResource.payrollCreate.labels.phone')}:</strong> {personalDetails.phone}
                </p>
                <p className="text-gray-600">
                  <strong>{t('humanResource.payrollCreate.labels.email')}:</strong> {personalDetails.email}
                </p>
              </div>
              <div>
                <p className="text-gray-600">
                  <strong>{t('humanResource.payrollCreate.labels.epf')}:</strong> {personalDetails.epfNo}
                </p>
                <p className="text-gray-600">
                  <strong>{t('humanResource.payrollCreate.labels.role')}:</strong> {personalDetails.role}
                </p>
                <p className="text-gray-600">
                  <strong>{t('humanResource.payrollCreate.labels.department')}:</strong> {personalDetails.department}
                </p>
                <p className="text-gray-600">
                  <strong>{t('humanResource.payrollCreate.labels.designation')}:</strong> {personalDetails.designation}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Attendance */}
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
          <h3 className="text-lg font-medium text-gray-700 mb-4">{t('humanResource.payrollCreate.sections.attendance')}</h3>
          {attendance?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-200 text-gray-800">
                    <th className="p-2 text-left font-semibold">{t('humanResource.payrollCreate.attendance.month')}</th>
                    <th className="p-2 text-center font-semibold">P</th>
                    <th className="p-2 text-center font-semibold">L</th>
                    <th className="p-2 text-center font-semibold">A</th>
                    <th className="p-2 text-center font-semibold">F</th>
                    <th className="p-2 text-center font-semibold">H</th>
                    <th className="p-2 text-center font-semibold">SH</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance?.map((data, index) => (
                    <tr
                      key={index}
                      className="border-b border-gray-100 hover:bg-gray-100"
                    >
                      <td className="p-2">{data.month}</td>
                      <td className="p-2 text-center">{data.P || 0}</td>
                      <td className="p-2 text-center">{data.L || 0}</td>
                      <td className="p-2 text-center">{data.A || 0}</td>
                      <td className="p-2 text-center">{data.F || 0}</td>
                      <td className="p-2 text-center">{data.H || 0}</td>
                      <td className="p-2 text-center">{data.SH || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500">{t('humanResource.payrollCreate.attendance.noData')}</p>
          )}
        </div>
      </div>

      {/* Earnings, Deductions, and Payroll Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
          <h3 className="text-lg font-medium text-gray-700 mb-4 flex justify-between items-center">
            {t('humanResource.payrollCreate.sections.earnings')}
            <button
              className="text-[#4E99AD] hover:text-[#4E99AD] font-semibold"
              onClick={addEarningsRow}
            >
              +
            </button>
          </h3>
          {earnings.map((earning, index) => (
            <div key={index} className="flex gap-2 mb-2">
              <Input
                type="text"
                value={earning.type}
                onChange={(e) =>
                  handleEarningsChange(index, "type", e.target.value)
                }
                placeholder={t('humanResource.payrollCreate.placeholders.type')}
                className="flex-1 border-gray-300 rounded-md"
              />
              <Input
                type="text"
                value={earning.amount}
                onChange={(e) =>
                  handleEarningsChange(index, "amount", e.target.value)
                }
                placeholder={t('humanResource.payrollCreate.placeholders.amount')}
                className="flex-1 border-gray-300 rounded-md"
              />
            </div>
          ))}
        </div>

        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
          <h3 className="text-lg font-medium text-gray-700 mb-4 flex justify-between items-center">
            {t('humanResource.payrollCreate.sections.deductions')}
            <button
              className="text-[#4E99AD] hover:text-[#4E99AD] font-semibold"
              onClick={addDeductionsRow}
            >
              +
            </button>
          </h3>
          {deductions.map((deduction, index) => (
            <div key={index} className="flex gap-2 mb-2">
              <Input
                type="text"
                value={deduction.type}
                onChange={(e) =>
                  handleDeductionsChange(index, "type", e.target.value)
                }
                placeholder={t('humanResource.payrollCreate.placeholders.type')}
                className="flex-1 border-gray-300 rounded-md"
              />
              <Input
                type="text"
                value={deduction.amount}
                onChange={(e) =>
                  handleDeductionsChange(index, "amount", e.target.value)
                }
                placeholder={t('humanResource.payrollCreate.placeholders.amount')}
                className="flex-1 border-gray-300 rounded-md"
              />
            </div>
          ))}
        </div>

        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
          <h3 className="text-lg font-medium text-gray-700 mb-4">
            {t('humanResource.payrollCreate.sections.summary')} ({currencySymbol})
          </h3>
          <button
            className="w-full bg-[#4E99AD] text-white py-2 rounded-md hover:bg-[#4E99AD] mb-4"
            onClick={handleCalculate}
          >
            {t('humanResource.payrollCreate.actions.calculate')}
          </button>
          <div className="space-y-2">
            <div>
              <label className="block text-sm font-medium text-gray-600">
                {t('humanResource.payrollCreate.summary.basicSalary')}
              </label>
              <Input
                type="text"
                value={payrollSummary.basicSalary || 0}
                onChange={(e) =>
                  handleSummaryChange("basicSalary", e.target.value)
                }
                className="w-full border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600">
                {t('humanResource.payrollCreate.summary.totalEarnings')}
              </label>
              <Input
                type="number"
                value={payrollSummary.totalEarnings}
                readOnly
                className="w-full bg-gray-100 border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600">
                {t('humanResource.payrollCreate.summary.totalDeductions')}
              </label>
              <Input
                type="number"
                value={payrollSummary.totalDeductions}
                readOnly
                className="w-full bg-gray-100 border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600">
                {t('humanResource.payrollCreate.summary.grossSalary')}
              </label>
              <Input
                type="number"
                value={payrollSummary.grossSalary}
                readOnly
                className="w-full bg-gray-100 border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600">
                {t('humanResource.payrollCreate.summary.tax')}
              </label>
              <Input
                type="number"
                value={payrollSummary.tax}
                onChange={(e) => handleSummaryChange("tax", e.target.value)}
                className="w-full border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600">
                {t('humanResource.payrollCreate.summary.netSalary')}
              </label>
              <Input
                type="number"
                value={payrollSummary.netSalary}
                readOnly
                className="w-full bg-gray-100 border-gray-300 rounded-md"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-end">
        <Button
          text={t('humanResource.common.save')}
          onClick={handleSave}
          disabled={loading}
          className="bg-gray-800 text-white hover:bg-gray-900"
        />
      </div>

      {/* Loading and Error States */}
      {loading && <div className="text-center text-gray-500">{t('humanResource.common.loading')}</div>}
    </Stack>
  );
}
