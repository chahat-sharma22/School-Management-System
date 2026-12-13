"use client";

import React, { useState, useEffect, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import {
  createDesignation,
  listDesignations,
  listDesignationsOriginal,
  updateDesignation,
  deleteDesignation
} from "@/lib/api/human-resource/designation";
import { toast } from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { ImUser } from "react-icons/im";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

export default function DesignationPage() {
  const { t } = useTranslation();
  const [designation, setDesignation] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [originalName, setOriginalName] = useState("");
  const [formErrors, setFormErrors] = useState<{ name?: string }>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [allDesignations, setAllDesignations] = useState<{ id: number; name: string }[]>([]);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Human Resource", "Designation")

   const fetchDesignations = async (page: number = 1, size: number = pageSize): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const offset = (page - 1) * size;
      console.log(`Loading designations: page=${page}, pageSize=${size}, offset=${offset}`);
      const response = await listDesignations({ offset, limit: size });
      console.log("API response:", JSON.stringify(response, null, 2));
      let records = Array.isArray(response.result) ? response.result : [];

      // Client-side sorting by id DESC as fallback
      records = records.sort((a: any, b: any) => (b.id || 0) - (a.id || 0));

      console.log("Processed designations:", JSON.stringify(records, null, 2));
      setAllDesignations(records);
      setTotalItems(response.count || records.length);
      setCurrentPage(page);
      setPageSize(size);
      if (records.length === 0 && response.count === 0) {
        setError(t('humanResource.designation.states.empty'));
      } else if (records.length === 0 && response.count > 0) {
        setError(
          t('humanResource.common.pageEmpty', { page, total: response.count })
        );
      } else if (records.length > 0 && !records[0].name) {
        setError(t('humanResource.common.incompleteData'));
      }
    } catch (e: any) {
      console.error("Error loading designations:", e);
      setError(t('humanResource.designation.toast.loadFailed'));
      toast.custom((toastItem) => (
        <Toast
          type="error"
          message={t('humanResource.designation.toast.loadFailed')}
          subText={e?.message || ""}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
      setAllDesignations([]);
      setTotalItems(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDesignations(currentPage, pageSize);
  }, [pageSize]);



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


  const filteredDesignations = allDesignations.filter(
    (item) => !search.trim() || item.name?.toLowerCase().includes(search.toLowerCase())
  );

  const validate = () => {
    const errors: { name?: string } = {};
    if (!designation.trim()) {
      errors.name = t('humanResource.designation.form.validation.nameRequired');
    } else if (!/^[A-Za-z0-9 _()-]+$/.test(designation)) {
      errors.name = t('humanResource.designation.form.validation.namePattern');
    }
    return errors;
  };

  const handleSave = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    if (isEditMode && editingId && designation.trim() !== originalName.trim()) {
      setUpdateModalOpen(true);
    } else if (!isEditMode) {
      await performCreate();
    }
  };

  const performCreate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await createDesignation(designation);

      let newRecord = null;
      if (res && res.result && Array.isArray(res.result) && res.result.length > 0) {
        newRecord = res.result[0];
      } else if (res && res.result && typeof res.result === "object") {
        newRecord = res.result;
      } else if (Array.isArray(res) && res.length > 0) {
        newRecord = res[0];
      }

      if (newRecord) {
        setAllDesignations((prev) => [newRecord, ...prev]);
      }

      toast.custom((toastItem) => (
        <Toast type="info" message={t('humanResource.designation.toast.created')} subText={designation} onClose={() => toast.dismiss(toastItem.id)} />
      ));
      setDesignation("");
      setFormErrors({});
      await fetchDesignations(1, pageSize); // Reset to page 1 to show newest record
    } catch (e: any) {
      setError(e instanceof Error ? e.message : t('humanResource.common.createFailed'));
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to add designation."
      //     onClose={() => toast.dismiss(t.id)}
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
      await updateDesignation(editingId, designation);
      setAllDesignations((prev) => prev.map((r) => (r.id === editingId ? { ...r, name: designation } : r)));
      toast.custom((toastItem) => (
        <Toast
          type="success"
          message={t('humanResource.designation.toast.updated')}
          subText={designation}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
      setIsEditMode(false);
      setEditingId(null);
      setDesignation("");
      setOriginalName("");
      setFormErrors({});
      await fetchDesignations(1, pageSize); // Reset to page 1 to show updated record
    } catch (e: any) {
      setError(e instanceof Error ? e.message : t('humanResource.common.updateFailed'));
      toast.custom((toastItem) => (
        <Toast type="error" message={t('humanResource.designation.toast.updateFailed')} onClose={() => toast.dismiss(toastItem.id)} />
      ));
    } finally {
      setLoading(false);
      setUpdateModalOpen(false);
    }
  };

  const handleEdit = (idx: number): void => {
    const item = allDesignations[idx];
    setDesignation(item.name);
    setOriginalName(item.name);
    setIsEditMode(true);
    setEditingId(item.id);
    setFormErrors({});
  };

  const handleCancelEdit = (): void => {
    setIsEditMode(false);
    setEditingId(null);
    setDesignation("");
    setOriginalName("");
    setFormErrors({});
  };

  const handleDelete = (idx: number): void => {
    setDeleteIndex(idx);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async (): Promise<void> => {
    if (deleteIndex === null) return;
    const id = allDesignations[deleteIndex].id;
    const deletedName = allDesignations[deleteIndex].name;
    setLoading(true);
    setError(null);
    try {
      await deleteDesignation(id);
      setAllDesignations((prev) => prev.filter((r) => r.id !== id));
      toast.custom((toastItem) => (
        <Toast type="error" message={t('humanResource.designation.toast.deleted')} subText={deletedName} onClose={() => toast.dismiss(toastItem.id)} />
      ));
      await fetchDesignations(currentPage, pageSize);
    } catch (e: any) {
      setError(e instanceof Error ? e.message : "Failed to delete designation");
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message={e instanceof Error ? e.message : "Failed to delete designation"}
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
      header: <span className="text-xs whitespace-nowrap">{t('humanResource.common.sno')}</span>,
      accessor: "index",
      className: "text-center w-8 font-semibold",
      cell: (_: unknown, row: any) => (currentPage - 1) * pageSize + allDesignations.indexOf(row) + 1
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t('humanResource.designation.table.name')}</span>,
      accessor: "name",
      cell: (_: unknown, row: { id: number; name: string }) => (
        <div className="text-sm capitalize">{row.name || "-"}</div>
      )
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t('humanResource.common.action')}</span>,
      accessor: "action",
      cell: (_: unknown, row: { id: number; name: string }) => {
        const rowIndex = allDesignations.findIndex((r: { id: number; name: string }) => r.id === row.id);
        return (
          <div className="flex items-center gap-4">
            {actions?.includes("EDIT") && (
              <button type="button" title={t('humanResource.common.edit')} className="cursor-pointer" onClick={() => handleEdit(rowIndex)}>
              <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
            </button>
          )}
            {actions?.includes("DELETE") && (
              <button type="button" title={t('humanResource.common.delete')} className="cursor-pointer" onClick={() => handleDelete(rowIndex)}>
              <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
            </button>
          )}
          </div>
        );
      }
    }
  ];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <ImUser size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {isEditMode ? t('humanResource.designation.titleEdit') : t('humanResource.designation.titleAdd')}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t('humanResource.designation.subtitle')}</div>
          </div>
        </div>
        <form onSubmit={handleSave} className="max-w-screen-2xl w-full p-4 flex flex-col gap-4 items-center">
          <Flex gap={4} className="w-full items-end">
            <FormField label={t('humanResource.designation.form.nameLabel')} className="flex-1">
              <Input
                placeholder={t('humanResource.designation.form.namePlaceholder')}
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full h-10"
              />
              {formErrors.name && <p className="text-sm text-red-500 mt-1">{formErrors.name}</p>}
            </FormField>
            <div className="mt-3 pt-3 flex gap-2">
              <button
                type="submit"
                disabled={loading || (isEditMode && designation.trim() === originalName.trim())}
                className={`px-4 py-1.5 rounded-md ${
                  loading || (isEditMode && designation.trim() === originalName.trim())
                    ? "bg-[#4E99AD] text-white cursor-not-allowed"
                    : "bg-[#4E99AD] text-white hover:bg-[#4E99AD]"
                }`}
              >
                {loading ? (isEditMode ? t('humanResource.common.updating') : t('humanResource.common.saving')) : isEditMode ? actions?.includes("EDIT") && (t('humanResource.common.update')) : actions?.includes("ADD") && (t('humanResource.common.save'))}
              </button>
              {isEditMode && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="bg-gray-400 text-white px-4 py-1.5 rounded-md hover:bg-gray-600"
                >
                  {t('humanResource.common.cancel')}
                </button>
              )}
            </div>
          </Flex>
        </form>
      </section>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <ImUser size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t('humanResource.designation.listTitle')}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t('humanResource.designation.listSubtitle')}</div>
            </div>
          </div>
          <div className="w-full md:w-auto max-w-lg">
          <div className="flex items-center justify-between w-full max-w-md">
              <Input
                placeholder={t('humanResource.designation.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10"
              />
              <ExportMenu
            model="school.designation"
            userId={Number(localStorage.getItem("userId")) || 1}
            fields={[
              "name"
            ]}
            options={["csv", "excel", "pdf", "print"]}
            tableRef={tableRef}
            filters={buildExportFilters(search)}
            disabled={loading || filteredDesignations.length === 0}
          />
            </div>
          </div>
        </Flex>
        <div className="p-4">
          {error && <div className="text-red-600 mb-4">{error}</div>}
          <div ref={tableRef} className="table-print-container">
          {actions?.includes("VIEW") && (
            <CommonTable
            columns={columns}
            data={filteredDesignations}
            loading={loading}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={(page) => fetchDesignations(page, pageSize)}
            onPageSizeChange={(size) => {
              setPageSize(size);
              fetchDesignations(1, size);
            }}
            // pageSizeOptions={[10, 20, 50, 100]}
            className="min-w-[600px] divide-y divide-gray-200 text-xs sm:text-sm"
          />
          )}
          </div>
          {/* {filteredDesignations.length > 0 && (
            <div className="text-xs text-gray-500 mt-4">
              {t('humanResource.common.recordsRange', { from: (currentPage - 1) * pageSize + 1, to: Math.min(currentPage * pageSize, totalItems), total: totalItems })}
            </div>
          )} */}
          {/* {filteredDesignations.length === 0 && !loading && (
            <div className="text-center py-8 text-gray-400">
              <div>No data available in table</div>
              <div className="mt-4">
                <span className="text-green-700">&larr; Add new record or search with different criteria.</span>
              </div>
            </div>
          )} */}
        </div>
      </section>
      {loading && <div className="text-center text-gray-500">{t('humanResource.common.loading')}</div>}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t('humanResource.common.confirmDeleteTitle')}
        message={t('humanResource.designation.confirmDeleteMessage')}
        confirmLabel={t('humanResource.common.yesDelete')}
        cancelLabel={t('humanResource.common.cancel')}
        type="delete"
      />
      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={confirmUpdate}
        title={t('humanResource.common.confirmUpdateTitle')}
        message={t('humanResource.designation.confirmUpdateMessage')}
        confirmLabel={t('humanResource.common.yesUpdate')}
        cancelLabel={t('humanResource.common.cancel')}
        type="save"
      />
    </Stack>
  );
}
