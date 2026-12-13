"use client";

import React, { useEffect, useState, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { MdShield } from "react-icons/md";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import { createIncomeHead, fetchIncomeHeads, updateIncomeHead, deleteIncomeHead } from "@/lib/api/income";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";

export default function IncomeHeadPage() {
  const { t } = useTranslation();
  const [incomeHeads, setIncomeHeads] = useState<any[]>([]);
  const [filteredIncomeHeads, setFilteredIncomeHeads] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [formMode, setFormMode] = useState<"add" | "edit">("add");
  const [selectedHead, setSelectedHead] = useState<any | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });
  const [originalForm, setOriginalForm] = useState({ name: "", description: "" });
  const [formErrors, setFormErrors] = useState<{ name?: string; description?: string }>({});
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadIncomeHeads();
  }, [t]);


  const loadIncomeHeads = async () => {
    setLoading(true);
    try {
      const data = await fetchIncomeHeads(["id", "name", "description"], 0, 1000);

      const list = Array.isArray(data.result) ? data.result : [];
      setIncomeHeads(list);
      setFilteredIncomeHeads(list);
    } catch (e: any) {
      console.error("loadIncomeHeads error:", e);
      setIncomeHeads([]);
      setFilteredIncomeHeads([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setFormMode("add");
    setSelectedHead(null);
    setForm({ name: "", description: "" });
    setFormErrors({});
  };

  const handleEdit = (item: any) => {
    setFormMode("edit");
    setSelectedHead(item);
    const formData = { name: item.name || "", description: item.description || "" };
    setForm(formData);
    setOriginalForm(formData);
    setFormErrors({});
  };

  const handleCancel = () => {
    setFormMode("add");
    setSelectedHead(null);
    setForm({ name: "", description: "" });
    setOriginalForm({ name: "", description: "" });
    setFormErrors({});
  };

  const handleDelete = (item: any) => {
    setDeleteId(item.id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (deleteId === null) return;
    setLoading(true);
    try {
      await deleteIncomeHead(deleteId);
      toast.custom((tItem) => (
        <Toast
          type="warning"
          message={t("incomeHead.actions.deleted")}
          subText={incomeHeads.find((head) => head.id === deleteId)?.name || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      await loadIncomeHeads();
    } catch (e: any) {
      const msg = e?.message || "";
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("incomeHead.actions.deleteFailed")}
          subText={msg}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteId(null);
    }
  };

  const columns = [
    {
      header: t("incomeHead.columns.name"),
      accessor: "name",
      className: "w-1/3 text-xs",
      cell: (_: any, row: any) => <div className="text-sm capitalize">{row.name}</div>
    },
    {
      header: t("incomeHead.columns.description"),
      accessor: "description",
      className: "w-1/3 text-xs",
      cell: (_: any, row: any) => <div className="text-sm">{row.description}</div>
    },
    {
      header: t("incomeHead.columns.action"),
      accessor: "action",
      className: "w-1/3 text-xs",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          <button title={t("incomeHead.actions.edit")} onClick={() => handleEdit(row)} className="cursor-pointer">
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>
          <button title={t("incomeHead.actions.delete")} onClick={() => handleDelete(row)} className="cursor-pointer">
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>
        </div>
      )
    }
  ];

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const searchValue = e.target.value;
    setSearch(searchValue);
    setCurrentPage(1);
    if (!searchValue.trim()) {
      setFilteredIncomeHeads(incomeHeads);
    } else {
      setFilteredIncomeHeads(
        incomeHeads.filter((item: any) => item.name?.toLowerCase().startsWith(searchValue.toLowerCase()))
      );
    }
  };

  const validate = () => {
    const errors: any = {};
    if (!form.name.trim()) {
      errors.name = t("incomeHead.validation.nameRequired");
    } else if (!/^[A-Za-z0-9\s\-_,\/()]+$/.test(form.name)) {
      errors.name = t("incomeHead.validation.nameInvalid");
    }
    return errors;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    if (formMode === "edit" && selectedHead) {
      setUpdateModalOpen(true);
    } else {
      await performCreate();
    }
  };

  const performCreate = async () => {
    setFormLoading(true);
    try {
      await createIncomeHead({ name: form.name, description: form.description });
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("incomeHead.actions.added")}
          subText={form.name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      handleCancel();
      await loadIncomeHeads();
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("incomeHead.actions.addFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setFormLoading(false);
    }
  };

  const confirmUpdate = async () => {
    if (!selectedHead) return;
    setFormLoading(true);
    try {
      await updateIncomeHead(selectedHead.id, { name: form.name, description: form.description });
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("incomeHead.actions.updated")}
          subText={form.name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      handleCancel();
      await loadIncomeHeads();
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("incomeHead.actions.updateFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setFormLoading(false);
      setUpdateModalOpen(false);
    }
  };

  const hasFormChanged = () => {
    if (formMode !== "edit" || !selectedHead) return true;
    return form.name !== originalForm.name || form.description !== originalForm.description;
  };

  // Paginate data
  const paginatedData = filteredIncomeHeads.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <MdShield size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {formMode === "edit" ? t("incomeHead.editTitle") : t("incomeHead.addTitle")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("incomeHead.subtitle")}
            </div>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="max-w-screen-2xl w-full p-4 flex flex-col gap-4 items-center">
          <Flex gap={4} className="w-full items-end">
            <FormField label={t("incomeHead.form.nameLabel")} className="flex-1">
              <Input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder={t("incomeHead.form.namePlaceholder")}
                className="w-full h-10"
              />
              {formErrors.name && <p className="text-sm text-red-500 mt-1">{formErrors.name}</p>}
            </FormField>
            <FormField label={t("incomeHead.form.descriptionLabel")} className="flex-1">
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                className="w-full text-sm h-10 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD] resize-none"
                placeholder={t("incomeHead.form.descriptionPlaceholder")}
              />
            </FormField>
            <div className="pt-5 flex gap-2">
              <button
                type="submit"
                disabled={formLoading || (formMode === "edit" && !hasFormChanged())}
                className={`mt-1 bg-[#4E99AD] text-white px-4 py-2 rounded-md ${formLoading || (formMode === "edit" && !hasFormChanged()) ? "opacity-50 cursor-not-allowed" : "hover:bg-[#4E99AD]"}`}
              >
                {formMode === "edit"
                  ? formLoading
                    ? t("incomeHead.form.updating")
                    : t("incomeHead.form.update")
                  : formLoading
                    ? t("incomeHead.form.saving")
                    : t("incomeHead.form.save")}
              </button>
              {formMode === "edit" && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="mt-1 bg-gray-500 text-white px-4 py-1.5 rounded-md hover:bg-gray-600"
                >
                  {t("incomeHead.form.cancel")}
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
              <MdShield size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("incomeHead.listTitle")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("incomeHead.listSubtitle")}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="w-full md:w-80">
              <Input
                placeholder={t("incomeHead.search.placeholder")}
                value={search}
                onChange={handleSearchChange}
                className="w-full h-10"
              />
            </div>
            <div className="flex items-center gap-3">
              <ExportMenu
                model="school.income.head"
                userId={Number(localStorage.getItem('userId')) || 1}
                fields={["name", "description"]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                disabled={loading || filteredIncomeHeads.length === 0}
              />
            </div>
          </div>
        </Flex>
        <div className="p-4">
          {loading ? (
            <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("incomeHead.loading")}
            </div>
          ) : filteredIncomeHeads.length > 0 ? (
            <div ref={tableRef} className="table-print-container">
              <CommonTable
                columns={columns}
                data={paginatedData}
                loading={loading}
                currentPage={currentPage}
                pageSize={pageSize}
                totalItems={filteredIncomeHeads.length}
                onPageChange={(page) => setCurrentPage(page)}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("incomeHead.empty")}
            </div>
          )}
        </div>
      </section>

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("incomeHead.modal.deleteTitle")}
        message={t("incomeHead.modal.deleteMessage")}
        confirmLabel={t("incomeHead.modal.confirmDelete")}
        cancelLabel={t("incomeHead.modal.cancel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={confirmUpdate}
        title={t("incomeHead.modal.updateTitle")}
        message={t("incomeHead.modal.updateMessage")}
        confirmLabel={t("incomeHead.modal.confirmUpdate")}
        cancelLabel={t("incomeHead.modal.cancel")}
        type="save"
      />
    </Stack>
  );
}
