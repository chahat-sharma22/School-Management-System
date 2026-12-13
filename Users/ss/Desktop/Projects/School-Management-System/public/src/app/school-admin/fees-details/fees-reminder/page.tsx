"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { MdShield } from "react-icons/md";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import {
  fetchFeesReminders,
  deleteFeesReminder,
  createFeesReminder,
  updateFeesReminder
} from "@/lib/api/fees-reminder";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

export default function FeesReminderPage() {
  const { t } = useTranslation();
  const [reminders, setReminders] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [filteredReminders, setFilteredReminders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [formMode, setFormMode] = useState<"add" | "edit">("add");
  const [selectedReminder, setSelectedReminder] = useState<any | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [form, setForm] = useState({ action: false, reminder_type: "before", days: 1 });
  const [formErrors, setFormErrors] = useState<{ reminder_type?: string; days?: string }>({});
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [error, setError] = useState("");
  const actions = getModuleActions("Fees Collection", "Fees Reminder");

  useEffect(() => {
    loadReminders();
  }, []);

  const loadReminders = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchFeesReminders(["id", "action", "reminder_type", "days"]);
      console.log("loadReminders response:", {
        result: data.result,
        count: data.count,
        isResultArray: Array.isArray(data.result)
      }); // Debug log
      const list = Array.isArray(data.result) ? data.result : [];
      // Client-side sorting as a fallback
      const sortedList = list
        .filter((item: any) => item.id !== undefined && item.id !== null)
        .sort((a: any, b: any) => Number(b.id) - Number(a.id));
      setReminders(sortedList);
      setFilteredReminders(sortedList.slice(0, pageSize)); // Initial page
      setTotalItems(data.count || sortedList.length);
      setCurrentPage(1);
      if (sortedList.length === 0) {
        setError(t("feesReminder.list.states.empty"));
      }
      // Log pagination state
      console.log("Pagination state:", { currentPage: 1, pageSize, totalItems: data.count || sortedList.length });
    } catch (e: any) {
      // console.error("loadReminders error:", e);
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to load reminders"
      //     subText={e?.message || "Unknown error"}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
      setReminders([]);
      setFilteredReminders([]);
      setTotalItems(0);
      setError(t("feesReminder.list.toast.loadFailed") + ": " + (e?.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Handle client-side pagination
    const offset = (currentPage - 1) * pageSize;
    const paginatedList = reminders.slice(offset, offset + pageSize);
    setFilteredReminders(
      search.trim()
        ? paginatedList.filter(
            (item: any) =>
              item.reminder_type?.toLowerCase().includes(search.toLowerCase()) ||
              String(item.days || "").includes(search)
          )
        : paginatedList
    );
    console.log("Client-side pagination:", { currentPage, pageSize, offset, paginatedItems: paginatedList.length });
  }, [currentPage, pageSize, reminders, search]);

  const handleAddNew = () => {
    setFormMode("add");
    setSelectedReminder(null);
    setForm({ action: false, reminder_type: "before", days: 1 });
    setFormErrors({});
  };

  const handleEdit = (item: any) => {
    setFormMode("edit");
    setSelectedReminder(item);
    setForm({ action: item.action, reminder_type: item.reminder_type, days: item.days });
    setFormErrors({});
  };

  const handleCancel = () => {
    setFormMode("add");
    setSelectedReminder(null);
    setForm({ action: false, reminder_type: "before", days: 1 });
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
      await deleteFeesReminder(deleteId);
      toast.custom((tTo) => (
        <Toast
          type="warning"
          message={t("feesReminder.list.toast.deleted")}
          subText={reminders.find((r) => r.id === deleteId)?.reminder_type || ""}
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
      await loadReminders();
    } catch (e: any) {
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to delete reminder"
      //     subText={e?.message || ""}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteId(null);
    }
  };

  const columns = [
    {
      header: <span className="text-xs whitespace-nowrap">{t("feesReminder.list.columns.sno")}</span>,
      accessor: "index",
      className: "text-center w-8 font-semibold",
      cell: (_: unknown, row: any) => (currentPage - 1) * pageSize + filteredReminders.indexOf(row) + 1
    },
    {
      header: t("feesReminder.list.columns.status"),
      accessor: "action",
      cell: (_: any, row: any) => (
        <div className="text-sm capitalize">
          <span className={row.action ? "text-green-600 font-semibold" : "text-gray-400"}>
            {row.action ? t("feesReminder.form.active") : t("common.inactive", { defaultValue: "Inactive" })}
          </span>
        </div>
      )
    },
    {
      header: t("feesReminder.list.columns.reminderType"),
      accessor: "reminder_type",
      cell: (_: any, row: any) => (
        <div className="text-sm capitalize">
          {row.reminder_type?.charAt(0).toUpperCase() + (row.reminder_type?.slice(1) || "")}
        </div>
      )
    },
    {
      header: t("feesReminder.list.columns.days"),
      accessor: "days",
      cell: (_: any, row: any) => <div className="text-sm">{row.days || "-"}</div>
    },
    {
      header: t("feesReminder.list.columns.action"),
      accessor: "action",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          {actions?.includes("EDIT") && (
            <button title={t("common.edit", { defaultValue: "Edit" })} onClick={() => handleEdit(row)} className="cursor-pointer">
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>
        )}
          {actions?.includes("DELETE") && (<button title={t("common.delete", { defaultValue: "Delete" })} onClick={() => handleDelete(row)} className="cursor-pointer">
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>)}
        </div>
      )
    }
  ];

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setCurrentPage(1); // Reset to first page on search
  };

  const validate = () => {
    const errors: any = {};
    if (!form.reminder_type) errors.reminder_type = t("feesReminder.form.validation.typeRequired");
    if (form.days < 1) errors.days = t("feesReminder.form.validation.daysMin");
    const duplicate = reminders.some(
      (r) =>
        r.reminder_type === form.reminder_type &&
        r.days === form.days &&
        (formMode === "add" || r.id !== selectedReminder?.id)
    );
    if (duplicate) errors.reminder_type = t("feesReminder.form.validation.duplicate");
    return errors;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      setForm((prev) => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
    } else {
      setForm((prev) => ({ ...prev, [name]: name === "days" ? Number(value) : value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    if (formMode === "edit" && selectedReminder) {
      setUpdateModalOpen(true);
    } else {
      await performCreate();
    }
  };

  const performCreate = async () => {
    setFormLoading(true);
    try {
      await createFeesReminder([form]);
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("feesReminder.form.toast.created")}
          subText={`${form.reminder_type} ${form.days} days`}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      handleCancel();
      await loadReminders();
    } catch (err: any) {
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to add Fees Reminder"
      //     subText={err?.message || ""}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setFormLoading(false);
    }
  };

  const confirmUpdate = async () => {
    if (!selectedReminder) return;
    setFormLoading(true);
    try {
      await updateFeesReminder(selectedReminder.id, form);
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("feesReminder.form.toast.updated")}
          subText={`${form.reminder_type} ${form.days} days`}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      handleCancel();
      await loadReminders();
    } catch (err: any) {
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to update Fees Reminder"
      //     subText={err?.message || ""}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setFormLoading(false);
      setUpdateModalOpen(false);
    }
  };

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <MdShield size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {formMode === "edit" ? t("feesReminder.form.titleEdit") : t("feesReminder.form.titleAdd")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("feesReminder.form.subtitle")}
            </div>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="max-w-screen-2xl w-full p-4 flex flex-col gap-4 items-center">
          <Flex gap={4} className="w-full items-end">
            <FormField label={t("feesReminder.form.status")} className="flex-1">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="action"
                  checked={form.action}
                  onChange={handleChange}
                  className="accent-[#4E99AD] w-4 h-4"
                />
                <span className="text-gray-800 text-sm">{t("feesReminder.form.active")}</span>
              </label>
            </FormField>
            <FormField label={t("feesReminder.form.type")} className="flex-1">
              <select
                name="reminder_type"
                value={form.reminder_type}
                onChange={handleChange}
                className="w-full text-sm h-10 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              >
                <option value="before">{t("feesReminder.form.typeBefore")}</option>
                <option value="after">{t("feesReminder.form.typeAfter")}</option>
              </select>
              {formErrors.reminder_type && <p className="text-sm text-red-500 mt-1">{formErrors.reminder_type}</p>}
            </FormField>
            <FormField label={t("feesReminder.form.days")} className="flex-1">
              <Input
                type="number"
                name="days"
                value={form.days}
                onChange={handleChange}
                placeholder={t("feesReminder.form.daysPlaceholder")}
                className="w-full h-10"
                min={1}
              />
              {formErrors.days && <p className="text-sm text-red-500 mt-1">{formErrors.days}</p>}
            </FormField>
            <div className="pt-3 flex gap-2">
              <button
                type="submit"
                disabled={formLoading}
                className={`mt-3 bg-[#4E99AD] text-white px-4 py-1.5 rounded-md ${formLoading ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                {formMode === "edit" ? actions?.includes("EDIT") && (formLoading ? t("common.saving", { defaultValue: "Saving..." }) : t("common.update", { defaultValue: "Update" })) : actions?.includes("ADD") && (formLoading ? t("common.saving", { defaultValue: "Saving..." }) : t("common.save", { defaultValue: "Save" }))}
              </button>
              {formMode === "edit" && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="mt-3 bg-gray-500 text-white px-4 py-1.5 rounded-md"
                >
                  {t("common.cancel", { defaultValue: "Cancel" })}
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
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t("feesReminder.list.title")}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("feesReminder.list.subtitle")}
              </div>
            </div>
          </div>
          <div className="w-full md:w-auto max-w-lg">
            <FormField>
              <Flex gap={4} className="items-end">
                <Input
                  placeholder={t("feesReminder.list.searchPlaceholder")}
                  value={search}
                  onChange={handleSearchChange}
                  className="w-full h-10"
                />
              </Flex>
            </FormField>
          </div>
        </Flex>
<div className="p-4">
  {error && <div className="text-red-600 mb-4">{error}</div>}
  
  <CommonTable
    columns={columns}
    data={filteredReminders}
    loading={loading}
    currentPage={currentPage}
    pageSize={pageSize}
    totalItems={totalItems}
    onPageChange={(page) => setCurrentPage(page)}
    onPageSizeChange={(size) => {
      setPageSize(size);
      setCurrentPage(1);
    }}
    // pageSizeOptions={[10, 20, 50, 100]}
    className="min-w-[600px] divide-y divide-gray-200 text-xs sm:text-sm"
  />
</div>

      </section>

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("feesReminder.list.confirm.deleteTitle")}
        message={t("feesReminder.list.confirm.deleteMessage")}
        confirmLabel={t("feesReminder.list.confirm.yesDelete")}
        cancelLabel={t("feesReminder.list.confirm.cancel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={confirmUpdate}
        title={t("feesReminder.list.confirm.updateTitle")}
        message={t("feesReminder.list.confirm.updateMessage")}
        confirmLabel={t("feesReminder.list.confirm.yesUpdate")}
        cancelLabel={t("feesReminder.list.confirm.cancel")}
        type="save"
      />
    </Stack>
  );
}
