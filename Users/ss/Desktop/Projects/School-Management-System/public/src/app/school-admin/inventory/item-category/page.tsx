"use client";

import React, { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import FormInput from "@/shared/core/FormInput";
import { MdInventory } from "react-icons/md";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useForm, SubmitHandler, Controller } from "react-hook-form";
import * as Yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { useTranslation } from "react-i18next";

import {
  fetchItemCategories,
  createItemCategory,
  updateItemCategory,
  deleteItemCategory,
} from "@/shared/services/inventory/itemCategory";
import { getCurrentTenantId } from "@/lib/utils";

// -----------------------------
// Interfaces
// -----------------------------
interface FormData {
  name: string;
  description?: string;
}

type ItemCategory = {
  id: number;
  name: string;
  description?: string;
};

// -----------------------------
// Validation Schema - will be created inside component to use translations
// -----------------------------

// -----------------------------
// Component
// -----------------------------
const InventoryAddPage: React.FC = () => {
  const { t } = useTranslation();
  
  // Validation Schema
  const schema: Yup.ObjectSchema<FormData> = Yup.object({
    name: Yup.string().required(t("inventory.itemCategory.form.validation.nameRequired")),
    description: Yup.string().optional(),
  });

  const [itemCategory, setItemCategory] = useState<ItemCategory[]>([]);
  const [filteredCategory, setFilteredCategory] = useState<ItemCategory[]>([]);
  const [paginatedData, setPaginatedData] = useState<ItemCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingItem, setEditingItem] = useState<ItemCategory | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [pendingEditData, setPendingEditData] = useState<FormData & { id?: number } | null>(null);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [totalItems, setTotalItems] = useState(0);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Inventory", "Item Category");
  const {
    control,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
    defaultValues: { name: "", description: "" },
  });

  // -----------------------------
  // Watch form values to detect if form is dirty
  // -----------------------------
  const watchedValues = watch();
  const isFormDirty = Object.values(watchedValues).some((val) => val && val !== "");

  // -----------------------------
  // Fetch Categories
  // -----------------------------
  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await fetchItemCategories();
      setItemCategory(data);
      setFilteredCategory(data);
      setTotalItems(data.length);
    } catch {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("inventory.itemCategory.toast.fetchFailed")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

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
              ["description", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };


  // -----------------------------
  // Search Filter
  // -----------------------------
  useEffect(() => {
    if (search.trim()) {
      const filtered = itemCategory.filter(
        (item) =>
          item.name.toLowerCase().includes(search.toLowerCase()) ||
          (item.description?.toLowerCase().includes(search.toLowerCase()) ?? false)
      );
      setFilteredCategory(filtered);
    } else {
      setFilteredCategory(itemCategory);
    }
  }, [search, itemCategory]);

  // -----------------------------
  // Pagination Logic
  // -----------------------------
  useEffect(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginated = filteredCategory.slice(startIndex, endIndex);
    setPaginatedData(paginated);
    setTotalItems(filteredCategory.length);
  }, [filteredCategory, currentPage, pageSize]);

  // -----------------------------
  // Create / Update
  // -----------------------------
  const onSubmit: SubmitHandler<FormData> = async (data) => {
    setLoading(true);
    try {
      if (isEditing && editingItem) {
        setPendingEditData({ id: editingItem.id, ...data });
        setSaveModalOpen(true);
      } else {
        await createItemCategory(data);
        toast.custom((toastId) => (
          <Toast
            type="success"
            message={t("inventory.itemCategory.toast.created")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
        loadCategories();
        reset();
      }
    } catch {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("inventory.itemCategory.toast.createFailed")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------
  // Confirm Update
  // -----------------------------
  const confirmSave = async () => {
    if (!pendingEditData) return;
    setLoading(true);
    try {
      await updateItemCategory(pendingEditData as any);
      toast.custom((toastId) => (
        <Toast
          type="success"
          message={t("inventory.itemCategory.toast.updated")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      loadCategories();
    } catch {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("inventory.itemCategory.toast.updateFailed")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
      setIsEditing(false);
      setSaveModalOpen(false);
      setEditingItem(null);
      setPendingEditData(null);
      reset({ name: "", description: "" });
    }
  };

  // -----------------------------
  // Delete
  // -----------------------------
  const openDeleteMode = (id: number) => {
    setDeleteId(id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setLoading(true);
    try {
      await deleteItemCategory(deleteId);
      toast.custom((toastId) => (
        <Toast
          type="success"
          message={t("inventory.itemCategory.toast.deleted")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      loadCategories();
    } catch {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("inventory.itemCategory.toast.deleteFailed")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteId(null);
    }
  };

  // -----------------------------
  // Edit Mode
  // -----------------------------
  const openEditMode = (item: ItemCategory) => {
    setIsEditing(true);
    setEditingItem(item);
    setValue("name", item.name);
    setValue("description", item.description || "");
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingItem(null);
    setPendingEditData(null);
    setSaveModalOpen(false);
    reset({ name: "", description: "" });
  };

  // -----------------------------
  // Table Columns
  // -----------------------------
  const columns: Column<ItemCategory>[] = [
    {
      header: t("inventory.itemCategory.table.name"),
      accessor: "name",
      cell: (v) => <span className="font-medium">{String(v ?? "")}</span>,
    },
    {
      header: t("inventory.itemCategory.table.description"),
      accessor: "description",
      cell: (v) => <span className="text-gray-600">{String(v ?? "-")}</span>,
    },
    {
      header: t("inventory.itemCategory.table.actions"),
      accessor: "actions",
      cell: (_, row) => (
        <div className="flex gap-3">
          {actions?.includes("EDIT") && <button
            onClick={() => openEditMode(row)}
            className="p-1 rounded hover:bg-gray-100 transition-colors"
            title={t("inventory.itemCategory.table.edit")}
          >
            <RiEdit2Fill size={20} className="text-gray-300 hover:text-green-500" />
          </button>}
          {actions?.includes("DELETE") && <button
            onClick={() => openDeleteMode(row.id)}
            className="p-1 rounded hover:bg-gray-100 transition-colors"
            title={t("inventory.itemCategory.table.delete")}
          >
            <RiDeleteBin5Fill size={20} className="text-gray-300 hover:text-red-500" />
          </button>}
        </div>
      ),
    },
  ];

  // -----------------------------
  // JSX
  // -----------------------------
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Form Section */}
      <section className="p-6 bg-white shadow-lg rounded-xl mb-6 max-w-7xl mx-auto">
        <div className="flex items-center mb-6">
          <div className="bg-blue-100 p-3 rounded-full mr-4">
            <MdInventory size={28} className="text-[#4E99AD]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              {isEditing ? t("inventory.itemCategory.form.editTitle") : t("inventory.itemCategory.form.addTitle")}
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              {isEditing ? t("inventory.itemCategory.form.editingSubtitle") : t("inventory.itemCategory.form.addSubtitle")}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Controller
            control={control}
            name="name"
            render={({ field }) => (
              <>
                <FormInput label={t("inventory.itemCategory.form.name")} required placeholder={t("inventory.itemCategory.form.namePlaceholder")} {...field} />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
              </>
            )}
          />
          <Controller
            control={control}
            name="description"
            render={({ field }) => (
              <>
                <FormInput label={t("inventory.itemCategory.form.description")} placeholder={t("inventory.itemCategory.form.descriptionPlaceholder")} {...field} />
                {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>}
              </>
            )}
          />

          <div className="col-span-2 flex gap-3 pt-2">
            {actions?.includes("ADD") && <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-lg font-medium bg-[#4E99AD] hover:bg-[#4E99AD] text-white"
            >
              {isEditing ? t("inventory.itemCategory.form.update") : t("inventory.itemCategory.form.add")}
            </button>}

            {(isEditing || isFormDirty) && (
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={loading}
                className="px-6 py-2.5 rounded-lg font-medium bg-gray-200 text-gray-700 hover:bg-gray-300"
              >
                {t("inventory.itemCategory.form.cancel")}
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
          <h2 className="text-lg font-semibold text-gray-900">{t("inventory.itemCategory.list.title")}</h2>
          <p className="text-[12.5px] text-gray-400">{t('inventory.itemCategory.list.subtitle')}</p>
        </div>
      </div>

      {/* Right: Search + Export */}
      <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
        <FormInput
          type="text"
          placeholder={t("inventory.itemCategory.list.searchPlaceholder")}
          value={search}
          onChange={(val: any) => setSearch(typeof val === "string" ? val : "")}
        />
        <ExportMenu
          model="school.inventory.item.category"
          userId={Number(localStorage.getItem("userId")) || 1}
          fields={["name", "description"]}
          options={["csv", "excel", "pdf", "print"]}
          tableRef={tableRef}
          filters={buildExportFilters(search)}
          disabled={loading || totalItems === 0}
        />
      </div>
    </div>

    {/* Table */}
    <div ref={tableRef} className="table-print-container">
      <CommonTable
        columns={columns}
        data={paginatedData}
        loading={loading}
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={setCurrentPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setCurrentPage(1);
        }}
        key={`item-category-table-${paginatedData.length}`}
      />
    </div>
  </div>
</section>


      {/* Modals */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title={t("inventory.itemCategory.confirm.deleteTitle")}
        message={t("inventory.itemCategory.confirm.deleteMessage")}
        confirmLabel={t("inventory.itemCategory.confirm.deleteConfirm")}
        cancelLabel={t("inventory.itemCategory.confirm.cancel")}
        type="delete"
        onConfirm={confirmDelete}
      />

      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        title={t("inventory.itemCategory.confirm.updateTitle")}
        message={t("inventory.itemCategory.confirm.updateMessage")}
        confirmLabel={t("inventory.itemCategory.confirm.updateConfirm")}
        cancelLabel={t("inventory.itemCategory.confirm.cancel")}
        type="save"
      />
    </div>
  );
};

export default InventoryAddPage;
