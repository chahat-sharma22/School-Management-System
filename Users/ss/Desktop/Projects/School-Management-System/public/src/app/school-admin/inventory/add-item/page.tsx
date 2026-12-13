"use client";

import { yupResolver } from "@hookform/resolvers/yup";
import React, { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import { MdInventory } from "react-icons/md";
import ConfirmModal from "@/components/ui/ConfirmModal";
import * as Yup from "yup";
import { useForm, SubmitHandler } from "react-hook-form";
import FormInput from "@/shared/core/FormInput";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { useTranslation } from "react-i18next";
import {
  fetchItems,
  fetchItemCategories,
  createItem,
  updateItem,
  deleteItem,
} from "@/shared/services/inventory/addItems";
import { getCurrentTenantId } from "@/lib/utils";

// ---------------- Types ----------------
type Items = {
  id: number;
  item: string;
  item_category: string;
  category_id: number;
  unit: string;
  description: string;
  available_quantity?: number;
  disabled?: boolean;
};

type ItemCategory = {
  id: number;
  name: string;
};
const AddItemPage = () => {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [editingItem, setEditingItem] = useState<Items | null>(null);
  const [items, setItems] = useState<Items[]>([]);
  const [allItems, setAllItems] = useState<Items[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saveModalOpen, setSaveModal] = useState(false);
  const [pendingEditData, setPendingEditData] = useState<any>(null);
  const [itemCategoryOptions, setItemCategoryOptions] = useState<ItemCategory[]>([]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Inventory", "Add Item");

  // ---------------- Validation Schema ----------------
  const schema = Yup.object().shape({
    item: Yup.string().required(t("inventory.addItem.form.validation.itemRequired")),
    item_category: Yup.string().required(t("inventory.addItem.form.validation.itemCategoryRequired")),
    unit: Yup.string().required(t("inventory.addItem.form.validation.unitRequired")),
    description: Yup.string(),
  });

  const {
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { item: "", item_category: "", unit: "", description: "" },
  });
  const watchedValues = watch();
  const isFormDirty = Object.values(watchedValues).some((val) => val && val !== "");
  useEffect(() => {
    const loadCategories = async () => {
      setLoading(true);
      try {
        const categories = await fetchItemCategories();
        setItemCategoryOptions(categories);
      } catch (err) {
        console.error("Failed to fetch categories:", err);
        toast.custom((toastId) => (
          <Toast type="error" message={t("inventory.addItem.toast.fetchCategoriesFailed")} onClose={() => toast.dismiss(toastId.id)} />
        ));
      } finally {
        setLoading(false);
      }
    };
    loadCategories();
  }, []);
  const loadItems = async () => {
    setLoading(true);
    try {
      const formatted = await fetchItems();
      setAllItems(formatted);
      setItems(formatted);
      setTotalItems(formatted.length);
    } catch (err) {
      console.error("Error fetching items:", err);
      toast.custom((toastId) => (
        <Toast type="error" message={t("inventory.addItem.toast.fetchItemsFailed")} onClose={() => toast.dismiss(toastId.id)} />
      ));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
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
              ["category.name", "ilike", `%${search}%`],
              ["unit", "ilike", `%${search}%`],
              ["description", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };


  useEffect(() => {
    let filtered = allItems;

    if (search) {
      const lowerSearch = search.toLowerCase();
      filtered = allItems.filter(
        (item) =>
          item.item.toLowerCase().includes(lowerSearch) ||
          item.description.toLowerCase().includes(lowerSearch) ||
          item.item_category.toLowerCase().includes(lowerSearch)
      );
    }
    setItems(filtered);
    setTotalItems(filtered.length);
    setCurrentPage(1);
  }, [search, allItems]);
  const onSubmit: SubmitHandler<any> = async (data) => {
    setLoading(true);
    try {
      if (isEditing && editingItem) {
        setPendingEditData({ id: editingItem.id, ...data });
        setSaveModal(true);
        return;
      }

      await createItem(data);
      toast.custom((toastId) => (
        <Toast type="success" message={t("inventory.addItem.toast.added")} onClose={() => toast.dismiss(toastId.id)} />
      ));
      reset();
      setSelectedCategory(null);
      await loadItems();
    } catch (err) {
      console.error("Error submitting:", err);
      toast.custom((toastId) => (
        <Toast type="error" message={t("inventory.addItem.toast.addFailed")} onClose={() => toast.dismiss(toastId.id)} />
      ));
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Confirm Edit ----------------
  const confirmSave = async () => {
    if (!pendingEditData) return;
    setLoading(true);
    try {
      await updateItem(pendingEditData);
      toast.custom((toastId) => (
        <Toast type="success" message={t("inventory.addItem.toast.updated")} onClose={() => toast.dismiss(toastId.id)} />
      ));
      setSaveModal(false);
      setIsEditing(false);
      setEditingItem(null);
      setPendingEditData(null);
      reset({ item: "", item_category: "", unit: "", description: "" });
      setSelectedCategory(null);
      await loadItems();
    } catch (err) {
      console.error("Error updating:", err);
      toast.custom((toastId) => (
        <Toast type="error" message={t("inventory.addItem.toast.updateFailed")} onClose={() => toast.dismiss(toastId.id)} />
      ));
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Edit Mode ----------------
  const openEditMode = (item: Items) => {
    setIsEditing(true);
    setEditingItem(item);
    reset({
      item: item.item,
      item_category: String(item.category_id),
      unit: item.unit,
      description: item.description || "",
    });
    setSelectedCategory(String(item.category_id));
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingItem(null);
    setPendingEditData(null);
    setSaveModal(false);
    reset({ item: "", item_category: "", unit: "", description: "" });
    setSelectedCategory(null);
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
      await deleteItem(deleteId);
      toast.custom((toastId) => (
        <Toast type="success" message={t("inventory.addItem.toast.deleted")} onClose={() => toast.dismiss(toastId.id)} />
      ));
      setDeleteModal(false);
      setDeleteId(null);
      await loadItems();
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Table Columns ----------------
  const columns: Column<Items>[] = [
    { header: t("inventory.addItem.table.item"), accessor: "item", cell: (v) => String(v ?? "") },
    { header: t("inventory.addItem.table.itemCategory"), accessor: "item_category", cell: (v) => String(v ?? "") },
    { header: t("inventory.addItem.table.unit"), accessor: "unit", cell: (v) => String(v ?? "") },
    { header: t("inventory.addItem.table.availableQuantity"), accessor: "available_quantity", cell: (v) => String(v ?? "0") },
    { header: t("inventory.addItem.table.description"), accessor: "description", cell: (v) => String(v ?? "") },
    {
      header: t("inventory.addItem.table.actions"),
      accessor: "actions",
      cell: (_: unknown, row: Items) => (
        <div className="flex gap-2">
          {actions?.includes("EDIT") && <button onClick={() => openEditMode(row)}>
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>}
          {actions?.includes("DELETE") && <button onClick={() => openDeleteModal(row.id)}>
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>}
        </div>
      ),
    },
  ];

  // ---------------- Client-side Pagination ----------------
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedItems = items.slice(startIndex, endIndex);

  // ---------------- Handle Page Change ----------------
  useEffect(() => {
    const totalPages = Math.ceil(totalItems / pageSize);
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [totalItems, pageSize, currentPage]);

  return (
    <>
      {/* Form Section */}
      <section className="mx-auto rounded-lg bg-white shadow max-w-screen w-full p-4">
        <div className="flex items-center mb-4">
          <div className="p-3 mr-4 rounded-full bg-blue-light text-[#4E99AD]">
            <MdInventory size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{isEditing ? t("inventory.addItem.form.editTitle") : t("inventory.addItem.form.addTitle")}</h1>
            <div className="text-gray-400 text-[12.5px] mt-1.5">{t("inventory.addItem.form.subtitle")}</div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormInput
            type="text"
            label={t("inventory.addItem.form.item")}
            required
            value={watch("item")}
            onChange={(val) => setValue("item", String(val || ""))}
          />
          <FormInput
            type="select"
            label={t("inventory.addItem.form.itemCategory")}
            required
            placeholder={t("inventory.addItem.form.selectItemCategory")}
            options={itemCategoryOptions.map((opt) => ({
              value: String(opt.id),
              label: opt.name,
            }))}
            value={selectedCategory || ""}
            onChange={(val) => {
              const cat = String(val || "");
              setValue("item_category", cat);
              setSelectedCategory(cat);
            }}
          />
          <FormInput
            type="text"
            label={t("inventory.addItem.form.unit")}
            required
            value={watch("unit")}
            onChange={(val) => setValue("unit", String(val || ""))}
          />
          <FormInput
            type="textarea"
            label={t("inventory.addItem.form.description")}
            value={watch("description")}
            onChange={(val) => setValue("description", String(val || ""))}
          />

          <div className="flex gap-2 mt-4 col-span-2">
            {actions?.includes("ADD") && <button
              type="submit"
              className={`bg-[#4E99AD] text-white px-4 py-2 rounded ${loading ? "opacity-50" : ""}`}
              disabled={loading}
            >
              {loading ? t("inventory.addItem.form.processing") : isEditing ? t("inventory.addItem.form.save") : t("inventory.addItem.form.addButton")}
            </button>}

            {(isEditing || isFormDirty) && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="bg-gray-200 text-black px-6 py-2 rounded hover:bg-gray-300 transition-all"
              >
                {t("inventory.addItem.form.cancel")}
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
                <h2 className="text-lg font-semibold text-gray-900">{t("inventory.addItem.list.title")}</h2>
                <p className="text-[12.5px] text-gray-400">{t("inventory.addItem.list.subtitle")}</p>
              </div>
            </div>

            {/* Right: Search + Export */}
            <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
              <FormInput
                type="text"
                placeholder={t("inventory.addItem.list.search.placeholder")}
                value={search}
                onChange={(val) => setSearch(String(val || ""))}
                fullWidth
              />
              <ExportMenu
                model="school.inventory.item"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={[
                  "name",
                  "category.name",
                  "unit",
                  "description",
                  "available_quantity",
                  "total_quantity"
                ]}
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
              data={paginatedItems}
              loading={loading}
              loadingText={t("inventory.addItem.list.loading")}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={totalItems}
              onPageChange={(p) => setCurrentPage(p)}
              onPageSizeChange={(s) => setPageSize(s)}
              key={`inventory-items-table-${paginatedItems.length}`}
            />
          </div>
        </div>
      </section>


      {/* Modals */}
      <ConfirmModal
        isOpen={deleteModal}
        onClose={() => setDeleteModal(false)}
        onConfirm={confirmDelete}
        title={t("inventory.addItem.confirm.deleteTitle")}
        message={t("inventory.addItem.confirm.deleteMessage")}
        confirmLabel={t("inventory.addItem.confirm.deleteConfirm")}
        cancelLabel={t("inventory.addItem.confirm.cancel")}
        type="delete"
      />
      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModal(false)}
        onConfirm={confirmSave}
        title={t("inventory.addItem.confirm.saveTitle")}
        message={t("inventory.addItem.confirm.saveMessage")}
        confirmLabel={t("inventory.addItem.confirm.saveConfirm")}
        cancelLabel={t("inventory.addItem.confirm.cancel")}
        type="save"
      />
    </>
  );
};

export default AddItemPage;
