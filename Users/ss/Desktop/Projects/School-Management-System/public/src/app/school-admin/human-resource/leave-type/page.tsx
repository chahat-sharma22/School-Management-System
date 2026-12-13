"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import {
  createLeaveType,
  listLeaveTypesOriginal,
  updateLeaveType,
  deleteLeaveType,
} from "@/lib/api/human-resource/leave-type";
import { toast } from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { LuFileType2 } from "react-icons/lu";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

export default function LeaveTypePage() {
  const { t } = useTranslation();
  const [leaveTypeName, setLeaveTypeName] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [originalName, setOriginalName] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Human Resource", "Leave Types")

  const [allLeaveTypes, setAllLeaveTypes] = useState<
    { id: number; name: string; description: string }[]
  >([]);

  // 🔹 Fetch all leave types
  const fetchLeaveTypes = async (page = 1, size = 10): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await listLeaveTypesOriginal();

      let records = [];
      let total = 0;

      if (Array.isArray(res)) {
        records = res;
        total = res.length;
      } else if (res?.result?.records) {
        records = res.result.records;
        total = res.result.total || res.result.records.length;
      } else if (res?.result && Array.isArray(res.result)) {
        records = res.result;
        total = res.result.length;
      }

      setAllLeaveTypes(records);
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("humanResource.common.loadFailed"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaveTypes(currentPage, pageSize);
  }, []);

  // 🔹 Export filters
  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) filters.push(["tenant", "=", Number(tenantId)]);
    if (search) {
      filters.push([
        "AND",
        [
          ["tenant", "=", Number(tenantId)],
          ["OR", ["name", "ilike", `%${search}%`]],
        ],
      ]);
    }
    return filters;
  };

  // 🔹 Filtered + Paginated Data
  const filteredLeaveTypes = useMemo(() => {
    if (!search.trim()) return allLeaveTypes;
    return allLeaveTypes.filter((item) =>
      item.name?.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, allLeaveTypes]);

  const paginatedLeaveTypes = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredLeaveTypes.slice(startIndex, startIndex + pageSize);
  }, [filteredLeaveTypes, currentPage, pageSize]);

  // 🔹 CRUD Handlers
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveTypeName.trim()) return;
    if (isEditMode && editingId) setUpdateModalOpen(true);
    else await performCreate();
  };

  const performCreate = async () => {
    setLoading(true);
    try {
      await createLeaveType(leaveTypeName);
      await fetchLeaveTypes(1, pageSize);
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("humanResource.leaveType.toast.created")}
          subText={leaveTypeName}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setLeaveTypeName("");
      setCurrentPage(1);
    } catch (err){
      console.log(err);
      // toast.custom((tItem) => (
      //   <Toast
      //     type="error"
      //     message={t("humanResource.leaveType.toast.createFailed")}
      //     onClose={() => toast.dismiss(tItem.id)}
      //   />
      // ));
    } finally {
      setLoading(false);
    }
  };

  const confirmUpdate = async () => {
    if (!editingId) return;
    setLoading(true);
    try {
      await updateLeaveType(editingId, leaveTypeName);
      setAllLeaveTypes((prev) =>
        prev.map((r) => (r.id === editingId ? { ...r, name: leaveTypeName } : r))
      );
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("humanResource.leaveType.toast.updated")}
          subText={leaveTypeName}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setIsEditMode(false);
      setEditingId(null);
      setLeaveTypeName("");
      setOriginalName("");
    } catch {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("humanResource.leaveType.toast.updateFailed")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
      setUpdateModalOpen(false);
    }
  };

  const handleEdit = (idx: number) => {
    const item = paginatedLeaveTypes[idx];
    setLeaveTypeName(item.name);
    setOriginalName(item.name);
    setIsEditMode(true);
    setEditingId(item.id);
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setEditingId(null);
    setLeaveTypeName("");
    setOriginalName("");
  };

  const handleDelete = (idx: number) => {
    setDeleteIndex(idx);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (deleteIndex === null) return;
    const id = paginatedLeaveTypes[deleteIndex].id;
    const deletedName = paginatedLeaveTypes[deleteIndex].name;
    setLoading(true);
    try {
      await deleteLeaveType(id);
      setAllLeaveTypes((prev) => prev.filter((r) => r.id !== id));
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("humanResource.leaveType.toast.deleted")}
          subText={deletedName}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } catch {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("humanResource.leaveType.toast.deleteFailed")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteIndex(null);
    }
  };

  // 🔹 Table Columns
  const columns = [
    {
      header: t("humanResource.leaveType.table.name"),
      accessor: "name",
      cell: (_: unknown, row: { name: string }) => (
        <div className="text-sm capitalize">{row.name}</div>
      ),
    },
    {
      header: t("humanResource.common.action"),
      accessor: "action",
      cell: (_: unknown, row: { id: number; name: string }) => {
        const rowIndex = paginatedLeaveTypes.findIndex((r) => r.id === row.id);
        return (
          <div className="flex items-center gap-4">
            {actions?.includes("EDIT") && (
              <button title={t("humanResource.common.edit")} onClick={() => handleEdit(rowIndex)}>
                <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
              </button>
            )}
            {actions?.includes("DELETE") && (
              <button title={t("humanResource.common.delete")} onClick={() => handleDelete(rowIndex)}>
                <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  // 🔹 JSX Layout
  return (
    <Stack gap={6}>
      {/* --- Add/Edit Form --- */}
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <LuFileType2 size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {isEditMode
                ? t("humanResource.leaveType.titleEdit")
                : t("humanResource.leaveType.titleAdd")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("humanResource.leaveType.subtitle")}
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="max-w-screen-2xl w-full p-4 flex flex-col gap-4 items-center"
        >
          <Flex gap={4} className="w-full items-end">
            <FormField label={t("humanResource.leaveType.form.nameLabel")} className="flex-1">
              <Input
                placeholder={t("humanResource.leaveType.form.namePlaceholder")}
                value={leaveTypeName}
                onChange={(e) => setLeaveTypeName(e.target.value)}
              />
            </FormField>

            <div className="pt-6 flex gap-2">
              <button
                type="submit"
                disabled={
                  loading ||
                  (isEditMode && leaveTypeName.trim() === originalName.trim())
                }
                className={`px-4 py-1.5 rounded-md ${loading ||
                    (isEditMode && leaveTypeName.trim() === originalName.trim())
                    ? "bg-gray-100 text-gray-500 cursor-not-allowed"
                    : "bg-[#4E99AD] text-white hover:bg-[#4E99AD]"
                  }`}
              >
                {loading
                  ? isEditMode
                    ? t("humanResource.common.updating")
                    : t("humanResource.common.saving")
                  : isEditMode
                    ? actions?.includes("EDIT") && (t("humanResource.common.update"))
                    : actions?.includes("ADD") && (t("humanResource.common.save"))}
              </button>

              {isEditMode && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="bg-gray-300 text-white px-4 py-1.5 rounded-md hover:bg-gray-600"
                >
                  {t("humanResource.common.cancel")}
                </button>
              )}
            </div>
          </Flex>
        </form>
      </section>

      {/* --- Table Section --- */}
      <section className="mt-4 max-w-screen-2xl w-full">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 text-[#4E99AD] rounded-full p-3">
                <LuFileType2 size={26} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {t("humanResource.leaveType.listTitle")}
                </h2>
                <p className="text-[12.5px] text-gray-400">
                  {t("humanResource.leaveType.listSubtitle")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
              <Input
                placeholder={t("humanResource.leaveType.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10 placeholder:text-gray-400/60 placeholder:font-normal"
              />
              <ExportMenu
                model="school.leave_type"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={["name"]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildExportFilters(search)}
                disabled={loading || filteredLeaveTypes.length === 0}
              />
            </div>
          </div>

          {/* Table */}
          <div ref={tableRef} className="table-print-container">
            {actions?.includes("VIEW") && (
              <CommonTable
              columns={columns}
              data={paginatedLeaveTypes}
              loading={loading}
              loadingText={t("humanResource.common.loading")}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={filteredLeaveTypes.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
            )}
          </div>
        </div>
      </section>

      {loading && (
        <div className="text-center text-gray-500">
          {t("humanResource.common.loading")}
        </div>
      )}

      {/* --- Confirm Modals --- */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("humanResource.common.confirmDeleteTitle")}
        message={t("humanResource.leaveType.confirmDeleteMessage")}
        confirmLabel={t("humanResource.common.yesDelete")}
        cancelLabel={t("humanResource.common.cancel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={confirmUpdate}
        title={t("humanResource.common.confirmUpdateTitle")}
        message={t("humanResource.leaveType.confirmUpdateMessage")}
        confirmLabel={t("humanResource.common.yesUpdate")}
        cancelLabel={t("humanResource.common.cancel")}
        type="save"
      />
    </Stack>
  );
}
