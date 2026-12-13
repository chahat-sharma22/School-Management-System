"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import {
  createDisableReason,
  listDisableReasons,
  updateDisableReason,
  deleteDisableReason,
} from '@/lib/api/student-info/disable-reasons';
import { FaBan } from "react-icons/fa6";
import toast from 'react-hot-toast';
import Toast from '@/components/ui/Toast';
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getCurrentTenantId } from "@/lib/utils";


export default function DisableReasonPage() {
  const { t } = useTranslation();
  const [reason, setReason] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [disableReasons, setDisableReasons] = useState<{ id: number; reason: string }[]>([]);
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

  const fetchDisableReasons = async (page = 1, size = 10): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await listDisableReasons(page, size);
      const records = res?.result?.records || [];
      const total = res?.result?.total || 0;
      setDisableReasons(records);
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch reasons');
    } finally {
      setLoading(false);
    }
  };


  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null; ``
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
              ["reason", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };

  useEffect(() => {
    fetchDisableReasons(currentPage, pageSize);
  }, [currentPage, pageSize]);

  const filteredDisableReasons = useMemo(() => {
    if (!search.trim()) return disableReasons;
    return disableReasons.filter((item) =>
      item.reason?.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, disableReasons]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim() === "") return;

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
      await createDisableReason(reason);
      await fetchDisableReasons(1, pageSize);
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("studentInformation.disableReason.Disable reason added!")}
          subText={reason}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setReason("");
      setCurrentPage(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create reason');
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to add disable reason."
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
      await updateDisableReason(editingId, reason);
      setDisableReasons(prev =>
        prev.map(r => (r.id === editingId ? { ...r, reason } : r))
      );
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("studentInformation.disableReason.Disable reason updated!")}
          subText={reason}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setIsEditMode(false);
      setEditingId(null);
      setReason("");
    } catch (e) {
      setError(e instanceof Error ? e.message : t("studentInformation.disableReason.Failed to update reason"));
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.disableReason.Failed to update disable reason.")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
      setUpdateModalOpen(false);
    }
  };

  const handleDelete = (idx: number) => {
    setDeleteIndex(idx);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (deleteIndex === null) return;
    const id = disableReasons[deleteIndex].id;
    const deletedReason = disableReasons[deleteIndex].reason;

    setLoading(true);
    setError(null);
    try {
      await deleteDisableReason(id);
      setDisableReasons(prev => prev.filter(r => r.id !== id));
      setTotalItems(prev => prev - 1);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.disableReason.Disable reason deleted!")}
          subText={deletedReason}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete reason');
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.disableReason.Failed to delete disable reason.")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteIndex(null);
    }
  };

  const handleEdit = (idx: number) => {
    const item = disableReasons[idx]; disableReasons
    setReason(item.reason);
    setIsEditMode(true);
    setEditingId(item.id);
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setEditingId(null);
    setReason("");
  };

  const columns = [
    {
      header: t("studentInformation.disableReason.Reason"),
      accessor: "reason",
      cell: (_: unknown, row: { id: number; reason: string }) => (
        <div className="text-sm capitalize">{row.reason}</div>
      ),
    },
    {
      header: t("studentInformation.disableReason.Action"),
      accessor: "action",
      cell: (_: unknown, row: { id: number; reason: string }) => {
        const rowIndex = disableReasons.findIndex(r => r.id === row.id);
        return (
          <div className="flex items-center gap-4">
            <button title={t("studentInformation.disableReason.Edit")} onClick={() => handleEdit(rowIndex)}>
              <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
            </button>
            <button title={t("studentInformation.disableReason.Delete")} onClick={() => handleDelete(rowIndex)} disabled={loading}>
              <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <FaBan size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium text-gray-800">
              {isEditMode
                ? t("studentInformation.disableReason.Edit Disable Reason")
                : t("studentInformation.disableReason.Add Disable Reason")}
            </h2>
            <p className="text-[12.5px] text-gray-400 mt-1.5">
              {t("studentInformation.disableReason.Disable reason for student")}
              {t("studentInformation.disableReason.Disable reason for student")}
            </p>
          </div>
        </div>
        <form onSubmit={handleSave} className="p-4 flex flex-col gap-4 items-center">
          <Flex gap={4} className="w-full items-end">
            <FormField label={t("studentInformation.disableReason.name")} className="flex-1">
              <Input
                placeholder={t("studentInformation.disableReason.Enter Disable reason")}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </FormField>
            <div className="pt-5 flex gap-2">
              <button
                type="submit"
                disabled={loading}
                className={`bg-[#4E99AD] text-white px-4 py-1.5 rounded-md ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {isEditMode
                  ? loading
                    ? t("common.updating")
                    : t("common.update")
                  : loading
                    ? t("common.saving")
                    : t("common.save")}
              </button>
              {isEditMode && (
                <button
                  onClick={handleCancelEdit}
                  className="bg-gray-500 text-white px-4 py-1.5 rounded-md"
                >
                  {t("common.cancel")}
                </button>
              )}
            </div>
          </Flex>
        </form>
      </section>
      <div ref={tableRef} className="table-print-container">
        <CommonTable
          subTitle={t("studentInformation.disableReason.Reasons to disable the staff")}
          icon={<FaBan size={22} />}
          columns={columns}
          data={filteredDisableReasons}
          title={t("studentInformation.disableReason.Disable Reasons List")}
          titleRight={(
            <div className="flex items-center justify-between w-full max-w-md">
              <ExportMenu
                model="school.disable_reason"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={[
                  "reason"
                ]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildExportFilters(search)}
                disabled={loading || totalItems === 0}
              />
            </div>
          )}
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={totalItems}
          onPageChange={(page) => fetchDisableReasons(page, pageSize)}
          onPageSizeChange={(size) => fetchDisableReasons(1, size)}
          loading={loading}
        />
      </div>
      {loading && <div className="text-center text-gray-500">{t("studentInformation.disableReason.Loading...")}</div>}
      {error && <div className="text-center text-red-500">{error}</div>}

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("studentInformation.disableReason.Are you sure?")}
        message={t("studentInformation.disableReason.This action will delete the disable reason.")}
        confirmLabel={t("studentInformation.disableReason.Yes, delete it")}
        cancelLabel={t("studentInformation.disableReason.Cancel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={confirmUpdate}
        title={t("studentInformation.disableReason.Are you sure?")}
        message={t("studentInformation.disableReason.This action will update the disable reason.")}
        confirmLabel={t("studentInformation.disableReason.Yes, update it")}
        cancelLabel={t("studentInformation.disableReason.Cancel")}
        type="save"
      />
    </Stack>
  );
}