"use client";
import React, { useState, useEffect, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { listRoles } from "@/lib/api/human-resource/roles";
import { listStaff } from "@/lib/api/human-resource/staff-directory";
import { listDesignations } from "@/lib/api/human-resource/designation";
import { listDepartments } from "@/lib/api/human-resource/deparments";
import { useRouter } from "next/navigation";
import { revertPayrollStatus } from "@/lib/api/human-resource/staff-directory";
import ExportMenu from "@/components/ui/ExportMenu";
import {
  BiBookBookmark,
  BiSolidBookBookmark,
  BiLoaderAlt,
  BiEdit,
  BiDollar,
} from "react-icons/bi";
import { GrRevert } from "react-icons/gr";
import { Modal } from "@/components/ui/Modal";
import { toast } from "react-hot-toast";
import { Input } from "@/components/ui/Input";
import { getCurrentTenantId, trytonApiCall } from "@/lib/utils";
import Toast from "@/components/ui/Toast";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { useTranslation } from "react-i18next";
import { formatAmount, formatDate as formatTrytonDate } from "@/lib/utils/fees-utils";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

const createPayroll = async (params: any) => {
  try {
    const response = await trytonApiCall({
      jsonrpc: "2.0",
      method: "model.school.staff.payslip.create",
      id: 1,
      params: [
        [{
          ...params[0][0]
        }],
        params[1],
      ],
    });
    return response;
  } catch (e: any) {
    throw new Error(e.message || "Failed to create payroll");
  }
};

const getPayslipDetails = async (
  staffId: number,
  month: string,
  year: string,
  departmentList: { id: number; name: string }[],
  designationList: { id: number; name: string }[]
) => {
  try {
    // Fetch payslip
    const payslipResponse = await trytonApiCall({
      jsonrpc: "2.0",
      method: "model.school.staff.payslip.search_read",
      id: 1,
      params: [
        [["staff", "=", staffId]],
        0,
        null,
        null,
        [
          "id",
          "payroll.number",
          "staff",
          "payroll.net_salary",
          "payment_date",
          "payroll.department.name",
          "payroll.designation.name",
          "payment_mode",
          "payroll.basic_salary",
          "payroll.gross_salary",
          "payroll.tax",
          "payroll.earnings.amount",
          "payroll.earnings.description",
          "payroll.deductions.amount",
          "payroll.deductions.description",
        ],
        {},
      ],
    });

    if (payslipResponse?.error) {
      console.error("API error:", payslipResponse.error.message);
      throw new Error(payslipResponse.error.message || "API returned an error");
    }

    const payslip = payslipResponse[0];

    // Fetch earnings details if earnings exist
    let earnings = [];
    if (payslip["payroll.earnings.amount"] && Array.isArray(payslip["payroll.earnings.amount"]) && payslip["payroll.earnings.amount"].length > 0) {
      const earningsResponse = await trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.payslip.earning.read",
        id: 1,
        params: [
          payslip["payroll.earnings.amount"],
          ["description", "amount"],
          {},
        ],
      });
      earnings = Array.isArray(earningsResponse.result)
        ? earningsResponse.result
        : [];
    }

    // Fetch deductions details if deductions exist
    let deductions = [];
    if (payslip["payroll.deductions.amount"] && Array.isArray(payslip["payroll.deductions.amount"]) && payslip["payroll.deductions.amount"].length > 0) {
      const deductionsResponse = await trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.payslip.deduction.read",
        id: 1,
        params: [
          payslip["payroll.deductions.amount"],
          ["description", "amount"],
          {},
        ],
      });
      deductions = Array.isArray(deductionsResponse.result)
        ? deductionsResponse.result
        : [];
    }

    interface Earning {
      description?: string;
      amount?: string | { decimal?: string };
      [key: string]: any;
    }

    interface Deduction {
      description?: string;
      amount?: string | { decimal?: string };
      [key: string]: any;
    }

    // Format currency values with locale/currency from store
    const formatCurrency = (value: string) => formatAmount(Number(value));

    // Map decimal values to strings and format department/designation
    const formattedPayslip = {
      ...payslip,
      net_salary: payslip["payroll.net_salary"]?.decimal ? formatCurrency(payslip["payroll.net_salary"].decimal) : formatCurrency("0"),
      basic_salary: payslip["payroll.basic_salary"]?.decimal ? formatCurrency(payslip["payroll.basic_salary"].decimal) : formatCurrency("0"),
      gross_salary: payslip["payroll.gross_salary"]?.decimal ? formatCurrency(payslip["payroll.gross_salary"].decimal) : formatCurrency("0"),
      tax: payslip["payroll.tax"]?.decimal ? formatCurrency(payslip["payroll.tax"].decimal) : formatCurrency("0"),
      earnings: earnings.map((e: { amount: string | number }) => ({
        ...e,
        amount: e.amount ? formatCurrency(String(e.amount)) : formatCurrency("0"),
      })),
      deductions: deductions.map((d: { amount: string | number }) => ({
        ...d,
        amount: d.amount ? formatCurrency(String(d.amount)) : formatCurrency("0"),
      })),
      department: payslip["payroll.department.name"] || "N/A",
      designation: payslip["payroll.designation.name"] || "N/A",
      payment_date: payslip.payment_date ? formatTrytonDate(payslip.payment_date) : formatTrytonDate({ year: new Date().getFullYear(), month: new Date().getMonth()+1, day: new Date().getDate()} as any),
    };

    return formattedPayslip;
  } catch (e: any) {
    console.error("Error fetching payslip details:", e.message);
    throw new Error(e.message || "Failed to fetch payslip details due to an API error");
  }
};

const months = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat(undefined, { month: 'long' }).format(new Date(2000, i, 1))
);

const currentYear = new Date().getFullYear();

export default function PayrollPage() {
  const { t } = useTranslation();
  const [roles, setRoles] = useState<{ id: number; name: string }[]>([]);
  const [role, setRole] = useState("all");
  const [month, setMonth] = useState(months[new Date().getMonth()]);
  const [year, setYear] = useState(String(currentYear));
  const [showList, setShowList] = useState(false);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [filteredStaff, setFilteredStaff] = useState<any[]>([]);
  const [designationList, setDesignationList] = useState<{ id: number; name: string }[]>([]);
  const [departmentList, setDepartmentList] = useState<{ id: number; name: string }[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const actions = getModuleActions("Human Resource", "Payroll")
  const router = useRouter();
  const tableRef = useRef<HTMLDivElement>(null);
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const currencyCode = useCurrencyStore((s) => s.currencyCode) || "USD"
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<null | 'pay' | 'payslip'>(null);
  const [modalAction, setModalAction] = useState<
    null | { type: 'pay' | 'payslip'; staff: any; payroll?: any; payslip?: any; payrollId?: number }
  >(null);
  const [generatingId, setGeneratingId] = useState<number | null>(null);
  const [paymentData, setPaymentData] = useState({
    staffName: "",
    paymentAmount: "",
    monthYear: "",
    paymentMode: "",
    paymentDate: "",
    note: "",
  });

  const handleGeneratePayroll = (staff: any) => {
    router.push(
      `/school-admin/human-resource/payroll/create?staffId=${staff.id}&month=${month}&year=${year}`
    );
  };

  const handleProceedToPay = (staff: any) => {
    const payroll = staff.payroll;
    setPaymentData({
      staffName: `${staff.first_name || ''} ${staff.last_name || ''} (${staff.id || ''})`,
      paymentAmount: payroll?.net_salary.decimal || payroll?.gross_salary.decimal || "",
      monthYear: `${payroll?.month || month}-${payroll?.year || year}`,
      paymentMode: "",
      paymentDate: new Date().toISOString().split("T")[0],
      note: "",
    });
    setModalAction({ type: 'pay', staff, payroll, payrollId: payroll?.id });
    setModalType('pay');
    setModalOpen(true);


  };

  const handleViewPayslip = async (staff: any) => {
    const payroll = staff.payroll;
    try {
      const payslip = await getPayslipDetails(staff.id, month, year, departmentList, designationList);
      if (!payslip) {
        toast.custom((toastItem) => (
          <Toast
            type="error"
            message={t('humanResource.payroll.toast.noPayslip')}
            subText={t('humanResource.payroll.toast.noPayslipSub')}
            onClose={() => toast.dismiss(toastItem.id)}
          />
        ));
        return;
      }
      setModalAction({ type: "payslip", staff, payroll, payslip });
      setModalType("payslip");
      setModalOpen(true);
    } catch (error) {
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to fetch payslip!"
      //     subText="Unable to retrieve payslip details"
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    }
  };

  const handleRevertStatus = async (staff: any) => {
    const payroll = staff.payroll;
    const currentStatus = staff.status;
    let newStatus = "";

    if (currentStatus === "Paid") {
      newStatus = "Generated";
    } else if (currentStatus === "Generated") {
      newStatus = "Not Generated";
    }

    try {
      await revertPayrollStatus(payroll.id, newStatus);

      // Update local state
      setStaffList(prev => prev.map(s =>
        s.id === staff.id
          ? { ...s, status: newStatus }
          : s
      ));
      setFilteredStaff(prev => prev.map(s =>
        s.id === staff.id
          ? { ...s, status: newStatus }
          : s
      ));

      toast.custom((toastItem) => (
        <Toast
          type="success"
          message={t('humanResource.payroll.toast.revertSuccess')}
          subText={t('humanResource.payroll.toast.statusChanged', { name: `${staff.first_name || ''} ${staff.last_name || ''}`.trim(), status: newStatus })}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
    } catch (error) {
      console.error("Error reverting status:", error);
      toast.custom((toastItem) => (
        <Toast
          type="error"
          message={t('humanResource.payroll.toast.revertFailed')}
          subText={t('humanResource.payroll.toast.revertFailedSub')}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
    }
  };

  const handleModalConfirm = async () => {
    if (!modalAction || modalType !== 'pay') return;

    const payload = [
      [{
        staff: modalAction.staff.id,
        month: month,
        year: year,
        payment_mode: paymentData.paymentMode,
        payment_amount: parseFloat(paymentData.paymentAmount) || 0,
        payment_date: paymentData.paymentDate,
        note: paymentData.note || "",
        payroll: modalAction.payrollId
      }],
      {}
    ];

    try {
      const response = await createPayroll(payload);
      setStaffList(prev => prev.map(s =>
        s.id === modalAction.staff.id
          ? { ...s, payroll: { ...s.payroll, status: "Paid", month, year, id: modalAction.payrollId } }
          : s
      ));
      setFilteredStaff(prev => prev.map(s =>
        s.id === modalAction.staff.id
          ? { ...s, payroll: { ...s.payroll, status: "Paid", month, year, id: modalAction.payrollId } }
          : s
      ));

      toast.custom((toastItem) => (
        <Toast
          type="success"
          message={t('humanResource.payroll.toast.paymentAdded')}
          subText={`${modalAction.staff.first_name || ''} ${modalAction.staff.last_name || ''}`}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));

      setModalOpen(false);
      setModalAction(null);
      setModalType(null);

      setStaffList(prev => prev.map(s =>
        s.id === modalAction.staff.id
          ? { ...s, status: "Paid" }
          : s
      ));
      setFilteredStaff(prev => prev.map(s =>
        s.id === modalAction.staff.id
          ? { ...s, status: "Paid" }
          : s
      ));

    } catch (error) {
      console.error("Error in handleModalConfirm:", error);
      toast.custom((toastItem) => (
        <Toast
          type="error"
          message={t('humanResource.payroll.toast.paymentFailed')}
          subText={t('humanResource.payroll.toast.paymentFailedSub')}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
    }
  };

  const handleModalCancel = () => {
    setModalOpen(false);
    setModalAction(null);
    setModalType(null);
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setPaymentData((prev) => ({ ...prev, [name]: value }));
  };

  useEffect(() => {
    async function fetchAll() {
      try {
        const [rolesRes, designationsRes, departmentsRes] = await Promise.all([
          listRoles(),
          listDesignations(),
          listDepartments(),
        ]);
        const rolesData = Array.isArray(rolesRes)
          ? rolesRes
          : rolesRes?.result && Array.isArray(rolesRes.result)
            ? rolesRes.result
            : [];
        setRoles(rolesData);
        setDesignationList(Array.isArray(designationsRes) ? designationsRes : designationsRes?.result || []);
        setDepartmentList(Array.isArray(departmentsRes) ? departmentsRes : departmentsRes?.result || []);
      } catch (error) {
        console.error("Error in fetchAll:", error);
        // toast.custom((t) => (
        //   <Toast
        //     type="error"
        //     message="Failed to fetch data!"
        //     subText="Unable to retrieve roles, designations, departments, or payrolls"
        //     onClose={() => toast.dismiss(t.id)}
        //   />
        // ));
      }
    }
    fetchAll();
  }, [month, year]);


  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    console.log("fhdjnkm", role)
    if (role === "all") {
      if (tenantId) {
        filters.push(["tenant", "=", Number(tenantId)], ["month", "=", month], ["year", "=", year]);
      }
    } else {
      if (tenantId) {
        filters.push(["tenant", "=", Number(tenantId)], ["month", "=", month], ["year", "=", year], ["staff.role", "=", role]);
      }
    }

    if (search) {
      filters.push(
        [
          "AND",
          [
            ["tenant", "=", Number(tenantId)],
            [
              "OR",
              ["staff.first_name", "ilike", `%${search}%`],
              ["staff.staff_id", "ilike", `%${search}%`],
              ["staff.role.name", "ilike", `%${search}%`],
              ["staff.department.name", "ilike", `%${search}%`],
              ["staff.designation.name", "ilike", `%${search}%`],
              ["staff.phone", "ilike", `%${search}%`],
              ["status", "ilike", `%${search}%`],
            ]
          ]
        ]
      );
    }
    return filters;
  };
const handleSearch = async (e: React.FormEvent) => {
  e.preventDefault();

  try {
    const roleId = role !== "all" ? role : "all";
    const selectedMonth = month || null;
    const selectedYear = year ? Number(year) : null;
    const sessionId = localStorage.getItem("session_id")
      ? Number(localStorage.getItem("session_id"))
      : null;

    const staffRes = await listStaff(roleId, selectedMonth, selectedYear, sessionId);

    // ✅ Ensure we always get an array
    const staffData = Array.isArray(staffRes) ? staffRes : [];

    setStaffList(staffData);
    setFilteredStaff(staffData);
    setShowList(staffData.length > 0);
  } catch (error) {
    console.error("❌ Error fetching staff:", error);
    setStaffList([]);
    setFilteredStaff([]);
    setShowList(false);
  }
};

// ✅ Move this OUTSIDE handleSearch
useEffect(() => {
  if (!searchTerm) {
    setFilteredStaff(staffList);
  } else {
    const lower = searchTerm.toLowerCase();
    setFilteredStaff(
      staffList.filter(
        (s: any) =>
          (s.first_name && s.first_name.toLowerCase().includes(lower)) ||
          (s.last_name && s.last_name.toLowerCase().includes(lower)) ||
          (s.id && String(s.id).includes(lower))
      )
    );
  }
}, [searchTerm, staffList]);

useEffect(() => {
    if (!searchTerm) {
      setFilteredStaff(staffList);
    } else {
      const lower = searchTerm.toLowerCase();
      setFilteredStaff(
        staffList.filter(
          (s: any) =>
            (s.first_name && s.first_name.toLowerCase().includes(lower)) ||
            (s.last_name && s.last_name.toLowerCase().includes(lower)) ||
            (s.id && String(s.id).includes(lower))
        )
      );
    }
  }, [searchTerm, staffList]);

  const columns = [
  {
      header: t('humanResource.payroll.tableHeaders.staffId'),
      accessor: "id",
      cell: (_: unknown, row: any) => row.id,
    },
    {
      header: t('humanResource.payroll.tableHeaders.name'),
      accessor: "name",
      cell: (_: unknown, row: any) =>
        `${row.first_name || ""} ${row.last_name || ""}`.trim(),
    },
    {
      header: t('humanResource.payroll.tableHeaders.role'),
      accessor: "role",
      cell: (_: unknown, row: any) => row.role || '',
    },
    {
      header: t('humanResource.payroll.tableHeaders.department'),
      accessor: "department",
      cell: (_: unknown, row: any) => row.department || '—',
    },
    {
      header: t('humanResource.payroll.tableHeaders.designation'),
      accessor: "designation",
      cell: (_: unknown, row: any) => row.designation || '—',
    },
    {
      header: t('humanResource.payroll.tableHeaders.phone'),
      accessor: "phone",
      cell: (_: unknown, row: any) => row.phone || "—",
    },
    {
      header: t('humanResource.payroll.tableHeaders.status'),
      accessor: "status",
      cell: (_: unknown, row: any) => row.status || "—",
      className: "text-center",
    },
    {
      header: t('humanResource.payroll.tableHeaders.action'),
      accessor: "action",
      cell: (_: unknown, row: any) => {
        const payroll = row.payroll;
        const status = row.status || "—";
        const isLoading = generatingId === row.id;

        if (status === "Paid") {
          return (
            <div className="flex gap-2 justify-center">
              <button
                className="text-black cursor-pointer"
                onClick={() => handleRevertStatus(row)}
                title={t('humanResource.payroll.actions.revertToGenerated')}
              >
                <GrRevert size={16} />
              </button>
              <button
                className="btn btn-gray cursor-pointer"
                onClick={() => handleViewPayslip(row)}
                title={t('humanResource.payroll.actions.viewPayslip')}
              >
                {t('humanResource.payroll.actions.viewPayslip')}
              </button>

            </div>
          );
        } else if (status === "Generated") {
          return (
            <div className="flex gap-2 justify-center">
              {actions?.includes("EDIT") && (
                <button
                className="text-[#4E99AD] hover:text-[#4E99AD] cursor-pointer"
                onClick={() =>
                  router.push(
                    `/school-admin/human-resource/payroll/edit?staffId=${row.id}&month=${month}&year=${year}`
                  )
                }
                title="Edit Payroll"
              >
                <BiEdit size={20} />
              </button>
            )}
              <button
                className="text-black cursor-pointer"
                onClick={() => handleRevertStatus(row)}
                title={t('humanResource.payroll.actions.revertToNotGenerated')}
              >
                <GrRevert size={16} />
              </button>
              <button
                className="btn btn-green cursor-pointer"
                onClick={() => handleProceedToPay(row)}
                title={t('humanResource.payroll.actions.proceedToPay')}
              >
                {t('humanResource.payroll.actions.proceedToPay')}
              </button>
            </div>
          );
        } else {
          return (
            <>
            {actions?.includes("ADD") && (
              <button
              className={`flex relative font-bold transition-all duration-200 
                text-[#4E99AD] hover:text-[#4E99AD] 
                ${isLoading ? "opacity-70 cursor-not-allowed" : ""}`}
              onClick={async () => {
                setGeneratingId(row.id);
                await handleGeneratePayroll(row);
                setGeneratingId(null);
              }}
              disabled={isLoading}
              title={t('humanResource.payroll.actions.generatePayroll')}
            >
              {t('humanResource.payroll.actions.generatePayroll')}
            </button>
          )}
          </>
          );
        }
      },
      className: "text-center",
    },
  ];

  return (
    <Stack gap={6}>
      <section className="mx-auto px-3 py-6 w-full bg-white rounded-lg shadow-sm">
        <div className="flex items-center p-4 justify-between">
          <div className="flex items-center">
            <div className="text-[#4E99AD] rounded-full p-3 mr-4">
              <BiBookBookmark size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t('humanResource.payroll.listTitle')}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t('humanResource.payroll.listSubtitle')}
              </div>
            </div>
          </div>
        </div>
        <form onSubmit={handleSearch}>
          <Flex gap={4} className="w-full">
            <FormField label={t('humanResource.payroll.form.role')} className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="all">{t('humanResource.payroll.form.allRoles')}</option>
                {roles.length > 0 ? (
                  roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name || "Unnamed Role"}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>
                    {t('humanResource.payroll.form.noRoles')}
                  </option>
                )}
              </select>
            </FormField>
            <FormField label={t('humanResource.payroll.form.month')} className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              >
                {months.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={t('humanResource.payroll.form.year')} className="flex-1">
              <Input
                type="number"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                min="1900"
                max="2100"
                placeholder={t('humanResource.payroll.form.yearPlaceholder')}
              />
            </FormField>
            <div className="pt-5">
              <Button type="submit" text={t('humanResource.common.search')} />
            </div>
          </Flex>
        </form>
      </section>
      {showList && actions?.includes("VIEW") && (
        <section className="mt-4 max-w-screen-2xl w-full">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
              {/* Left: Icon + Title + Subtitle */}
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 text-[#4E99AD] rounded-full p-3">
                  <BiSolidBookBookmark size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">{t('humanResource.payroll.listTitle')}</h2>
                  <p className="text-[12.5px] text-gray-400">{t('humanResource.payroll.listSubtitle')}</p>
                </div>
              </div>

              {/* Right: Search + Export */}
              <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
                <Input
                  placeholder={t('humanResource.payroll.searchPlaceholder')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full h-10 placeholder:text-gray-400/60 placeholder:font-normal"
                />
                <ExportMenu
                  model="school.staff.payroll"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={[
                    "staff.first_name",
                    "staff.staff_id",
                    "staff.role.name",
                    "staff.department.name",
                    "staff.designation.name",
                    "staff.phone",
                    "status",
                  ]}
                  filters={buildExportFilters(searchTerm)}
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  disabled={filteredStaff.length === 0}
                />
              </div>
            </div>

            {/* Table */}
            <div ref={tableRef} className="table-print-container">
              <CommonTable
                columns={columns}
                data={filteredStaff}
                loadingText={t('humanResource.payroll.loadingText')}
              />
            </div>
          </div>
        </section>
      )}
      <Modal isOpen={modalOpen} onClose={handleModalCancel} size="xl">
        <div className="p-6 bg-white rounded-lg shadow-xl">
          {modalType === 'pay' && (
            <div className="">
              <h2 className="text-2xl font-semibold text-gray-800 mb-6 border-b-2 border-gray-200 pb-3">{t('humanResource.payroll.payModal.title')}</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await handleModalConfirm();
                }}
              >
                <FormField label={t('humanResource.payroll.payModal.staffId')} className="space-y-1">
                  <Input
                    name="staffId"
                    value={modalAction?.staff.id || ""}
                    disabled
                    className="w-full border border-gray-300 rounded-md p-3 bg-gray-100 text-gray-600"
                  />
                </FormField>
                <FormField label={t('humanResource.payroll.payModal.staffName')} className="space-y-1">
                  <Input
                    name="staffName"
                    value={paymentData.staffName || ""}
                    disabled
                    className="w-full border border-gray-300 rounded-md p-3 bg-gray-100 text-gray-600"
                  />
                </FormField>
                <FormField label={`${t('humanResource.payroll.payModal.paymentAmount')} (${currencySymbol})`} className="space-y-1">
                  <Input
                    name="paymentAmount"
                    value={paymentData.paymentAmount || ""}
                    disabled
                    className="w-full border border-gray-300 rounded-md p-3 bg-gray-100 text-gray-600"
                  />
                </FormField>
                <FormField label={t('humanResource.payroll.payModal.monthYear')} className="space-y-1">
                  <Input
                    name="monthYear"
                    value={paymentData.monthYear || ""}
                    disabled
                    className="w-full border border-gray-300 rounded-md p-3 bg-gray-100 text-gray-600"
                  />
                </FormField>
                <FormField label={t('humanResource.payroll.payModal.paymentMode')} required className="space-y-1">
                  <select
                    name="paymentMode"
                    value={paymentData.paymentMode || ""}
                    onChange={handleInputChange}
                    className="w-full px-3 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD] text-gray-700"
                    required
                  >
                    <option value="">{t('humanResource.payroll.payModal.selectPaymentMode')}</option>
                    <option value="cash">{t('humanResource.payroll.payModal.modes.cash')}</option>
                    <option value="bank">{t('humanResource.payroll.payModal.modes.bank')}</option>
                    <option value="cheque">{t('humanResource.payroll.payModal.modes.cheque')}</option>
                  </select>
                </FormField>
                <FormField label={t('humanResource.payroll.payModal.paymentDate')} required className="space-y-1">
                  <Input
                    name="paymentDate"
                    type="date"
                    value={paymentData.paymentDate || ""}
                    onChange={handleInputChange}
                    required
                    className="w-full border border-gray-300 rounded-md p-3 text-gray-700"
                  />
                </FormField>
                <FormField label={t('humanResource.payroll.payModal.note')} className="space-y-1">
                  <Input
                    name="note"
                    type="text"
                    value={paymentData.note || ""}
                    onChange={handleInputChange}
                    className="w-full border border-gray-300 rounded-md p-3 text-gray-700"
                  />
                </FormField>
                <div className="flex justify-end gap-3 mt-6">
                  <button
                    type="button"
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
                    onClick={handleModalCancel}
                  >
                    {t('humanResource.common.cancel')}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#4E99AD] text-white rounded-md hover:bg-[#4E99AD] transition-colors"
                  >
                    {t('humanResource.payroll.payModal.confirm')}
                  </button>
                </div>
              </form>
            </div>
          )}
          {modalType === 'payslip' && (
            <div className="space-y-8">
              <div className="border-b-2 border-gray-200 pb-4">
                <h2 className="text-3xl font-bold text-gray-900 tracking-tight">{t('humanResource.payroll.payslip.title', { number:modalAction?.payslip?.basic_salary})}</h2>
                <p className="text-sm text-gray-500 mt-1">{t('humanResource.payroll.payslip.period', { month, year })}</p>
              </div>
              <div className="grid grid-cols-2 gap-8">
                <div className="flex items-start gap-4">
                  <img src="/logo.png" alt="School Logo" className="h-16 w-16 rounded-full border border-gray-200" />
                  <div className="space-y-1">
                    <h3 className="text-xl font-semibold text-gray-900">{t('humanResource.payroll.payslip.schoolName')}</h3>
                    <p className="text-sm text-gray-600">{t('humanResource.payroll.payslip.schoolAddress')}</p>
                    <p className="text-sm text-gray-600">{t('humanResource.payroll.payslip.schoolPhone')}</p>
                    <p className="text-sm text-gray-600">{t('humanResource.payroll.payslip.schoolEmail')}</p>
                    <p className="text-sm text-gray-600">{t('humanResource.payroll.payslip.schoolWebsite')}</p>
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <p className="text-sm text-gray-600"><strong>{t('humanResource.payroll.payslip.number')}:</strong> {modalAction?.payslip?.["payroll."]?.number || "N/A"}</p>
                  <p className="text-sm text-gray-600"><strong>{t('humanResource.payroll.payslip.paymentDate')}:</strong> {modalAction?.payslip?.payment_date ? formatTrytonDate(modalAction.payslip.payment_date) : "N/A"}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-8 bg-gray-50 p-6 rounded-lg">
                <div className="space-y-2">
                  <p className="text-sm text-gray-700"><strong>{t('humanResource.payroll.payslip.staffId')}:</strong> {modalAction?.payslip?.staff || "N/A"}</p>
                  <p className="text-sm text-gray-700"><strong>{t('humanResource.payroll.payslip.staffName')}:</strong> {`${modalAction?.staff.first_name || ''} ${modalAction?.staff.last_name || ''}`.trim() || "N/A"}</p>
                  <p className="text-sm text-gray-700"><strong>{t('humanResource.payroll.payslip.designation')}:</strong> {modalAction?.payslip?.["payroll."]?.["designation."]?.name || "N/A"}</p>
                  <p className="text-sm text-gray-700"><strong>{t('humanResource.payroll.payslip.department')}:</strong> {modalAction?.payslip?.["payroll."]?.["department."]?.name || "N/A"}</p>
                </div>
                <div className="text-right space-y-2">
                  <p className="text-sm text-gray-700"><strong>{t('humanResource.payroll.payslip.paymentAmount', { currency: currencySymbol })}:</strong> {modalAction?.payslip?.["payroll."]?.net_salary?.decimal ? formatAmount(parseFloat(modalAction.payslip["payroll."].net_salary.decimal)) : formatAmount(0)}</p>
                  <p className="text-sm text-gray-700"><strong>{t('humanResource.payroll.payslip.monthYear')}:</strong> {`${month} - ${year}`}</p>
                  <p className="text-sm text-gray-700"><strong>{t('humanResource.payroll.payslip.paymentMode')}:</strong> {modalAction?.payslip?.payment_mode || "N/A"}</p>
                  <p className="text-sm text-gray-700"><strong>{t('humanResource.payroll.payslip.paymentDate')}:</strong> {modalAction?.payslip?.payment_date ? formatTrytonDate(modalAction.payslip.payment_date) : "N/A"}</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-blue-50 text-[#4E99AD]">
                      <th className="border border-gray-200 p-4 text-left text-sm font-semibold">{t('humanResource.payroll.payslip.earning')}</th>
                      <th className="border border-gray-200 p-4 text-right text-sm font-semibold">{t('humanResource.payroll.payslip.amountWithCurrency', { currency: currencySymbol })}</th>
                      <th className="border border-gray-200 p-4 text-left text-sm font-semibold">{t('humanResource.payroll.payslip.deduction')}</th>
                      <th className="border border-gray-200 p-4 text-right text-sm font-semibold">{t('humanResource.payroll.payslip.amountWithCurrency', { currency: currencySymbol })}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-white hover:bg-gray-50">
                      <td className="border border-gray-200 p-4 text-sm text-gray-700">{t('humanResource.payroll.payslip.basicSalary')}</td>
                      <td className="border border-gray-200 p-4 text-right text-sm text-gray-700">{modalAction?.payslip?.["payroll."]?.basic_salary?.decimal ? formatAmount(parseFloat(modalAction.payslip["payroll."].basic_salary.decimal)) : formatAmount(0)}</td>
                      <td className="border border-gray-200 p-4 text-sm text-gray-700">{t('humanResource.payroll.payslip.tax')}</td>
                      <td className="border border-gray-200 p-4 text-right text-sm text-gray-700">{modalAction?.payslip?.["payroll."]?.tax?.decimal ? formatAmount(parseFloat(modalAction.payslip["payroll."].tax.decimal)) : formatAmount(0)}</td>
                    </tr>
                    {(modalAction?.payslip?.["payroll."]?.["earnings."] || []).map((earning: any, index: number) => (
                      <tr key={`earning-${index}`} className="bg-white hover:bg-gray-50">
                        <td className="border border-gray-200 p-4 text-sm text-gray-700">{earning.description || "N/A"}</td>
                        <td className="border border-gray-200 p-4 text-right text-sm text-gray-700">{earning.amount?.decimal ? formatAmount(parseFloat(earning.amount.decimal)) : formatAmount(0)}</td>
                        <td className="border border-gray-200 p-4 text-sm text-gray-700">
                          {modalAction?.payslip?.["payroll."]?.["deductions."]?.[index]?.description || "N/A"}
                        </td>
                        <td className="border border-gray-200 p-4 text-right text-sm text-gray-700">
                          {modalAction?.payslip?.["payroll."]?.["deductions."]?.[index]?.amount?.decimal ? formatAmount(parseFloat(modalAction.payslip["payroll."]["deductions."][index].amount.decimal)) : formatAmount(0)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-blue-50 font-semibold">
                      <td className="border border-gray-200 p-4 text-sm text-[#4E99AD]">{t('humanResource.payroll.payslip.totalEarning')}</td>
                      <td className="border border-gray-200 p-4 text-right text-sm text-[#4E99AD]">
                        {modalAction?.payslip?.["payroll."]?.gross_salary?.decimal ? formatAmount(parseFloat(modalAction.payslip["payroll."].gross_salary.decimal)) : formatAmount(0)}
                      </td>
                      <td className="border border-gray-200 p-4 text-sm text-[#4E99AD]">{t('humanResource.payroll.payslip.totalDeduction')}</td>
                      <td className="border border-gray-200 p-4 text-right text-sm text-[#4E99AD]">
                        {(modalAction?.payslip?.["payroll."]?.["deductions."] || []).reduce((sum: number, ded: any) => sum + parseFloat(ded.amount?.decimal || "0"), 0).toFixed(2)}
                      </td>
                    </tr>
                    <tr className="bg-white">
                      <td className="border border-gray-200 p-4" colSpan={2}></td>
                      <td className="border border-gray-200 p-4 text-sm font-semibold text-gray-900">{t('humanResource.payroll.payslip.grossSalary', { currency: currencySymbol })}</td>
                      <td className="border border-gray-200 p-4 text-right text-sm font-semibold text-gray-900">
                        {modalAction?.payslip?.["payroll."]?.gross_salary?.decimal ? formatAmount(parseFloat(modalAction.payslip["payroll."].gross_salary.decimal)) : formatAmount(0)}
                      </td>
                    </tr>
                    <tr className="bg-white">
                      <td className="border border-gray-200 p-4" colSpan={2}></td>
                      <td className="border border-gray-200 p-4 text-sm font-semibold text-gray-900">{t('humanResource.payroll.payslip.netSalary', { currency: currencySymbol })}</td>
                      <td className="border border-gray-200 p-4 text-right text-sm font-semibold text-gray-900">
                        {modalAction?.payslip?.["payroll."]?.net_salary?.decimal ? formatAmount(parseFloat(modalAction.payslip["payroll."].net_salary.decimal)) : formatAmount(0)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end mt-8">
                <button
                  className="px-6 py-3 bg-[#4E99AD] text-white rounded-lg hover:bg-[#4E99AD] transition-colors duration-200 font-semibold"
                  onClick={handleModalCancel}
                >
                  {t('humanResource.common.close')}
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </Stack>
  );
}