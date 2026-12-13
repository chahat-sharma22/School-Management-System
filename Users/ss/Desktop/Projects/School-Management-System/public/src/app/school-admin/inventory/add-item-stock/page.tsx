"use client";

import React, { useState, useEffect } from "react";
import AddItemTablePage from "@/app/school-admin/inventory/add-item-stock/AddItemTable/AddItemTablePage";
import StockItemsForm from "@/components/forms/StockItems";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import {
  createStockItem,
  fetchStockItems,
  updateStockItem,
  deleteStockItem,
} from "@/shared/services/inventory/stockItems";


interface AddItemData {
  Id: number;
  ItemCategory: string | number | [number, string];
  Item: string | [number, string];
  Supplier: string | [number, string];
  Store: string | [number, string];
  Quantity: string | number;
  PurchasePrice: string | number | { value?: string | number };
  Date:
  | string
  | {
    __class__?: string;
    year: number;
    month: number;
    day: number;
  };
  AttachDocuments?: string;
  Description?: string;
  // Display names for table
  ItemName?: string;
  ItemCategoryName?: string;
  SupplierName?: string;
  StoreName?: string;
}



// ✅ Payload type for API
interface StockItemPayload {
  item: number;
  category: number;
  supplier: number;
  store: number;
  quantity: number;
  purchase_price: number;
  description?: string;
  document_upload?: string;
  document_filename?: string;
}

const IssueItemPage: React.FC = () => {
  const { t } = useTranslation();
  const [tableData, setTableData] = useState<AddItemData[]>([]);
  const [formVisible, setFormVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<AddItemData | null>(null);

  const [deleteModal, setDeleteModal] = useState(false);
  const [editConfirmModal, setEditConfirmModal] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [form, setForm] = useState<Omit<AddItemData, "Id">>({
    ItemCategory: "",
    Item: "",
    Supplier: "",
    Store: "",
    Quantity: "",
    PurchasePrice: "",
    Date: "",
    AttachDocuments: "",
    Description: "",
  });

  const pageSize = 5;
  const [currentPage, setCurrentPage] = useState(1);

  // ✅ Fetch stock items
  // ✅ Fetch stock items when component mounts or formVisible changes
  useEffect(() => {
    const loadStockItems = async () => {
      try {
        console.log("calling fetch stockitsmes")
        const items = await fetchStockItems();

        // The service already returns the correct format with IDs and display names
        const transformed = items;

        setTableData(transformed);
      } catch (err) {
        console.error(err);
        toast.custom((toastId) => (
          <Toast
            type="error"
            message={t("inventory.addItemStock.toast.fetchFailed")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      }
    };

    // Only fetch if formVisible is false
    if (!formVisible) {
      loadStockItems();
    }
  }, [formVisible]);


  // ✅ Handle form changes
  const handleChange = (name: keyof AddItemData, value: any) => {
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // ✅ Submit add or edit
  const handleSubmit = async () => {
    try {
      const payload: StockItemPayload = {
        item: Number(form.Item),
        category: Number(form.ItemCategory),
        supplier: Number(form.Supplier),
        store: Number(form.Store),
        quantity: Number(form.Quantity),
        purchase_price: Number(form.PurchasePrice),
        description: form.Description || undefined,
        ...(form.AttachDocuments && {
          document_upload: form.AttachDocuments,
          document_filename: "document.pdf",
        }),
      };

      if (editingItem && editingItem.Id) {
        // Confirm edit
        setEditConfirmModal(true);
      } else {
        const newItem = await createStockItem(payload);

        // The service should return the correct format, but let's ensure it's normalized
        const normalizedItem: AddItemData = {
          ...newItem,
          Item: newItem["item."]?.id || newItem.Item,
          ItemCategory: newItem["category."]?.id || newItem.ItemCategory,
          Supplier: newItem["supplier."]?.id || newItem.Supplier,
          Store: newItem["store."]?.id || newItem.Store,
          PurchasePrice: newItem.purchase_price?.decimal || newItem.PurchasePrice,
          // Store display names for table
          ItemName: newItem["item."]?.name,
          ItemCategoryName: newItem["category."]?.name,
          SupplierName: newItem["supplier."]?.name,
          StoreName: newItem["store."]?.name,
        };

        setTableData((prev) => [...prev, normalizedItem]);

        toast.custom((toastId) => (
          <Toast
            type="success"
            message={t("inventory.addItemStock.toast.added")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
        resetForm();
      }
    } catch (err) {
      console.error(err);
      // toast.error("Failed to save stock item");
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("inventory.addItemStock.toast.saveFailed")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));

    }
  };

  // ✅ Confirm edit
  const confirmEdit = async () => {
    if (!editingItem) return;

    try {
      const payload: StockItemPayload = {
        item: Number(form.Item),
        category: Number(form.ItemCategory),
        supplier: Number(form.Supplier),
        store: Number(form.Store),
        quantity: Number(form.Quantity),
        purchase_price: Number(form.PurchasePrice),
        description: form.Description || undefined,
        ...(form.AttachDocuments && {
          document_upload: form.AttachDocuments,
          document_filename: "document.pdf",
        }),
      };

      const updatedItem = await updateStockItem(editingItem.Id, payload);

      // The service should return the correct format, but let's ensure it's normalized
      const normalizedItem: AddItemData = {
        ...updatedItem,
        Item: updatedItem["item."]?.id || updatedItem.Item,
        ItemCategory: updatedItem["category."]?.id || updatedItem.ItemCategory,
        Supplier: updatedItem["supplier."]?.id || updatedItem.Supplier,
        Store: updatedItem["store."]?.id || updatedItem.Store,
        PurchasePrice: updatedItem.purchase_price?.decimal || updatedItem.PurchasePrice,
        // Store display names for table
        ItemName: updatedItem["item."]?.name,
        ItemCategoryName: updatedItem["category."]?.name,
        SupplierName: updatedItem["supplier."]?.name,
        StoreName: updatedItem["store."]?.name,
      };

      setTableData((prev) =>
        prev.map((item) =>
          item.Id === editingItem.Id ? normalizedItem : item
        )
      );

      toast.custom((toastId) => (
        <Toast
          type="success"
          message={t("inventory.addItemStock.toast.updated")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));

      resetForm();
      setEditConfirmModal(false);
    } catch (err) {
      console.error(err);
      // toast.error("Failed to update stock item");
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("inventory.addItemStock.toast.updateFailed")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    }
  };

  // ✅ Reset form
  const resetForm = () => {
    setForm({
      ItemCategory: "",
      Item: "",
      Supplier: "",
      Store: "",
      Quantity: "",
      PurchasePrice: "",
      Date: "",
      AttachDocuments: "",
      Description: "",
    });
    setEditingItem(null);
    setFormVisible(false);
  };

  // ✅ Open edit
  const handleEdit = (item: AddItemData) => {
    console.log("this is edit item: ", item);

    // The item already has the correct IDs and formatted date from the service
    // Just ensure they are strings for the form
    const normalizedItem: AddItemData = {
      ...item,
      Item: String(item.Item),
      ItemCategory: String(item.ItemCategory),
      Supplier: String(item.Supplier),
      Store: String(item.Store),
      PurchasePrice: String(item.PurchasePrice),
      Quantity: String(item.Quantity),
      Date: String(item.Date), // Already formatted by service
    };

    setEditingItem(normalizedItem);
    setForm(normalizedItem);
    setFormVisible(true);
  };

  // ✅ Open delete modal
  const handleDeleteOpen = (id: number) => {
    setDeleteId(id);
    setDeleteModal(true);
  };

  // ✅ Confirm delete
  const confirmDelete = async () => {
    if (deleteId === null) return;

    try {
      await deleteStockItem(deleteId);
      setTableData((prev) => prev.filter((item) => item.Id !== deleteId));

      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("inventory.addItemStock.toast.deleted")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));

      setDeleteId(null);
      setDeleteModal(false);
    } catch (err) {
      console.error(err);
      // toast.error("Failed to delete stock item");
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("inventory.addItemStock.toast.deleteFailed")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-8 bg-white rounded-2xl shadow">
      {!formVisible && (
        <AddItemTablePage
          data={tableData}
          loading={false}
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={tableData.length}
          onPageChange={setCurrentPage}
          onEdit={handleEdit}
          onDelete={handleDeleteOpen}
          onAdd={() => setFormVisible(true)}
        />
      )}

      {formVisible && (
        <StockItemsForm
          editingItem={
            editingItem
              ? {
                Item: String(editingItem.Item),
                ItemCategory: String(editingItem.ItemCategory),
                Supplier: String(editingItem.Supplier),
                Store: String(editingItem.Store),
                Quantity: String(editingItem.Quantity),
                PurchasePrice: String(editingItem.PurchasePrice),
                Date: String(editingItem.Date),
                AttachDocuments: editingItem.AttachDocuments || "",
                Description: editingItem.Description || "",
              }
              : null
          }
          onClose={resetForm}
          onSuccess={() => setFormVisible(false)}
        />
      )}
      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal}
        onClose={() => setDeleteModal(false)}
        onConfirm={confirmDelete}
        title={t("inventory.addItemStock.confirm.deleteTitle")}
        message={t("inventory.addItemStock.confirm.deleteMessage")}
        confirmLabel={t("inventory.addItemStock.confirm.deleteConfirm")}
        cancelLabel={t("inventory.addItemStock.confirm.cancel")}
        type="delete"
      />
      {/* Edit Confirmation Modal */}
      <ConfirmModal
        isOpen={editConfirmModal}
        onClose={() => setEditConfirmModal(false)}
        onConfirm={confirmEdit}
        title={t("inventory.addItemStock.confirm.updateTitle")}
        message={t("inventory.addItemStock.confirm.updateMessage")}
        confirmLabel={t("inventory.addItemStock.confirm.updateConfirm")}
        cancelLabel={t("inventory.addItemStock.confirm.cancel")}
        type="save"
      />
    </div>
  );
};

export default IssueItemPage;
