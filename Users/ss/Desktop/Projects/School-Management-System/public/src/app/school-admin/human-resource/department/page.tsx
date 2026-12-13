"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { LiaReadme } from "react-icons/lia";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import {
  createDepartment,
  listDepartments,
  listDepartmentsOriginal,
  updateDepartment,
  deleteDepartment,
} from '@/lib/api/human-resource/deparments';
import { toast } from 'react-hot-toast';
import Toast from '@/components/ui/Toast';
import ConfirmModal from '@/components/ui/ConfirmModal';
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

export default function DepartmentPage() {
  const { t } = useTranslation();
  const [department, setDepartment] = useState("");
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
  const actions = getModuleActions("Human Resource", "Department")

  const [allDepartments, setAllDepartments] = useState<
    { id: number; name: string }[]
  >([]);

  const fetchDepartments = async (page = 1, size = 10): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      // For now, use the original function to get all data
      const res = await listDepartmentsOriginal();

      // Handle different response formats
      let records = [];
      let total = 0;

      if (Array.isArray(res)) {
        records = res;
        total = res.length;
      } else if (res && res.result && Array.isArray(res.result)) {
        records = res.result;
        total = res.result.length;
      } else if (res && res.result && res.result.records) {
        records = res.result.records;
        total = res.result.total || res.result.records.length;
      } else {
        records = [];
        total = 0;
      }

      setAllDepartments(records);
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('humanResource.common.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments(currentPage, pageSize);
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
              ["name", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };


  const filteredDepartments = useMemo(() => {
    if (!search.trim()) return allDepartments;
    return allDepartments.filter((item) =>
      item.name?.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, allDepartments]);

  // Calculate paginated data
  const paginatedDepartments = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredDepartments.slice(startIndex, endIndex);
  }, [filteredDepartments, currentPage, pageSize]);

const handleSave = async (e: React.FormEvent): Promise<void> => {
  e.preventDefault();

  if (department.trim() === "") {
    setError(t("humanResource.department.form.nameRequired") || "Department name is required.");
    return;
  }

  if (isEditMode && editingId) {
    setUpdateModalOpen(true);
  } else {
    await performCreate();
  }
};


  const performCreate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await createDepartment(department);

      // Handle different response formats for create
      let newRecord = null;
      if (res && res.result && Array.isArray(res.result) && res.result.length > 0) {
        newRecord = res.result[0];
      } else if (res && res.result && typeof res.result === 'object' && res.result.id) {
        newRecord = res.result;
      } else if (Array.isArray(res) && res.length > 0) {
        newRecord = res[0];
      } else if (res && typeof res === 'object' && res.id) {
        newRecord = res;
      }

      // Always create a record with the department name, regardless of API response
      if (!newRecord || !newRecord.name) {
        // Generate a temporary ID
        const tempId = allDepartments.length > 0
          ? Math.max(...allDepartments.map(d => d.id)) + 1
          : 1;
        newRecord = {
          id: newRecord?.id || tempId,
          name: department
        };
      }

      // Ensure the record has the correct name (in case API returns different structure)
      newRecord = {
        ...newRecord,
        name: department // Always use the input value
      };

      // Add the new record to the beginning of the list
      setAllDepartments(prev => [newRecord, ...prev]);
      setTotalItems(prev => prev + 1);

      // If we're not on the first page, go to first page to see the new item
      if (currentPage !== 1) {
        setCurrentPage(1);
      }

      toast.custom((toastItem) => (
        <Toast
          type="info"
          message={t('humanResource.department.toast.created')}
          subText={department}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
      setDepartment("");

    } catch (e: any) {
      setError(e instanceof Error ? e.message : t('humanResource.common.createFailed'));
      // toast.custom((toastItem) => (
      //   <Toast
      //     type="error"
      //     message={t('humanResource.department.toast.createFailed')}
      //     onClose={() => toast.dismiss(toastItem.id)}
      //   />
      // ));
    } finally {
      setLoading(false);
    }
  };

  const confirmUpdate = async () => {
    if (!editingId) return;
    setLoading(true);
    setError(null);
    try {
      await updateDepartment(editingId, department);
      setAllDepartments(prev =>
        prev.map(r => (r.id === editingId ? { ...r, name: department } : r))
      );
      toast.custom((toastItem) => (
        <Toast
          type="success"
          message={t('humanResource.department.toast.updated')}
          subText={department}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
      setIsEditMode(false);
      setEditingId(null);
      setDepartment("");
      setOriginalName("");
    } catch (e: any) {
      setError(e instanceof Error ? e.message : t('humanResource.common.updateFailed'));
      toast.custom((toastItem) => (
        <Toast
          type="error"
          message={t('humanResource.department.toast.updateFailed')}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
    } finally {
      setLoading(false);
      setUpdateModalOpen(false);
    }
  };

  const handleEdit = (idx: number): void => {
    const item = paginatedDepartments[idx];
    setDepartment(item.name);
    setOriginalName(item.name);
    setIsEditMode(true);
    setEditingId(item.id);
  };

  const handleCancelEdit = (): void => {
    setIsEditMode(false);
    setEditingId(null);
    setDepartment("");
    setOriginalName("");
  };

  const handleDelete = (idx: number): void => {
    setDeleteIndex(idx);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async (): Promise<void> => {
    if (deleteIndex === null) return;
    const id = paginatedDepartments[deleteIndex].id;
    const deletedName = paginatedDepartments[deleteIndex].name;
    setLoading(true);
    setError(null);
    try {
      await deleteDepartment(id);
      setAllDepartments(prev => prev.filter(r => r.id !== id));
      setTotalItems(prev => prev - 1);
      toast.custom((toastItem) => (
        <Toast
          type="error"
          message={t('humanResource.department.toast.deleted')}
          subText={deletedName}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
    } catch (e: any) {
      setError(e instanceof Error ? e.message : 'Failed to delete department');
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to delete department."
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteIndex(null);
    }
  };

  const columns = [
    {
      header: t('humanResource.department.table.name'),
      accessor: "name",
      cell: (_: unknown, row: { id: number; name: string }) => (
        <div className="text-sm capitalize">{row.name}</div>
      ),
    },
    {
      header: t('humanResource.common.action'),
      accessor: "action",
      cell: (_: unknown, row: { id: number; name: string }) => {
        const rowIndex = paginatedDepartments.findIndex((r: { id: number; name: string }) => r.id === row.id);
        return (
          <div className="flex items-center gap-4">
            {actions?.includes("EDIT") && (
              <button
                type="button"
                title={t('humanResource.common.edit')}
                className="cursor-pointer"
                onClick={() => handleEdit(rowIndex)}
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
                onClick={() => handleDelete(rowIndex)}
              >
                <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <LiaReadme size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {isEditMode ? t('humanResource.department.titleEdit') : t('humanResource.department.titleAdd')}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t('humanResource.department.subtitle')}
            </div>
          </div>
        </div>
      <form
  onSubmit={handleSave}
  className="max-w-screen-2xl w-full p-4 flex flex-col gap-4 items-center"
>
  <Flex gap={4} className="w-full items-end">
    <FormField
      label={t("humanResource.department.form.nameLabel")}
      className="flex-1"
    >
      <Input
        placeholder={t("humanResource.department.form.namePlaceholder")}
        value={department}
        onChange={(e) => {
          setDepartment(e.target.value);
          if (error) setError(null); // clear field error when typing
        }}
        className={`${
          error ? "border-red-500 focus:border-red-600 focus:ring-red-600" : ""
        }`}
      />
      {error && (
        <p className="mt-1 text-sm text-red-600 font-medium">{error}</p>
      )}
    </FormField>

    <div className="pt-5 flex gap-2">
      <button
        type="submit"
        disabled={
          loading ||
          (isEditMode && department.trim() === originalName.trim())
        }
        className={`mt-1 px-4 py-1.5 rounded-md ${
          loading ||
          (isEditMode && department.trim() === originalName.trim())
            ? "bg-gray-400 text-gray-600 cursor-not-allowed"
            : "bg-[#4E99AD] text-white hover:bg-[#4E99AD]"
        }`}
      >
        {loading
          ? isEditMode
            ? t("humanResource.common.updating")
            : t("humanResource.common.saving")
          : isEditMode
          ? actions?.includes("EDIT") &&
            t("humanResource.common.update")
          : actions?.includes("ADD") && t("humanResource.common.save")}
      </button>

      {isEditMode && (
        <button
          type="button"
          onClick={handleCancelEdit}
          className="mt-1 bg-gray-500 text-white px-4 py-1.5 rounded-md hover:bg-gray-600"
        >
          {t("humanResource.common.cancel")}
        </button>
      )}
    </div>
  </Flex>
</form>

      </section>
      <section className="mt-4 max-w-screen-2xl w-full">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            {/* Left: Icon + Title + Subtitle */}
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 text-[#4E99AD] rounded-full p-3">
                <LiaReadme size={26} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {t("humanResource.department.listTitle")}
                </h2>
                <p className="text-[12.5px] text-gray-400">
                  {t("humanResource.department.listSubtitle")}
                </p>
              </div>
            </div>

            {/* Right: Search + Export */}
            <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
              <Input
                placeholder={t("humanResource.department.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10 placeholder:italic placeholder:text-gray-400/60 placeholder:font-normal"
              />
              <ExportMenu
                model="school.department"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={["name"]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildExportFilters(search)}
                disabled={loading || filteredDepartments.length === 0}
              />
            </div>
          </div>

          {/* Table */}
          <div ref={tableRef} className="table-print-container">
            {actions?.includes("VIEW") && (
              <CommonTable
              columns={columns}
              data={paginatedDepartments}
              loading={loading}
              loadingText={t("humanResource.common.loading")}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={filteredDepartments.length}
              onPageChange={(page) => setCurrentPage(page)}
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

      {/* {error && <div className="text-center text-red-500">{error}</div>} */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t('humanResource.common.confirmDeleteTitle')}
        message={t('humanResource.department.confirmDeleteMessage')}
        confirmLabel={t('humanResource.common.yesDelete')}
        cancelLabel={t('humanResource.common.cancel')}
        type="delete"
      />
      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={confirmUpdate}
        title={t('humanResource.common.confirmUpdateTitle')}
        message={t('humanResource.department.confirmUpdateMessage')}
        confirmLabel={t('humanResource.common.yesUpdate')}
        cancelLabel={t('humanResource.common.cancel')}
        type="save"
      />
    </Stack>
  );
}