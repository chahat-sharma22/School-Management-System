"use client";

import React, { useState, useEffect, useRef } from "react";
import CommonTable from "@/components/ui/CommonTable";
import Stack from "@/components/ui/Stack";
import Button from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import { listRoles } from "@/lib/api/human-resource/roles";
import { listLeaveTypes } from "@/lib/api/human-resource/leave-type";
import { listStaff } from "@/lib/api/human-resource/staff-directory";
import {
  createLeave,
  listLeaves,
  deleteLeave,
  updateLeave,
} from "@/lib/api/human-resource/leaves";
import { fileToBase64, getCurrentTenantId } from "@/lib/utils";
import { GiThreeLeaves } from "react-icons/gi";
import { toast } from "react-hot-toast";
import { RiEyeFill, RiDeleteBin5Fill, RiDownloadLine } from "react-icons/ri";
import { TbUserScan } from "react-icons/tb";
import DeleteConfirmationModal from "@/components/ui/ConfirmModal";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

// Utility function to handle date objects from API
const formatDateFromObject = (date: any): string | null => {
  if (!date) return null;
  if (typeof date === "string") return date;
  if (typeof date === "object" && date.__class__ === "date") {
    return `${date.year}-${String(date.month).padStart(2, "0")}-${String(
      date.day
    ).padStart(2, "0")}`;
  }
  return String(date);
};

// Utility function to format date in DD-MM-YYYY format
const formatDateToDDMMYYYY = (date: any): string => {
  const formattedDate = formatDateFromObject(date);
  if (!formattedDate) return "N/A";

  // Convert YYYY-MM-DD to DD-MM-YYYY
  const parts = formattedDate.split("-");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }

  return formattedDate;
};

type LeaveForm = {
  role: string;
  staff_name: number;
  apply_date: string;
  leave_type: number;
  leave_from: string;
  leave_to: string;
  reason: string;
  note: string;
  document: File | null;
  document_filename: string | null;
  document_base64?: string;
  status: string; // Added status field
};

type Staff = {
  id: number;
  staff_id: string;
  first_name: string;
  last_name: string;
  role: number | string;
};

export default function ApplyLeavePage() {
  const { t } = useTranslation();
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedLeaveId, setSelectedLeaveId] = useState<number | null>(null);
  const [selectedLeaveDetails, setSelectedLeaveDetails] = useState<any>(null);
  const [roles, setRoles] = useState<{ id: number; name: string }[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const actions = getModuleActions("Human Resource", "Approve Leave Request")
  const [leaveTypes, setLeaveTypes] = useState<
    { id: number; name: string; description?: string }[]
  >([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [search, setSearch] = useState("");
  const tableRef = useRef<HTMLDivElement>(null);

  // Get current date in YYYY-MM-DD format for the date input
  const getCurrentDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const [form, setForm] = useState<LeaveForm>({
    role: "",
    staff_name: 0,
    apply_date: getCurrentDate(),
    leave_type: 0,
    leave_from: "",
    leave_to: "",
    reason: "",
    note: "",
    document: null,
    document_filename: null,
    document_base64: undefined,
    status: "Pending", // Initialize status as Pending
  });

  const fetchLeaves = async (page: number = 1, size: number = 10) => {
    if (loading) return;

    setLoading(true);
    try {
      const fields = [
        "id",
        "staff_name",
        "leave_type",
        "apply_date",
        "leave_from",
        "leave_to",
        "days",
        "reason",
        "note",
        "document",
        "document_filename",
        "attachment_url",
        "attachment_filename",
        "status",
      ];
      const offset = (page - 1) * size;
      const leavesRes = await listLeaves(fields, offset, size, []);
      console.log("Leaves API response:", leavesRes);

      let leavesList = [];
      let total = 0;

      if (Array.isArray(leavesRes.result)) {
        leavesList = leavesRes.result;
        total = leavesRes.count || leavesRes.result.length;
      } else if (leavesRes.result) {
        leavesList = [leavesRes.result];
        total = leavesRes.count || 1;
      }

      console.log("Processed leaves list:", leavesList);
      if (leavesList.length > 0) {
        console.log("First leave record fields:", Object.keys(leavesList[0]));
        console.log("First leave record:", leavesList[0]);
      }
      setLeaveRequests(leavesList);
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (error) {
      console.error("Failed to fetch leaves:", error);
      toast.error(t('humanResource.approveLeave.toast.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    async function fetchData() {
      try {
        const [rolesRes, leaveTypesRes, staffRes] = await Promise.all([
          listRoles(),
          listLeaveTypes(),
listStaff("", null, null, null)
        ]);

        if (!isMounted) return;

        let rolesList = [];
        let leaveTypesList = [];
        let staffArr: Staff[] = [];

        if (Array.isArray(rolesRes)) {
          rolesList = rolesRes;
        } else if (
          rolesRes &&
          rolesRes.result &&
          Array.isArray(rolesRes.result)
        ) {
          rolesList = rolesRes.result;
        }

        if (Array.isArray(leaveTypesRes)) {
          leaveTypesList = leaveTypesRes;
        } else if (
          leaveTypesRes &&
          leaveTypesRes.result &&
          Array.isArray(leaveTypesRes.result)
        ) {
          leaveTypesList = leaveTypesRes.result;
        }

        if (Array.isArray(staffRes)) {
          staffArr = staffRes;
        } else if (
          staffRes &&
          staffRes.result &&
          Array.isArray(staffRes.result)
        ) {
          staffArr = staffRes.result;
        }

        console.log("Staff response:", staffArr); // Debug log

        const staffListMapped: Staff[] = staffArr.map((s) => ({
          id: s.id,
          staff_id: s.staff_id,
          first_name: s.first_name,
          last_name: s.last_name,
          role: s.role,
        }));

        console.log("Mapped staff list:", staffListMapped); // Debug log

        if (!isMounted) return;

        setRoles(rolesList);
        setLeaveTypes(leaveTypesList);
        setStaffList(staffListMapped);
        setForm((prev) => ({
          ...prev,
          role: rolesList.length > 0 ? rolesList[0].name : "", // Use role name instead of id
          leave_type: leaveTypesList.length > 0 ? leaveTypesList[0].id : 0,
          staff_name: staffListMapped.length > 0 ? staffListMapped[0].id : 0,
          status: "Pending", // Ensure status is initialized
        }));

        await fetchLeaves(1, 10);

        if (!isMounted) return;
      } catch (error) {
        console.error("Error fetching initial data:", error);
      }
    }

    fetchData();

    return () => {
      isMounted = false;
    };
  }, []);


  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }
    if (search) {
      filters.push(
        [
          "AND",
          [
            ["tenant", "=", Number(tenantId)],
            [
              "OR",
              ["status", "ilike", `%${search}%`],
              ["staff_name", "ilike", `%${search}%`],
              ["leave_type", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };

  // Fixed filtering logic - now compares role names instead of role IDs
  const filteredStaff = staffList.filter(
    (s) => form.role && String(s.role) === String(form.role)
  );

  useEffect(() => {
    console.log("Current form.role:", form.role);
    console.log("All staffList:", staffList);
    console.log("filteredStaff:", filteredStaff);

    if (form.role && staffList.length > 0) {
      const filtered = staffList.filter(
        (s) => String(s.role) === String(form.role)
      );
      console.log("Filtered staff for role:", filtered);
      if (filtered.length > 0) {
        setForm((prev) => ({ ...prev, staff_name: filtered[0].id }));
      }
    }
  }, [form.role, staffList]);

  const handleFormChange = async (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value, type } = e.target;
    if (type === "file" && e.target instanceof HTMLInputElement) {
      const file = e.target.files && e.target.files[0];
      if (file) {
        try {
          const base64 = await fileToBase64(file);
          setForm((prev) => ({
            ...prev,
            document: file,
            document_filename: file.name,
            document_base64: base64,
          }));
        } catch (error) {
          console.error("Error converting file to base64:", error);
          toast.error(t('humanResource.approveLeave.toast.fileProcessFailed'));
        }
      } else {
        setForm((prev) => ({
          ...prev,
          document: null,
          document_filename: null,
          document_base64: undefined,
        }));
      }
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleDeleteLeave = async () => {
    if (!selectedLeaveId) return;

    const selectedLeave = leaveRequests.find(
      (leave) => leave.id === selectedLeaveId
    );
    const staffId = selectedLeave?.staff_name;
    const staff = staffList.find((s) => s.id === staffId);
    const staffName = staff
      ? `${staff.first_name} ${staff.last_name}`.trim()
      : t('humanResource.approveLeave.table.notAvailable');

    try {
      await deleteLeave(selectedLeaveId);
      toast.custom((toastItem) => (
        <Toast
          type="success"
          message={t('humanResource.approveLeave.toast.deleted')}
          subText={staffName}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
      setDeleteModalOpen(false);
      setSelectedLeaveId(null);
      await fetchLeaves();
    } catch (error) {
      console.error("Failed to delete leave:", error);
      toast.error(t('humanResource.approveLeave.toast.deleteFailed'));
    }
  };

  const handleDeleteClick = (leaveId: number) => {
    setSelectedLeaveId(leaveId);
    setDeleteModalOpen(true);
  };

  const handleViewDetails = (leave: any) => {
    const status =
      String(leave.status).charAt(0).toUpperCase() +
      String(leave.status).slice(1).toLowerCase();
    const normalizedLeave = {
      ...leave,
      status: status,
    };
    setSelectedLeaveDetails(normalizedLeave);
    setDetailsModalOpen(true);
  };

  const handlePageChange = (page: number) => {
    fetchLeaves(page, pageSize);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    fetchLeaves(1, newPageSize);
  };

  const filteredLeaveRequests = leaveRequests.filter((leave) => {
    if (!search.trim()) return true;

    const staffId = leave.staff_name;
    const staff = staffList.find((s) => s.id === staffId);
    const staffName = staff
      ? `${staff.first_name} ${staff.last_name}`.trim().toLowerCase()
      : "";

    const leaveTypeId = leave.leave_type;
    const leaveType = leaveTypes.find((lt) => lt.id === leaveTypeId);
    const leaveTypeName = leaveType ? leaveType.name.toLowerCase() : "";

    const status = String(leave.status).toLowerCase();
    const searchLower = search.toLowerCase();

    return (
      staffName.includes(searchLower) ||
      leaveTypeName.includes(searchLower) ||
      status.includes(searchLower)
    );
  });

  const handleDownloadFile = (documentData: any, filename: string) => {
    try {
      if (documentData && documentData.base64) {
        const byteCharacters = atob(documentData.base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], {
          type: "application/octet-stream",
        });

        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        toast.success(t('humanResource.approveLeave.toast.downloaded'));
      } else {
        toast.error(t('humanResource.approveLeave.toast.noFile'));
      }
    } catch (error) {
      console.error("Download error:", error);
      toast.error(t('humanResource.approveLeave.toast.downloadFailed'));
    }
  };

  const handleOpenModal = () => {
    setForm({
      role: roles.length > 0 ? roles[0].name : "", // Use role name
      staff_name: staffList.length > 0 ? staffList[0].id : 0,
      apply_date: getCurrentDate(),
      leave_type: leaveTypes.length > 0 ? leaveTypes[0].id : 0,
      leave_from: "",
      leave_to: "",
      reason: "",
      note: "",
      document: null,
      document_filename: null,
      document_base64: undefined,
      status: "Pending", // Reset status to Pending
    });
    setModalOpen(true);
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    const staffObj = staffList.find((s) => s.id === Number(form.staff_name));
    const leaveTypeObj = leaveTypes.find(
      (l) => l.id === Number(form.leave_type)
    );
    const staffId = staffObj?.staff_id ?? "";

    // Find the role ID from role name for the payload
    const roleObj = roles.find((r) => r.name === form.role);
    const roleId = roleObj?.id || form.role;

    const payload = {
      role: roleId, // Send role ID to backend
      staff_name: form.staff_name,
      apply_date: form.apply_date,
      leave_type: form.leave_type,
      leave_from: form.leave_from,
      leave_to: form.leave_to,
      reason: form.reason,
      note: form.note,
      document_upload: form.document_base64
        ? {
          __class__: "bytes",
          base64: form.document_base64,
        }
        : null,
      document_upload_filename
: form.document_filename,
      status: form.status, // Use selected status
    };

   
    try {
      const result = await createLeave(payload);
      toast.custom((t) => (
        <Toast
          type="success"
          message="Leave applied successfully!"
          subText={
            staffObj ? `${staffObj.first_name} ${staffObj.last_name}`.trim() : "Unknown Staff"
          }
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      setModalOpen(false);

      setForm({
        role: roles.length > 0 ? roles[0].name : "", // Use role name
        staff_name: staffList.length > 0 ? staffList[0].id : 0,
        apply_date: getCurrentDate(),
        leave_type: leaveTypes.length > 0 ? leaveTypes[0].id : 0,
        leave_from: "",
        leave_to: "",
        reason: "",
        note: "",
        document: null,
        document_filename: null,
        document_base64: undefined,
        status: "Pending", // Reset status
      });

      await fetchLeaves();
    } catch (error) {
      console.error("Failed to create leave:", error);
      toast.error("Failed to apply leave.");
    }
  };

  const columns = [
    {
      header: t('humanResource.approveLeave.table.staff'),
      accessor: "staff_name",
      cell: (_: unknown, row: any) => {
        const staffId = row.staff_name;
        const staff = staffList.find((s) => s.id === staffId);
        const staffName = staff
          ? `${staff.first_name} ${staff.last_name}`.trim()
          : t('humanResource.approveLeave.table.notAvailable');
        return <span>{staffName}</span>;
      },
    },
    {
      header: t('humanResource.approveLeave.table.leaveType'),
      accessor: "leave_type",
      cell: (_: unknown, row: any) => {
        const leaveTypeId = row.leave_type;
        const leaveType = leaveTypes.find((lt) => lt.id === leaveTypeId);
        const leaveTypeName = leaveType ? leaveType.name : t('humanResource.approveLeave.table.notAvailable');
        return <span>{leaveTypeName}</span>;
      },
    },
    {
      header: t('humanResource.approveLeave.table.leaveDates'),
      accessor: "leaveDates",
      cell: (_: unknown, row: any) => {
        const from = row.leave_from || row.from;
        const to = row.leave_to || row.to;

        const formattedFrom = formatDateToDDMMYYYY(from);
        const formattedTo = formatDateToDDMMYYYY(to);

        return formattedFrom !== "N/A" && formattedTo !== "N/A" ? (
          <span>
            {formattedFrom} ~ {formattedTo}
          </span>
        ) : (
          t('humanResource.approveLeave.table.notAvailable')
        );
      },
    },
    {
      header: t('humanResource.approveLeave.table.applyDate'),
      accessor: "apply_date",
      cell: (_: unknown, row: any) => {
        const applyDate =
          row.apply_date ||
          row.applyDate ||
          row.created_date ||
          row.date ||
          null;
        const formatted = formatDateToDDMMYYYY(applyDate);
        return <span>{formatted === 'N/A' ? t('humanResource.approveLeave.table.notAvailable') : formatted}</span>;
      },
    },
    {
      header: t('humanResource.approveLeave.table.status'),
      accessor: "status",
      cell: (value: unknown) => {
        const status =
          String(value).charAt(0).toUpperCase() + String(value).slice(1).toLowerCase();
        let bg = "";
        if (status === "Pending") bg = "bg-amber-100 text-amber-600";
        else if (status === "Approved") bg = "bg-green-100 text-green-600";
        else if (status === "Disapproved") bg = "bg-red-100 text-red-600";
        else bg = "bg-gray-300 text-black";
        return (
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${bg}`}>
            {status}
          </span>
        );
      },
    },
    {
      header: t('humanResource.approveLeave.table.action'),
      accessor: "action",
      cell: (_: unknown, row: any) => (
        <div className="flex gap-2">
          {actions?.includes("EDIT") && (
            <button
            type="button"
              title={t('humanResource.common.view')}
            className="cursor-pointer"
            onClick={() => handleViewDetails(row)}
          >
            <TbUserScan size={22} className="text-gray-400 hover:text-[#4E99AD]" />
          </button>)}
          {actions?.includes("DELETE") && (
            <button
            type="button"
              title={t('humanResource.common.delete')}
            className="cursor-pointer"
            onClick={() => handleDeleteClick(row.id)}
          >
            <RiDeleteBin5Fill
              size={22}
              className="text-gray-400 hover:text-red-700"
            />
          </button>
        )}
        </div>
      ),
    },
  ];

  return (
    <Stack gap={6}>
      <section className="mt-4 max-w-screen-2xl w-full">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            {/* Left: Icon + Title + Subtitle */}
            <div className="flex items-center gap-3">
              <div className="bg-[#dbebff] text-[#003cbd] rounded-full p-3">
                <GiThreeLeaves size={24} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {t("humanResource.approveLeave.title")}
                </h2>
                <p className="text-[12.5px] text-gray-400">
                  {t("humanResource.approveLeave.subtitle")}
                </p>
              </div>
            </div>

            {/* Right: Search + Apply Button + Export */}
            <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
              <Input
                placeholder={t("humanResource.approveLeave.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10 placeholder:text-gray-400/60 placeholder:font-normal"
              />
              {actions?.includes("ADD") && localStorage.getItem("productRole") !== "Super Admin" && localStorage.getItem("productRole") !== "Accountant" && (
                <button
                  className="bg-[#4E99AD] text-white px-3 py-2 rounded hover:bg-[#4E99AD] transition-colors"
                  onClick={handleOpenModal}
                >
                  {t("humanResource.approveLeave.actions.applyRequest")}
                </button>
              )}
              <ExportMenu
                model="school.leave"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={[
                  "staff_name.first_name",
                  "leave_type",
                  "apply_date",
                  "leave_from",
                  "leave_to",
                  "status",
                ]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildExportFilters(search)}
                disabled={loading || totalItems === 0}
              />
            </div>
          </div>

          {/* Table */}
          <div ref={tableRef} className="table-print-container">
            {actions?.includes("VIEW") && (
              <CommonTable
                columns={columns}
                data={filteredLeaveRequests}
                loading={loading}
                loadingText={t("humanResource.approveLeave.loadingText")}
                currentPage={currentPage}
                pageSize={pageSize}
                totalItems={totalItems}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
              />
            )}
          </div>
        </div>
      </section>
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('humanResource.approveLeave.modal.applyTitle')}
        size="lg"
      >
      <form onSubmit={handleApply} className="flex flex-col gap-8 w-full max-w-5xl mx-auto">
  {/* Role & Staff */}
  <Flex gap={8}>
    <FormField label={t("humanResource.approveLeave.form.role")} className="flex-1">
      <select
        name="role"
        value={form.role}
        onChange={handleFormChange}
        className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-700 bg-gray-50 hover:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
      >
        <option value="">Select Role</option>
        {roles.map((r) => (
          <option key={r.id} value={r.name}>
            {r.name}
          </option>
        ))}
      </select>
    </FormField>

    <FormField label={t("humanResource.approveLeave.form.staffName")} className="flex-1">
      <select
        name="staff_name"
        value={form.staff_name}
        onChange={handleFormChange}
        className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-700 bg-gray-50 hover:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
      >
        <option value="">Select Staff</option>
        {filteredStaff.map((s) => (
          <option key={s.id} value={s.id}>
            {`${s.first_name} ${s.last_name}`.trim()}
          </option>
        ))}
      </select>
    </FormField>
  </Flex>

  {/* Apply Date & Leave Type */}
  <Flex gap={8}>
    <FormField label={t("humanResource.approveLeave.form.applyDate")} className="flex-1">
      <Input
        type="date"
        name="apply_date"
        value={form.apply_date}
        onChange={handleFormChange}
        className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
      />
    </FormField>

    <FormField label={t("humanResource.approveLeave.form.leaveType")} className="flex-1">
      <select
        name="leave_type"
        value={form.leave_type}
        onChange={handleFormChange}
        className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-700 bg-gray-50 hover:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
      >
        <option value="">Select Leave Type</option>
        {leaveTypes.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </select>
    </FormField>
  </Flex>

  {/* Leave From & To */}
  <Flex gap={8}>
    <FormField label={t("humanResource.approveLeave.form.leaveFrom")} className="flex-1">
      <Input
        type="date"
        name="leave_from"
        value={form.leave_from}
        onChange={handleFormChange}
        className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
      />
    </FormField>

    <FormField label={t("humanResource.approveLeave.form.leaveTo")} className="flex-1">
      <Input
        type="date"
        name="leave_to"
        value={form.leave_to}
        onChange={handleFormChange}
        className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
      />
    </FormField>
  </Flex>

  {/* Reason */}
  <FormField label={t("humanResource.approveLeave.form.reason")}>
    <Input
      name="reason"
      value={form.reason}
      onChange={handleFormChange}
      placeholder="Enter reason for leave"
      className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
    />
  </FormField>

  {/* Note */}
  <FormField label={t("humanResource.approveLeave.form.note")}>
    <Input
      name="note"
      value={form.note}
      onChange={handleFormChange}
      placeholder="Add note (optional)"
      className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
    />
  </FormField>

  {/* Document Upload */}
  <FormField label={t("humanResource.approveLeave.form.documentOptional")}>
    <Input
      type="file"
      name="document"
      onChange={handleFormChange}
      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
      className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
    />
    {form.document_filename && (
      <div className="mt-3 flex items-center gap-3 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
        <span>📎</span>
        <span className="truncate">{form.document_filename}</span>
        <span className="text-gray-500">
          ({form.document ? Math.round(form.document.size / 1024) : 0} KB)
        </span>
      </div>
    )}
  </FormField>

  {/* Status */}
  <FormField label={t("humanResource.approveLeave.form.status")}>
    <div className="flex items-center gap-8 mt-2">
      {[
        { label: "Pending", color: "text-amber-600" },
        { label: "Approved", color: "text-green-600" },
        { label: "Disapproved", color: "text-red-600" },
      ].map(({ label, color }) => (
        <label key={label} className="flex items-center gap-2 cursor-pointer text-base">
          <input
            type="radio"
            name="status"
            value={label}
            checked={form.status === label}
            onChange={handleFormChange}
            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500"
          />
          <span
            className={`${color} ${
              form.status === label ? "font-semibold" : "text-gray-600"
            }`}
          >
            {t(`humanResource.approveLeave.status.${label.toLowerCase()}`)}
          </span>
        </label>
      ))}
    </div>
  </FormField>

  {/* Buttons */}
  <Flex justify="end" gap={4}>
    <Button
      type="button"
      text={t("humanResource.common.cancel")}
      variant="outlined"
      onClick={() => setModalOpen(false)}
      className="border-gray-300 text-gray-600 hover:bg-gray-50 px-6 py-3 text-base"
    />
    <Button
      type="submit"
      text={t("humanResource.common.submit")}
      className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-sm px-8 py-3 text-base"
    />
  </Flex>
</form>


      </Modal>

      <DeleteConfirmationModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setSelectedLeaveId(null);
        }}
        onConfirm={handleDeleteLeave}
        title={t('humanResource.common.confirmDeleteTitle')}
        message={t('humanResource.approveLeave.confirmDeleteMessage')}
        confirmLabel={t('humanResource.common.yesDelete')}
        cancelLabel={t('humanResource.common.cancel')}
        type="delete"
      />

      <Modal
        isOpen={detailsModalOpen}
        onClose={() => {
          setDetailsModalOpen(false);
          setSelectedLeaveDetails(null);
        }}
        title={t('humanResource.approveLeave.detailsTitle')}
        size="lg"
      >
        {selectedLeaveDetails && (
          <>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="border-b border-gray-200 pb-2">
                    <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.approveLeave.details.name')}</div>
                    <div className="text-gray-600 text-sm">
                      {(() => {
                        const staffId = selectedLeaveDetails.staff_name;
                        const staff = staffList.find((s) => s.id === staffId);
                        return staff
                          ? `${staff.first_name} ${staff.last_name}`.trim()
                          : "N/A";
                      })()}
                    </div>
                  </div>
                  <div className="border-b border-gray-200 pb-2">
                    <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.approveLeave.details.staffId')}</div>
                    <div className="text-gray-600 text-sm">
                      {(() => {
                        const staffId = selectedLeaveDetails.staff_name;
                        const staff = staffList.find((s) => s.id === staffId);
                        return staff?.staff_id || "N/A";
                      })()}
                    </div>
                  </div>
                  <div className="border-b border-gray-200 pb-2">
                    <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.approveLeave.details.leaveType')}</div>
                    <div className="text-gray-600 text-sm">
                      {(() => {
                        const leaveTypeId = selectedLeaveDetails.leave_type;
                        const leaveType = leaveTypes.find(
                          (lt) => lt.id === leaveTypeId
                        );
                        return leaveType?.name || "N/A";
                      })()}
                    </div>
                  </div>
                  <div className="border-b border-gray-200 pb-2">
                    <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.approveLeave.details.status')}</div>
                    <div className="text-gray-600 text-sm">
                      <div className="flex flex-col gap-2">
                        <label className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="status"
                            value="Pending"
                            checked={selectedLeaveDetails.status === "Pending"}
                            onChange={(e) =>
                              setSelectedLeaveDetails({
                                ...selectedLeaveDetails,
                                status: e.target.value,
                              })
                            }
                          />
                          <span
                            className={
                              selectedLeaveDetails.status === "Pending"
                                ? "text-amber-600 font-semibold"
                                : "text-gray-600"
                            }
                          >
                            Pending
                          </span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="status"
                            value="Approved"
                            checked={selectedLeaveDetails.status === "Approved"}
                            onChange={(e) =>
                              setSelectedLeaveDetails({
                                ...selectedLeaveDetails,
                                status: e.target.value,
                              })
                            }
                          />
                          <span
                            className={
                              selectedLeaveDetails.status === "Approved"
                                ? "text-green-600 font-semibold"
                                : "text-gray-600"
                            }
                          >
                            Approved
                          </span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="status"
                            value="Disapproved"
                            checked={selectedLeaveDetails.status === "Disapproved"}
                            onChange={(e) =>
                              setSelectedLeaveDetails({
                                ...selectedLeaveDetails,
                                status: e.target.value,
                              })
                            }
                          />
                          <span
                            className={
                              selectedLeaveDetails.status === "Disapproved"
                                ? "text-red-600 font-semibold"
                                : "text-gray-600"
                            }
                          >
                            Disapproved
                          </span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="border-b border-gray-200 pb-2">
                    <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.approveLeave.details.submittedBy')}</div>
                    <div className="text-gray-600 text-sm">
                      {(() => {
                        const staffId = selectedLeaveDetails.staff_name;
                        const staff = staffList.find((s) => s.id === staffId);
                        const staffIdStr = staff?.staff_id || "N/A";
                        const staffName = staff
                          ? `${staff.first_name} ${staff.last_name}`.trim()
                          : "N/A";
                        return `${staffName} (${staffIdStr})`;
                      })()}
                    </div>
                  </div>
                  <div className="border-b border-gray-200 pb-2">
                    <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.approveLeave.details.leave')}</div>
                    <div className="text-gray-600 text-sm whitespace-nowrap">
                      {(() => {
                        const from = formatDateToDDMMYYYY(
                          selectedLeaveDetails.leave_from
                        );
                        const to = formatDateToDDMMYYYY(
                          selectedLeaveDetails.leave_to
                        );
                    const days = selectedLeaveDetails.days || 0;
                    return `${from} - ${to} (${days} ${t('humanResource.approveLeave.details.daysLabel')})`;
                      })()}
                    </div>
                  </div>
                  <div className="border-b border-gray-200 pb-2">
                    <div className="font-bold text-gray-700 mb-1 text-sm">
                      Apply Date
                    </div>
                    <div className="text-gray-600 text-sm">
                      {formatDateToDDMMYYYY(selectedLeaveDetails.apply_date)}
                    </div>
                  </div>
                  <div className="border-b border-gray-200 pb-2">
                    <div className="font-bold text-gray-700 mb-1 text-sm">
                      Download
                    </div>
                    <div className="text-gray-600 text-sm">
                      {selectedLeaveDetails.document_filename ? (
                        <button
                          className="flex items-center gap-2 text-[#4E99AD] hover:text-[#4E99AD] text-sm"
                          onClick={() =>
                            handleDownloadFile(
                              selectedLeaveDetails.document,
                              selectedLeaveDetails.document_filename
                            )
                          }
                        >
                          <RiDownloadLine size={16} />
                          <span className="underline">
                            {selectedLeaveDetails.document_filename}
                          </span>
                        </button>
                      ) : (
                        <span className="text-gray-400">{t('humanResource.approveLeave.toast.noFile')}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-8 mt-4">
                <div className="border-b border-gray-200 pb-2">
                  <div className="font-bold text-gray-700 text-sm">
                    Reason
                  </div>
                  <div className="text-gray-600 text-sm">
                    {selectedLeaveDetails.reason || "N/A"}
                  </div>
                </div>
                <div className="border-b border-gray-200 pb-2">
                  <div className="font-bold text-gray-700 text-sm">Note</div>
                  <div className="text-gray-600 text-sm">
                    {selectedLeaveDetails.note || "N/A"}
                  </div>
                </div>
              </div>
            </div>
            <Flex justify="end" className="mt-4 pt-4 border-t border-gray-200">
              <Button
                type="button"
                text={t('humanResource.common.cancel')}
                variant="outlined"
                onClick={() => {
                  setDetailsModalOpen(false);
                  setSelectedLeaveDetails(null);
                }}
                className="mr-2"
              />
              <Button
                type="button"
                text={t('humanResource.approveLeave.actions.saveChanges')}
                onClick={async () => {
                  try {
                    console.log("Updating leave status to:", selectedLeaveDetails.status);
                    await updateLeave(selectedLeaveDetails.id, {
                      status: selectedLeaveDetails.status,
                    });
                    toast.success(t('humanResource.approveLeave.toast.statusUpdated'));
                    setDetailsModalOpen(false);
                    setSelectedLeaveDetails(null);
                    await fetchLeaves();
                  } catch (error) {
                    console.error("Failed to update status:", error);
                    toast.error(t('humanResource.approveLeave.toast.statusUpdateFailed'));
                  }
                }}
              />
            </Flex>
          </>
        )}
      </Modal>
    </Stack>
  );
}