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
import { createExpenseHead, fetchExpenseHeads, updateExpenseHead, deleteExpenseHead } from "@/lib/api/expense";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";

export default function ExpenseHeadPage() {
  const { t } = useTranslation();
  const [expenseHeads, setExpenseHeads] = useState<any[]>([]);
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
  const [totalItems, setTotalItems] = useState(0);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadExpenseHeads(1, pageSize);
  }, [t]);


  const loadExpenseHeads = async (page = 1, size = 10) => {
    setLoading(true);
    const offset = (page - 1) * size;
    try {
      const data = await fetchExpenseHeads(["id", "name", "description"], offset, size);
      const list = Array.isArray(data.result) ? data.result : [];
      setExpenseHeads(list);
      setTotalItems(data.count || 0);
    } catch (e: any) {
      console.error("loadExpenseHeads error:", e);
      setExpenseHeads([]);
      setTotalItems(0);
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

  const hasFormChanged = () => form.name !== originalForm.name || form.description !== originalForm.description;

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
      await deleteExpenseHead(deleteId);
      toast.custom((tItem) => (
        <Toast
          type="warning"
          message={t("expenseHead.actions.deleted")}
          subText={expenseHeads.find((head) => head.id === deleteId)?.name || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      await loadExpenseHeads(currentPage, pageSize);
    } catch (e: any) {
      console.error("Delete failed:", e?.message);
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteId(null);
    }
  };

  const columns = [
    {
      header: t("expenseHead.columns.name"),
      accessor: "name",
      className: "w-1/3 text-xs",
      cell: (_: any, row: any) => <div className="text-sm capitalize">{row.name}</div>
    },
    {
      header: t("expenseHead.columns.description"),
      accessor: "description",
      className: "w-1/3 text-xs",
      cell: (_: any, row: any) => <div className="text-sm">{row.description}</div>
    },
    {
      header: t("expenseHead.columns.action"),
      accessor: "action",
      className: "w-1/3 text-xs",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          <button title={t("expenseHead.actions.edit")} onClick={() => handleEdit(row)} className="cursor-pointer">
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>
          <button title={t("expenseHead.actions.delete")} onClick={() => handleDelete(row)} className="cursor-pointer">
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>
        </div>
      )
    }
  ];

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const searchValue = e.target.value;
    setSearch(searchValue);
  };

  const validate = () => {
    const errors: any = {};
    if (!form.name.trim()) {
      errors.name = t("expenseHead.validation.nameRequired");
    } else if (!/^[A-Za-z0-9\s\-_,\/()]+$/.test(form.name)) {
      errors.name = t("expenseHead.validation.nameInvalid");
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
      await createExpenseHead({ name: form.name, description: form.description });
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("expenseHead.actions.added")}
          subText={form.name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      handleCancel();
      await loadExpenseHeads(currentPage, pageSize);
    } catch (err: any) {
      console.error("Create failed:", err?.message);
    } finally {
      setFormLoading(false);
    }
  };

  const confirmUpdate = async () => {
    if (!selectedHead) return;
    setFormLoading(true);
    try {
      await updateExpenseHead(selectedHead.id, { name: form.name, description: form.description });
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("expenseHead.actions.updated")}
          subText={form.name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      handleCancel();
      await loadExpenseHeads(currentPage, pageSize);
    } catch (err: any) {
      console.error("Update failed:", err?.message);
    } finally {
      setFormLoading(false);
      setUpdateModalOpen(false);
    }
  };

  return (
    <Stack gap={6}>
      {/* Form Section */}
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <MdShield size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans text-gray-800">
              {formMode === "edit" ? t("expenseHead.editTitle") : t("expenseHead.addTitle")}
            </h2>
            <p className="text-sm text-gray-400 mt-1.5">{t("expenseHead.subtitle")}</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-4 items-center w-full">
          <Flex gap={4} className="w-full items-end">
            <FormField label={t("expenseHead.form.nameLabel")} className="flex-1">
              <Input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder={t("expenseHead.form.namePlaceholder")}
                className="w-full h-10"
              />
              {formErrors.name && <p className="text-sm text-red-500 mt-1">{formErrors.name}</p>}
            </FormField>
            <FormField label={t("expenseHead.form.descriptionLabel")} className="flex-1">
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                className="w-full text-sm h-10 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD] resize-none"
                placeholder={t("expenseHead.form.descriptionPlaceholder")}
              />
            </FormField>
            <div className="pt-5 flex gap-2">
              <button
                type="submit"
                disabled={formLoading || (formMode === "edit" && !hasFormChanged())}
                className={`mt-1 bg-[#4E99AD] text-white px-4 py-2 rounded-md ${
                  formLoading || (formMode === "edit" && !hasFormChanged())
                    ? "opacity-50 cursor-not-allowed"
                    : "hover:bg-[#4E99AD]"
                }`}
              >
                {formMode === "edit"
                  ? formLoading
                    ? t("expenseHead.form.updating")
                    : t("expenseHead.form.update")
                  : formLoading
                    ? t("expenseHead.form.saving")
                    : t("expenseHead.form.save")}
              </button>
              {formMode === "edit" && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="mt-1 bg-gray-500 text-white px-4 py-1.5 rounded-md hover:bg-gray-600"
                >
                  {t("expenseHead.form.cancel")}
                </button>
              )}
            </div>
          </Flex>
        </form>
      </section>

      {/* List Section */}
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <MdShield size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans text-gray-800">{t("expenseHead.listTitle")}</h2>
              <p className="text-sm text-gray-400 mt-1.5">{t("expenseHead.listSubtitle")}</p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="w-full md:w-80">
              <Input
                placeholder={t("expenseHead.search.placeholder")}
                value={search}
                onChange={handleSearchChange}
                className="w-full h-10"
              />
            </div>
            <div className="flex items-center gap-3">
              <ExportMenu
                model="school.expense.head"
                userId={Number(localStorage.getItem('userId')) || 1}
                fields={["name", "description"]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                disabled={loading || expenseHeads.length === 0}
              />
            </div>
          </div>
        </Flex>
        <div className="p-4">
          {loading ? (
            <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("expenseHead.loading")}
            </div>
          ) : expenseHeads.length > 0 ? (
            <div ref={tableRef} className="table-print-container">
              <CommonTable
                columns={columns}
                data={
                  search
                    ? expenseHeads.filter((item) => item.name?.toLowerCase().startsWith(search.toLowerCase()))
                    : expenseHeads
                }
                loading={loading}
                currentPage={currentPage}
                pageSize={pageSize}
                totalItems={totalItems}
                onPageChange={(page) => {
                  setCurrentPage(page);
                  loadExpenseHeads(page, pageSize);
                }}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                  loadExpenseHeads(1, size);
                }}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("expenseHead.empty")}
            </div>
          )}
        </div>
      </section>

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("expenseHead.modal.deleteTitle")}
        message={t("expenseHead.modal.deleteMessage")}
        confirmLabel={t("expenseHead.modal.confirmDelete")}
        cancelLabel={t("expenseHead.modal.cancel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={confirmUpdate}
        title={t("expenseHead.modal.updateTitle")}
        message={t("expenseHead.modal.updateMessage")}
        confirmLabel={t("expenseHead.modal.confirmUpdate")}
        cancelLabel={t("expenseHead.modal.cancel")}
        type="save"
      />
    </Stack>
  );
}
