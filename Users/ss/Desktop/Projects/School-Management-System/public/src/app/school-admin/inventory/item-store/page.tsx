"use client";

import React, { useState, useEffect, useRef } from "react";
import { MdInventory } from "react-icons/md";
import * as Yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useForm, SubmitHandler } from "react-hook-form";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import ConfirmModal from "@/components/ui/ConfirmModal";
import FormInput from "@/shared/core/FormInput";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";

import {
  fetchItemStores,
  createItemStore,
  editItemStore,
  deleteItemStore,
  ItemStore as ItemStoreType,
  ItemStoreCreateData,
  UpdateItemStorePayload,
} from "@/shared/services/inventory/itemStore";
import { getCurrentTenantId } from "@/lib/utils";

// ---------------- Types ----------------
interface FormValues {
  storeName: string;
  storeNumber?: string;
  description?: string;
}

const ItemStore: React.FC = () => {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [editingItem, setEditingItem] = useState<ItemStoreType | null>(null);
  const [items, setItems] = useState<ItemStoreType[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saveModalOpen, setSaveModal] = useState(false);
  const [pendingEditData, setPendingEditData] = useState<UpdateItemStorePayload | null>(null);
  const [search, setSearch] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [totalItems, setTotalItems] = useState(0);
  const tableRef = useRef<HTMLDivElement>(null);

  // ---------------- Form validation ----------------
  const schema: Yup.ObjectSchema<FormValues> = Yup.object({
    storeName: Yup.string().required(t("inventory.itemStore.form.validation.storeNameRequired")),
    storeNumber: Yup.string().optional(),
    description: Yup.string().optional(),
  });

  const {
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: yupResolver(schema),
    defaultValues: { storeName: "", storeNumber: "", description: "" },
  });

  // ---------------- Watch form fields to detect dirty state ----------------
  const watchedValues = watch();
  const isFormDirty = Object.values(watchedValues).some((val) => val && val !== "");

  // ---------------- Fetch data ----------------
  const fetchData = async (page = 1, size = 10, searchQuery = "") => {
    setLoading(true);
    try {
      const { data, total } = await fetchItemStores(page, size, searchQuery);
      setItems(data);
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (err) {
      console.error(err);
      toast.dismiss();
      toast.custom((toastId) => <Toast type="error" message={t("inventory.itemStore.toast.fetchFailed")} onClose={() => toast.dismiss(toastId.id)} />);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(currentPage, pageSize, search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, pageSize, search]);


  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)], ["active", "=", true]);
    }
    if (search) {
      filters.push(
        [
          "AND",
          [
            ["tenant", "=", Number(tenantId)],
            [
              "OR",
              ["name", "ilike", `%${search}%`],
              ["code", "ilike", `%${search}%`],
              ["description", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };

  // ---------------- Add / Edit Submit ----------------
  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    setLoading(true);
    try {
      const codeValue = data.storeNumber ?? "";

      if (isEditing && editingItem) {
        setPendingEditData({
          id: editingItem.id,
          name: data.storeName,
          code: codeValue,
          description: data.description ?? "",
          active: true,
        });
        setSaveModal(true);
        return;
      }

      const payload: ItemStoreCreateData = {
        name: data.storeName,
        code: codeValue,
        description: data.description ?? "",
      };

      const newId = await createItemStore(payload);

      setItems((prev) => [
        ...prev,
        {
          id: newId,
          storeName: data.storeName,
          storeNumber: codeValue,
          description: data.description ?? "",
          active: true,
        },
      ]);

      toast.dismiss();
      toast.custom((toastId) => <Toast type="success" message={t("inventory.itemStore.toast.created")} onClose={() => toast.dismiss(toastId.id)} />);
      reset();
    } catch (err) {
      console.error(err);
      toast.dismiss();
      toast.custom((toastId) => <Toast type="error" message={t("inventory.itemStore.toast.createFailed")} onClose={() => toast.dismiss(toastId.id)} />);
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Confirm Edit ----------------
  const confirmSave = async () => {
    if (!pendingEditData) return;
    setLoading(true);
    try {
      const updatedItem = await editItemStore(pendingEditData);

      setItems((prev) =>
        prev.map((item) =>
          item.id === updatedItem.id
            ? {
              ...item,
              storeName: updatedItem.name ?? "",
              storeNumber: updatedItem.code ?? "",
              description: updatedItem.description ?? "",
              active: updatedItem.active ?? true,
            }
            : item
        )
      );

      toast.dismiss();
      toast.custom((toastId) => <Toast type="success" message={t("inventory.itemStore.toast.updated")} onClose={() => toast.dismiss(toastId.id)} />);
    } catch (err) {
      console.error(err);
      toast.dismiss();
      toast.custom((toastId) => <Toast type="error" message={t("inventory.itemStore.toast.updateFailed")} onClose={() => toast.dismiss(toastId.id)} />);
    } finally {
      setPendingEditData(null);
      setIsEditing(false);
      setEditingItem(null);
      setSaveModal(false);
      setLoading(false);
      reset();
    }
  };

  // ---------------- Delete ----------------
  const openDeleteModal = (id: number) => {
    setDeleteId(id);
    setDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setLoading(true);
    try {
      const success = await deleteItemStore(deleteId);
      if (success) {
        setItems((prev) => prev.filter((i) => i.id !== deleteId));
        toast.dismiss();
        toast.custom((toastId) => <Toast type="success" message={t("inventory.itemStore.toast.deleted")} onClose={() => toast.dismiss(toastId.id)} />);
      }
    } catch (err) {
      console.error(err);
      toast.dismiss();
      toast.custom((toastId) => <Toast type="error" message={t("inventory.itemStore.toast.deleteFailed")} onClose={() => toast.dismiss(toastId.id)} />);
    } finally {
      setLoading(false);
      setDeleteModal(false);
      setDeleteId(null);
    }
  };

  // ---------------- Edit Mode ----------------
  const openEditMode = (item: ItemStoreType) => {
    setIsEditing(true);
    setEditingItem(item);
    setValue("storeName", item.storeName ?? "");
    setValue("storeNumber", item.storeNumber ?? "");
    setValue("description", item.description ?? "");
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingItem(null);
    setPendingEditData(null);
    setSaveModal(false);
    reset({ storeName: "", storeNumber: "", description: "" });
  };

  // ---------------- Table Columns ----------------
  const columns: Column<ItemStoreType>[] = [
    { header: t("inventory.itemStore.table.storeName"), accessor: "storeName", cell: (v) => String(v ?? "") },
    { header: t("inventory.itemStore.table.storeNumber"), accessor: "storeNumber", cell: (v) => String(v ?? "") },
    { header: t("inventory.itemStore.table.description"), accessor: "description", cell: (v) => String(v ?? "") },
    {
      header: t("inventory.itemStore.table.actions"),
      accessor: "actions",
      cell: (_: unknown, row: ItemStoreType) => (
        <div className="flex items-center gap-4">
          <button onClick={() => openEditMode(row)} type="button">
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>
          <button onClick={() => openDeleteModal(row.id)} type="button">
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>
        </div>
      ),
    },
  ];

  // ---------------- Render ----------------
  return (
    <>
      {/* Form */}
      <section className="mx-auto rounded-lg bg-white shadow max-w-screen w-full p-4">
        <div className="flex items-center">
          <div className="border rounded-full bg-blue-light text-[#4E99AD] p-3 mr-4">
            <MdInventory size={28} />
          </div>
          <div>
            <h1 className="font-saas text-2xl font-bold">{isEditing ? t("inventory.itemStore.form.editTitle") : t("inventory.itemStore.form.addTitle")}</h1>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {isEditing ? t("inventory.itemStore.form.editingSubtitle") : t("inventory.itemStore.form.addSubtitle")}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4">
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="w-full flex flex-col">
              <FormInput
                type="text"
                label={t("inventory.itemStore.form.storeName")}
                placeholder={t("inventory.itemStore.form.storeNamePlaceholder")}
                required
                value={watch("storeName")}
                onChange={(val) => setValue("storeName", String(val))}
              />
              {errors.storeName && <p className="text-red-500 text-xs mt-1">{errors.storeName.message}</p>}
            </div>

            <div className="w-full flex flex-col">
              <FormInput
                type="text"
                label={t("inventory.itemStore.form.storeNumber")}
                placeholder={t("inventory.itemStore.form.storeNumberPlaceholder")}
                value={watch("storeNumber")}
                onChange={(val) => setValue("storeNumber", String(val))}
              />
              {errors.storeNumber && <p className="text-red-500 text-xs mt-1">{errors.storeNumber.message}</p>}
            </div>
          </div>
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="w-full flex flex-col">
              <FormInput
                type="textarea"
                label={t("inventory.itemStore.form.description")}
                placeholder={t("inventory.itemStore.form.descriptionPlaceholder")}
                value={watch("description")}
                onChange={(val) => setValue("description", String(val))}
              />
              {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>}
            </div>
          </div>

          <div className="flex items-center justify-start mt-4">
            <button
              className={`bg-[#4E99AD] text-white px-4 py-1.5 rounded ${loading ? "opacity-60" : ""}`}
              disabled={loading}
              type="submit"
            >
              {loading ? t("inventory.itemStore.form.processing") : isEditing ? t("inventory.itemStore.form.save") : t("inventory.itemStore.form.addButton")}
            </button>

            {/* Cancel button appears if editing OR any field has value */}
            {(isEditing || isFormDirty) && (
              <button
                className="ml-4 bg-gray-200 text-gray-700 px-4 py-1.5 rounded"
                onClick={handleCancelEdit}
                disabled={loading}
                type="button"
              >
                {t("inventory.itemStore.form.cancel")}
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Table Section */}
      <section className="mt-4 max-w-screen-2xl w-full">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            {/* Left: Icon + Title + Subtitle */}
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 text-[#4E99AD] rounded-full p-3">
                <MdInventory size={28} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{t("inventory.itemStore.list.title")}</h2>
                <p className="text-[12.5px] text-gray-400">{t("inventory.itemStore.list.subtitle")}</p>
              </div>
            </div>

            {/* Right: Search + Export */}
            <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
              <FormInput
                type="text"
                placeholder={t("inventory.itemStore.list.searchPlaceholder")}
                value={search}
                onChange={(val) => setSearch(String(val))}
              />
              <ExportMenu
                model="school.inventory.item.store"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={["name", "description", "code"]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildExportFilters(search)}
                disabled={loading || totalItems === 0}
              />
            </div>
          </div>

          {/* Table */}
          <div ref={tableRef} className="table-print-container">
            <CommonTable<ItemStoreType>
              columns={columns}
              data={items}
              loading={loading}
              loadingText={t("inventory.itemStore.list.loading")}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={totalItems}
              onPageChange={(page) => fetchData(page, pageSize, search)}
              onPageSizeChange={(size) => fetchData(1, size, search)}
              key={`item-store-table-${items.length}`}
            />
          </div>
        </div>
      </section>


      {/* Delete Modal */}
      <ConfirmModal
        isOpen={deleteModal}
        onClose={() => setDeleteModal(false)}
        onConfirm={confirmDelete}
        title={t("inventory.itemStore.confirm.deleteTitle")}
        message={t("inventory.itemStore.confirm.deleteMessage")}
        confirmLabel={t("inventory.itemStore.confirm.deleteConfirm")}
        cancelLabel={t("inventory.itemStore.confirm.cancel")}
        type="delete"
      />

      {/* Save/Edit Modal */}
      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModal(false)}
        onConfirm={confirmSave}
        title={t("inventory.itemStore.confirm.editTitle")}
        message={t("inventory.itemStore.confirm.editMessage")}
        confirmLabel={t("inventory.itemStore.confirm.editConfirm")}
        cancelLabel={t("inventory.itemStore.confirm.cancel")}
        type="save"
      />
    </>
  );
};

export default ItemStore;
