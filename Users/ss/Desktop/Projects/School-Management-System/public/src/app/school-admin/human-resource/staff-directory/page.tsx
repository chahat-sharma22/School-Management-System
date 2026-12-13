"use client";

import React, { useEffect, useState, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Stack from "@/components/ui/Stack";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { useRouter } from "next/navigation";
import { listStaffWithRole } from "@/lib/api/human-resource/staff-directory";
import { listRoles } from "@/lib/api/human-resource/roles";
import { RiEdit2Fill, RiDeleteBin5Fill, RiEyeFill } from "react-icons/ri";
import { RiShieldUserFill, RiShieldUserLine } from "react-icons/ri";
import { listDesignations } from "@/lib/api/human-resource/designation";
import { listDepartments } from "@/lib/api/human-resource/deparments";
import { updateStaffStatus } from "@/lib/api/human-resource/staff-directory";
import { deleteStaff } from "@/lib/api/human-resource/staff-directory";
import { toast } from "react-hot-toast";
import { useSearchParams } from "next/navigation";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { result } from "lodash";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";
import Spinner from "@/components/ui/Spinner";
import Flex  from "@/components/ui/Flex";

const specializations = [
  "Mathematics",
  "Science",
  "English",
  "History",
  "Physical Education",
  "Computer Science",
];

function StatusToggle({
  isDisabled,
  onChange,
}: {
  isDisabled: boolean;
  onChange: () => void;
}) {
  return (
    <label className="relative inline-flex items-center cursor-pointer justify-center">
      <input
        type="checkbox"
        className="sr-only peer"
        checked={isDisabled}
        onChange={onChange}
      />
      <div
        className={`
          group peer ring-0 rounded-full text-center outline-none duration-300 after:duration-300 w-16 h-7.5 shadow-md
          ${isDisabled
            ? "bg-gradient-to-r from-[#4E99AD] via-[#4E99AD] to-[#4E99AD]"
            : "bg-gradient-to-l from-gray-100 via-gray-400 to-gray-500"
          }
        `}
      >
        <div
          className={`
            absolute top-0.5 left-0.5 h-6.5 w-6.5 rounded-full bg-gray-50 flex justify-center items-center text-lg transition-all duration-300
            ${isDisabled ? "translate-x-8 text-green-600" : "text-red-500"}
          `}
        >
          {isDisabled ? "✔️" : "✖️"}
        </div>
      </div>
    </label>
  );
}

export default function StaffDirectoryPage() {
  const { t } = useTranslation();
  const [role, setRole] = useState("all");
  const [roles, setRoles] = useState<{ id: number; name: string }[]>([]);
  const [designationList, setDesignationList] = useState<
    { id: number; name: string }[]
  >([]);
  const [departmentList, setDepartmentList] = useState<
    { id: number; name: string }[]
  >([]);
  const [keyword, setKeyword] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const [filteredStaff, setFilteredStaff] = useState<any[]>([]);
  const [showList, setShowList] = useState(true);
  const searchParams = useSearchParams();
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState<any | null>(null);
  const [searchText, setSearchText] = useState("");
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Human Resource", "Staff Directory")

  useEffect(() => {
    async function fetchRoles() {
      const res = await listRoles();
      let rolesArr = [];
      if (Array.isArray(res)) rolesArr = res;
      else if (res && res.result && Array.isArray(res.result))
        rolesArr = res.result;
      setRoles(rolesArr);
    }
    fetchRoles();
  }, []);
  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if(role === "all") {
      filters.push(["tenant", "=", Number(tenantId)], ["is_disabled", "=", false]);
    } else {
      filters.push(["tenant", "=", Number(tenantId)], ["is_disabled", "=", false], ["role", "=", role]);
    }
    if (search) {
      filters.push(
        [
          "AND",
          [
            ["tenant", "=", Number(tenantId)],
            [
              "OR",
              ["first_name", "ilike", `%${search}%`],
              ["designation.name", "ilike", `%${search}%`],
              ["department.name", "ilike", `%${search}%`],
              ["phone", "ilike", `%${search}%`],
              ["email", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };

  useEffect(() => {
    async function fetchDesignationsAndDepartments() {
      const [desRes, depRes] = await Promise.all([
        listDesignations(),
        listDepartments(),
      ]);
      let desArr = [];
      if (Array.isArray(desRes)) desArr = desRes;
      else if (desRes && desRes.result && Array.isArray(desRes.result))
        desArr = desRes.result;
      setDesignationList(desArr);
      let depArr = [];
      if (Array.isArray(depRes)) depArr = depRes;
      else if (depRes && depRes.result && Array.isArray(depRes.result))
        depArr = depRes.result;
      setDepartmentList(depArr);
    }
    fetchDesignationsAndDepartments();
  }, []);

  useEffect(() => {
    async function fetchStaff() {
      setLoading(true);
      setError(null);
      try {
        const res = await listStaffWithRole();
        console.log("Staff API Response:", res);
        let staffList = [];
        if (Array.isArray(res)) {
          staffList = res;
        } else if (res && res.result && Array.isArray(res.result)) {
          staffList = res.result;
        }
        console.log("Processed Staff List:", staffList);
        setStaff(staffList);
        setFilteredStaff(staffList);
      } catch (e) {
        console.error("Error fetching staff:", e);
        setError(t('humanResource.staffDirectory.toast.loadFailed'));
      } finally {
        setLoading(false);
      }
    }
    fetchStaff();
  }, []);

  useEffect(() => {
    if (searchParams && searchParams.get("showList") === "1") {
      setShowList(true);
    }
  }, [searchParams]);

  // Apply filters whenever role, keyword, or staff data changes
  useEffect(() => {
    applyFilters();
  }, [role, keyword, staff, designationList, departmentList]);

  const applyFilters = () => {
    let filtered = [...staff];

    // Filter by role
    if (role !== "all") {
      filtered = filtered.filter((s: any) => String(s.role) === role);
    }

    // Filter by keyword
    if (keyword.trim()) {
      const keywordLower = keyword.trim().toLowerCase();
      filtered = filtered.filter((s: any) => {
        const fullName = `${s.first_name || ""} ${s.last_name || ""}`.toLowerCase();
        const email = (s.email || "").toLowerCase();
        const phone = (s.phone || "").toLowerCase();
        const pan = (s.pan_number || "").toLowerCase();
        const designationName =
          designationList.find((x) => String(x.id) === String(s.designation))?.name?.toLowerCase() || "";
        const departmentName =
          departmentList.find((x) => String(x.id) === String(s.department))?.name?.toLowerCase() || "";
        
        return (
          fullName.includes(keywordLower) ||
          email.includes(keywordLower) ||
          phone.includes(keywordLower) ||
          pan.includes(keywordLower) ||
          designationName.includes(keywordLower) ||
          departmentName.includes(keywordLower) ||
          (s.staff_id && String(s.staff_id).toLowerCase().includes(keywordLower))
        );
      });
    }

    setFilteredStaff(filtered);
  };

  const handleEdit = (row: any) => {
    router.push(`/school-admin/human-resource/staff-directory/edit/${row.id}`);
  };

  const handleViewProfile = (row: any) => {
    const roleName = roles.find((r) => String(r.id) === String(row.role))?.name || "Unknown";
    const encodedRole = encodeURIComponent(roleName.replace(/\s+/g, '+'));
    router.push(`/school-admin/profile?role=${encodedRole}&id=${row.id}`);
  };

  const handleDelete = async (row: any) => {
    setDeleteModalOpen(true);
    setStaffToDelete(row);
  };

  const confirmDelete = async () => {
    if (!staffToDelete) return;
    try {
      await deleteStaff(staffToDelete.id);
      const staffRes =
        role === "all"
          ? await listStaffWithRole()
          : await listStaffWithRole({ role });
      let staffArr = [];
      if (Array.isArray(staffRes)) staffArr = staffRes;
      else if (staffRes && staffRes.result && Array.isArray(staffRes.result))
        staffArr = staffRes.result;
      setStaff(staffArr);
      setFilteredStaff(staffArr);
      toast.custom((toastItem) => (
        <Toast
          type="warning"
          message={t('humanResource.staffDirectory.toast.deleted')}
          subText={`${staffToDelete.first_name || ''} ${staffToDelete.last_name || ''}`.trim()}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
    } catch (err) {
      toast.custom((toastItem) => (
        <Toast
          type="error"
          message={t('humanResource.staffDirectory.toast.deleteFailed')}
          subText={staffToDelete.first_name}
          // onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
    } finally {
      setDeleteModalOpen(false);
      setStaffToDelete(null);
    }
  };

  const cancelDelete = () => {
    setDeleteModalOpen(false);
    setStaffToDelete(null);
  };

  const columns: Column<any>[] = [
  {
    header: t('humanResource.staffDirectory.table.name'),
    accessor: "name",
    cell: (_: unknown, row: any) => {
      const capitalize = (s: string) =>
        s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : "";

      const fullName = `${capitalize(row.first_name || "")} ${capitalize(
        row.last_name || ""
      )}`.trim();

      const initials = (
        (typeof row.first_name === "string" ? row.first_name[0] : "")
      ).toUpperCase();

      return (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 p-2 rounded-full bg-blue-light flex items-center justify-center text-sm font-bold text-[#4E99AD] tracking-wide">
            {initials}
          </div>
          <div className="font-medium text-sm">{fullName}</div>
        </div>
      );
    },
  },
  {
    header: t("humanResource.staffDirectory.table.staff_id"),
    accessor: "staff_id",
    cell: (_: unknown, row: any) => (
      <div className="text-sm text-gray-800 font-medium">
        {row.staff_id || "—"}
      </div>
    ),
  },
  {
    header: t('humanResource.staffDirectory.table.email'),
    accessor: "email",
    cell: (_: unknown, row: any) => (
      <div className="text-xs text-[#4E99AD]/80 italic">{row.email || "—"}</div>
    ),
  },
  {
    header: t('humanResource.staffDirectory.table.phone'),
    accessor: "phone",
    cell: (_: unknown, row: any) => (
      <div className="text-xs text-gray-700">{row.phone || "—"}</div>
    ),
  },

    {
      header: t('humanResource.staffDirectory.table.designation'),
      accessor: "designation",
      cell: (_: unknown, row: any) => {
        const d = designationList.find(
          (x) => String(x.id) === String(row.designation)
        );
        return <div className="w-full flex justify-start ml-4 text-center">{d ? d.name : ""}</div>;
      },
    },
    {
  header: t('humanResource.staffDirectory.table.panNumber'),
  accessor: "pan_number",
  cell: (_: unknown, row: any) => (
    <div className="text-xs text-gray-700">{row.pan_number || "—"}</div>
  ),
},

    {
      header: t('humanResource.staffDirectory.table.department'),
      accessor: "department",
      cell: (_: unknown, row: any) => {
        const d = departmentList.find(
          (x) => String(x.id) === String(row.department)
        );
        return <div className="w-full flex justify-start ml-4 text-center">{d ? d.name : ""}</div>;
      },
    },
    {
      header: t('humanResource.common.action'),
      accessor: "action",
      cell: (_: unknown, row: any) => (
        <div className="flex justify-start items-center gap-4">
          {actions?.includes("Can See Other Users Profile") && (
            <button
              type="button"
              title={t('humanResource.staffDirectory.actions.viewProfile')}
              className="cursor-pointer"
              onClick={() => handleViewProfile(row)}
            >
              <RiEyeFill
                size={22}
                className="text-gray-400 hover:text-[#4E99AD]"
              />
            </button>
          )}
          {actions?.includes("EDIT") && (
            <button
            type="button"
            title={t('humanResource.common.edit')}
            className="cursor-pointer"
            onClick={() => handleEdit(row)}
          >
            <RiEdit2Fill
              size={22}
              className="text-gray-400 hover:text-lime-600"
            />
          </button>
        )}
          {actions?.includes("DELETE") && (
         <button
            type="button"
            title={t('humanResource.common.delete')}
            className="cursor-pointer"
            onClick={() => handleDelete(row)}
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

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const staffRes =
        role === "all"
          ? await listStaffWithRole()
          : await listStaffWithRole({ role });
      let staffArr = [];
      if (Array.isArray(staffRes)) staffArr = staffRes;
      else if (staffRes && staffRes.result && Array.isArray(staffRes.result))
        staffArr = staffRes.result;

      setStaff(staffArr);
      // The useEffect will automatically apply filters and update filteredStaff
    } catch (error) {
      console.error("Error searching staff:", error);
      toast.custom((toastItem) => (
        <Toast
          type="error"
          message={t('humanResource.staffDirectory.toast.searchFailed')}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (staffId: number, currentStatus: boolean) => {
    const newStatus = !currentStatus;
    setStaff((prev) =>
      prev.map((staff) =>
        staff.id === staffId ? { ...staff, is_disabled: newStatus } : staff
      )
    );
    setFilteredStaff((prev) =>
      prev.map((staff) =>
        staff.id === staffId ? { ...staff, is_disabled: newStatus } : staff
      )
    );
    try {
      await updateStaffStatus(staffId, newStatus);
      window.location.reload();
    } catch (err) {
      setStaff((prev) =>
        prev.map((staff) =>
          staff.id === staffId
            ? { ...staff, is_disabled: currentStatus }
            : staff
        )
      );
      setFilteredStaff((prev) =>
        prev.map((staff) =>
          staff.id === staffId
            ? { ...staff, is_disabled: currentStatus }
            : staff
        )
      );
      alert(t('humanResource.common.updateFailed'));
    }
  };

  // Render loading state for grid view
  const renderGridLoadingState = () => (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-gray-400 text-lg font-medium">
      <Spinner size={40} color="#003EBF" />
      <div className="mt-4">{t('humanResource.common.loading')}</div>
    </div>
  );


  // Render no data state for grid view
  const renderGridNoDataState = () => (
    <div className="text-center py-12 text-gray-500">
      <div className="text-lg font-medium mb-2">
        {t('commonTable.noData')}
      </div>

    </div>
  );

  // Render error state for grid view
  const renderGridErrorState = () => (
    <div className="text-center py-12 text-red-500">
      <div className="text-lg font-medium mb-2">
        {t('humanResource.staffDirectory.error.title')}
      </div>
      <div className="text-sm">
        {error}
      </div>
    </div>
  );

  return (
    <div>
      <section className="gap-4 mx-auto rounded-lg bg-white shadow px-3 py-6 max-w-screen-2xl w-full">
        <div className="flex items-center p-4 justify-between">
          <div className="flex items-center">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <RiShieldUserLine size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t('humanResource.staffDirectory.titleAdd')}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t('humanResource.staffDirectory.subtitleAdd')}
              </div>
            </div>
          </div>
          {actions?.includes("ADD") && (
            <button
            title={t('humanResource.staffDirectory.actions.addTooltip')}
            className="bg-[#4E99AD] text-white rounded-lg px-4 py-1.5 ml-auto"
            onClick={() =>
              router.push(
                "/school-admin/human-resource/staff-directory/create"
              )
            }
          >
            {t('common.add')}
          </button>
        )}
        </div>
        <br />
        <form
          className="flex justify-center max-w-screen-2xl w-full p-4 gap-4 items-center"
          onSubmit={handleSearch}
        >
          <FormField label={t('humanResource.staffDirectory.form.role')} className="w-48">
            <select
              className="w-full border rounded px-4 py-1.5 border-gray-200 shadow"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="all">{t('humanResource.staffDirectory.form.allRoles')}</option>
              {roles.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={t('humanResource.staffDirectory.form.search')} className="flex-1">
            <Input
              placeholder={t('humanResource.staffDirectory.form.searchPlaceholder')}
              value={keyword}
            onChange={(e) => {
  setKeyword(e.target.value);
  setSearchText(e.target.value);
}}

            />
          </FormField>
          <button
            type="submit"
            className="bg-[#4E99AD] text-white mt-5 rounded-md px-4 py-1.5"
            disabled={loading}
          >
            {loading ? t('humanResource.common.searching') : t('humanResource.common.search')}
          </button>
        </form>
      </section>

      <section className="mx-auto rounded-lg bg-transparent mt-4 flex justify-end space-x-3 max-w-screen-2xl w-full">
        <button
          className={`rounded-md px-4 py-1.5 transition-colors ${view === "grid"
              ? "bg-[#4E99AD] text-white border border-[#4E99AD]"
              : "border-[#4E99AD] text-[#4E99AD] border hover:bg-blue-light"
            }`}
          onClick={() => setView("grid")}
          disabled={loading}
        >
          {t('humanResource.staffDirectory.views.grid')}
        </button>
        <button
          className={`rounded-md px-4 py-1.5 transition-colors ${view === "list"
              ? "bg-[#4E99AD] text-white border border-[#4E99AD]"
              : "border-[#4E99AD] text-[#4E99AD] border hover:bg-blue-light"
            }`}
          onClick={() => setView("list")}
          disabled={loading}
        >
          {t('humanResource.staffDirectory.views.list')}
        </button>
      </section>

    <section className="mx-auto mt-4 max-w-screen-2xl w-full">
      {showList ? (
        view === "grid" ? (
          <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
            <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
              <div className="flex items-start flex-shrink-0">
                <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
                  <RiShieldUserLine size={28} />
                </div>
                <div>
                  <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                    {t('humanResource.staffDirectory.titleAdd')}
                  </h2>
                  <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                    {t('humanResource.staffDirectory.subtitleAdd')}
                  </div>
                </div>
              </div>
            </Flex>

            <div className="p-4">
              {error && <div className="text-red-600 mb-4">{error}</div>}

              {loading ? (
                <div className="flex flex-col items-center justify-center min-h-[400px] text-gray-400 text-lg font-medium">
                  <Spinner size={40} color="#003EBF" />
                  <div className="mt-4">{t('humanResource.common.loading')}</div>
                </div>
              ) : filteredStaff.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <div className="text-lg font-medium mb-2">
                    {t('commonTable.noData')}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredStaff.map((staff: any, index: number) => {
                    const initials = ((typeof staff.first_name === "string" ? staff.first_name[0] : "")).toUpperCase();
                    const capitalize = (s: string) => s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : "";
                    const fullName = `${capitalize(staff.first_name || "")}`.trim();
                    const designation = designationList.find((x) => String(x.id) === String(staff.designation));
                    const department = departmentList.find((x) => String(x.id) === String(staff.department));
                    return (
                      <div
                        key={index}
                        className="bg-white rounded-lg shadow-sm border border-gray-100 p-4 hover:shadow-md transition-shadow cursor-pointer"
                        onClick={() => handleEdit(staff)}
                      >
                        <div className="flex items-center gap-4 mb-4">
                          <div className="w-14 h-14 rounded-full bg-blue-light flex items-center justify-center text-2xl font-bold text-[#4E99AD]">
                            {initials}
                          </div>
                          <div>
                            <h3 className="font-medium text-gray-600 text-sm">{fullName}</h3>
                            <p className="text-xs text-gray-500">
                              {t('humanResource.staffDirectory.card.staffId')}: {staff.staff_id}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="space-y-1 leading-none">
                            <div className="flex justify-between">
                              <span className="text-sm font-medium text-gray-600">{t('humanResource.staffDirectory.card.email')}</span>
                              <span className="text-sm text-gray-500 truncate">{staff.email}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm font-medium text-gray-600">{t('humanResource.staffDirectory.card.phone')}</span>
                              <span className="text-sm text-gray-500">{staff.phone || "—"}</span>
                            </div>
                          </div>

                          <div className="flex justify-end gap-4">
                            {actions?.includes("Can See Other Users Profile") && (
                              <button
                                type="button"
                                title={t('humanResource.staffDirectory.actions.viewProfile')}
                                className="cursor-pointer"
                                onClick={(e) => { e.stopPropagation(); handleViewProfile(staff); }}
                              >
                                <RiEyeFill size={22} className="text-gray-400 hover:text-[#4E99AD]" />
                              </button>
                            )}
                            {actions?.includes("EDIT") && (
                              <button
                                type="button"
                                title={t('humanResource.common.edit')}
                                className="cursor-pointer"
                                onClick={(e) => { e.stopPropagation(); handleEdit(staff); }}
                              >
                                <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
                              </button>
                            )}
                            {actions?.includes("DELETE") && (
                              <button
                                type="button"
                                title={t('humanResource.common.delete')}
                                className="cursor-pointer"
                                onClick={(e) => { e.stopPropagation(); handleDelete(staff); }}
                              >
                                <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex justify-end -mb-1 -mr-5">
                          <span className="px-3 py-1 rounded-l-full rounded-r-none bg-blue-light/40 border border-gray-100 text-[#4E99AD] text-xs font-medium">
                            {designation?.name || "—"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        ) : (
          // list view (table)
          <div ref={tableRef} className="table-print-container">
            <CommonTable
              icon={<RiShieldUserFill size={22} />}
              title={t('humanResource.staffDirectory.listTitle')}
              titleRight={
                <div>
                  <ExportMenu
                    model="school.staff"
                    userId={Number(localStorage.getItem("userId")) || 1}
                    fields={[
                      "first_name",
                      "last_name",
                      "phone",
                      "email",
                      "designation.name",
                      "department.name",
                    ]}
                    filters={buildExportFilters(keyword)}
                    options={["csv", "excel", "pdf", "print"]}
                    tableRef={tableRef}
                    disabled={loading || staff.length === 0}
                  />
                </div>
              }
              subTitle={t('humanResource.staffDirectory.listSubtitle')}
              columns={columns}
              loading={loading}
              data={filteredStaff}
            />
          </div>
        )
      ) : (
        <div className="text-center capitalize font-heading font-normal text-gray-400 py-12 animate-pulse">
          {t('humanResource.common.loading')}
        </div>
      )}
    </section>

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        title={t('humanResource.staffDirectory.confirmDeleteTitle')}
        message={staffToDelete ? t('humanResource.staffDirectory.confirmDeleteMessageNamed', { name: `${staffToDelete.first_name || ''} ${staffToDelete.last_name || ''}`.trim() }) : t('humanResource.staffDirectory.confirmDeleteMessage')}
        confirmLabel={t('humanResource.common.yesDelete')}
        cancelLabel={t('humanResource.common.cancel')}
      />
    </div>
  );
}