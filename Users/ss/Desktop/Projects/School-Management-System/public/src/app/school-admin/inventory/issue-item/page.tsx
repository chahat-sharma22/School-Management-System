"use client";

import React, { useState, useEffect } from "react";
import IssueItemTablePage from "./IssueItemTable/IssueItemTablePage";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ReturnConfirmModal, { IssueItemsData } from "./IssueItemTable/ReturnedConfirmation/ReturnConfirmModal";
import IssueItems from "@/components/forms/IssueItem";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useTranslation } from "react-i18next";

// API imports
import {
  fetchIssuedItems,
  createIssuedItem,
  updateIssuedItem,
  returnIssuedItem,
  deleteIssueItem, // ✅ new API
} from "@/shared/services/inventory/issueItems";

// Form data type matching table data type (capital Status)
interface IssueItemFormData {
  UserType: string;
  IssueTo: string;
  IssueBy: string;
  IssueDate: string;
  ReturnDate: string;
  Note: string;
  ItemCategory: string;
  Item: string;
  Quantity: string;
  Status: "issued" | "returned"; // Capital S
}

const IssueItemPage: React.FC = () => {
  const { t } = useTranslation();
  const [tableData, setTableData] = useState<IssueItemsData[]>([]);
  const [formVisible, setFormVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<IssueItemsData | null>(null);
  const [deleteModal, setDeleteModal] = useState(false);
  const [editConfirmModal, setEditConfirmModal] = useState(false);
  const [returnModal, setReturnModal] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [pendingEditItem, setPendingEditItem] = useState<IssueItemsData | null>(null);
  const [pendingReturnItem, setPendingReturnItem] = useState<IssueItemsData | null>(null);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState<IssueItemFormData>({
    UserType: "",
    IssueTo: "",
    IssueBy: "",
    IssueDate: "",
    ReturnDate: "",
    Note: "",
    ItemCategory: "",
    Item: "",
    Quantity: "",
    Status: "issued",
  });

  const pageSize = 5;
  const [currentPage, setCurrentPage] = useState(1);

  // ---------------- Fetch issued items ----------------
  useEffect(() => {
    loadIssuedItems();
  }, []);

  const loadIssuedItems = async () => {
    setLoading(true);
    try {
      const items = await fetchIssuedItems();
      const normalized: IssueItemsData[] = items.map((item: any) => ({
        Id: Number(item.id),
        UserType: String(item.user_type || "-"),
        IssueTo: item.issue_to.first_name || "-",
        IssueBy: item.issued_by?.first_name || "-",
        ItemCategory:item.category || "-",
        Item: item.item || "-",
        Quantity: String(item.quantity || "1"),
        IssueDate: item.issue_date
          ? `${item.issue_date.day}-${item.issue_date.month}-${item.issue_date.year}`
          : "",
        ReturnDate: item.return_date
          ? `${item.return_date.day}-${item.return_date.month}-${item.return_date.year}`
          : "",
        Note: item.note || "",
        Status: item.status || (item.return_date ? "returned" : "issued"),
      }));
      setTableData(normalized);
    } catch (err) {
      console.error(err);
      toast.custom((toastId) => <Toast type="error" message={t("inventory.issueItem.toast.fetchFailed")} onClose={() => toast.dismiss(toastId.id)} />);
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Form change handler ----------------
  const handleChange = (value: string, name?: string) => {
    if (!name) return;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // ---------------- Add / Edit submit ----------------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await updateIssuedItem(editingItem.Id, {
          user_type: Number(form.UserType),
          issue_to: Number(form.IssueTo),
          issue_by: Number(form.IssueBy),
          category: Number(form.ItemCategory),
          item: Number(form.Item),
          quantity: Number(form.Quantity),
          issue_date: form.IssueDate,
          return_date: form.ReturnDate || undefined,
          note: form.Note,
        });
        toast.custom((toastId) => <Toast type="success" message={t("inventory.issueItem.toast.updated")} onClose={() => toast.dismiss(toastId.id)} />);
        setEditingItem(null);
      } else {
        await createIssuedItem({
          UserType: Number(form.UserType),
          IssueTo: Number(form.IssueTo),
          IssueBy: Number(form.IssueBy),
          ItemCategory: Number(form.ItemCategory),
          Item: Number(form.Item),
          Quantity: Number(form.Quantity),
          IssueDate: form.IssueDate,
          ReturnDate: form.ReturnDate || undefined,
          Note: form.Note,
        });
        toast.custom((toastId) => <Toast type="success" message={t("inventory.issueItem.toast.created")} onClose={() => toast.dismiss(toastId.id)} />);
      }
      await loadIssuedItems();
      setFormVisible(false);
      resetForm();
    } catch (err) {
      console.error(err);
      toast.custom((toastId) => <Toast type="error" message={t("inventory.issueItem.toast.operationFailed")} onClose={() => toast.dismiss(toastId.id)} />);
    }
  };

  // ---------------- Reset form ----------------
  const resetForm = () => {
    setForm({
      UserType: "",
      IssueTo: "",
      IssueBy: "",
      IssueDate: "",
      ReturnDate: "",
      Note: "",
      ItemCategory: "",
      Item: "",
      Quantity: "",
      Status: "issued",
    });
  };

  const handleCancel = () => {
    setFormVisible(false);
    setEditingItem(null);
    setPendingEditItem(null);
    setPendingReturnItem(null);
    setDeleteId(null);
    setEditConfirmModal(false);
    setDeleteModal(false);
    setReturnModal(false);
    resetForm();
  };

  // ---------------- Edit ----------------
  const handleEdit = (item: IssueItemsData) => {
    setEditingItem(item);
    setForm({ ...item });
    setFormVisible(true);
  };

  const confirmEdit = () => {
    if (!pendingEditItem) return;
    setEditingItem(pendingEditItem);
    setForm({ ...pendingEditItem });
    setPendingEditItem(null);
    setEditConfirmModal(false);
  };

  // ---------------- Return ----------------
  const handleReturn = (item: IssueItemsData) => {
    setPendingReturnItem(item);
    setReturnModal(true);
  };

  const confirmReturn = async () => {
    if (!pendingReturnItem) return;
    try {
      await returnIssuedItem(pendingReturnItem.Id);
      toast.custom((toastId) => <Toast type="success" message={t("inventory.issueItem.toast.returned")} onClose={() => toast.dismiss(toastId.id)} />);
      await loadIssuedItems();
      setPendingReturnItem(null);
      setReturnModal(false);
    } catch (err) {
      console.error("Return failed:", err);
      toast.custom((toastId) => <Toast type="error" message={t("inventory.issueItem.toast.returnFailed")} onClose={() => toast.dismiss(toastId.id)} />);
    }
  };

  // ---------------- Delete ----------------
  const handleDeleteOpen = (id: number) => {
    setDeleteId(id);
    setDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      // ✅ Call API to delete item
      await deleteIssueItem(deleteId);
      toast.custom((toastId) => <Toast type="success" message={t("inventory.issueItem.toast.deleted")} onClose={() => toast.dismiss(toastId.id)} />);
      await loadIssuedItems();
    } catch (err) {
      console.error("Delete failed:", err);
      toast.custom((toastId) => <Toast type="error" message={t("inventory.issueItem.toast.deleteFailed")} onClose={() => toast.dismiss(toastId.id)} />);
    } finally {
      setDeleteId(null);
      setDeleteModal(false);
    }
  };

  // ---------------- Render ----------------
  return (
    <div className="w-full max-w-6xl mx-auto p-8 bg-white rounded-2xl shadow">
      {!formVisible && (
        <IssueItemTablePage
          data={tableData}
          loading={loading}
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={tableData.length}
          onPageChange={setCurrentPage}
          onEdit={handleEdit}
          onDelete={handleDeleteOpen}
          onReturn={handleReturn}
          onAdd={() => setFormVisible(true)}
        />
      )}

      {formVisible && (
        <IssueItems
          form={form}
          editingItems={editingItem}
          onChange={handleChange}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
        />
      )}

      <ConfirmModal
        isOpen={deleteModal}
        onClose={handleCancel}
        onConfirm={confirmDelete}
        title={t("inventory.issueItem.confirm.deleteTitle")}
        message={t("inventory.issueItem.confirm.deleteMessage")}
        confirmLabel={t("inventory.issueItem.confirm.deleteConfirm")}
        cancelLabel={t("inventory.issueItem.confirm.cancel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={editConfirmModal}
        onClose={handleCancel}
        onConfirm={confirmEdit}
        title={t("inventory.issueItem.confirm.editTitle")}
        message={t("inventory.issueItem.confirm.editMessage")}
        confirmLabel={t("inventory.issueItem.confirm.editConfirm")}
        cancelLabel={t("inventory.issueItem.confirm.cancel")}
        type="save"
      />

      <ReturnConfirmModal
        isOpen={returnModal}
        onClose={handleCancel}
        onConfirm={confirmReturn}
        item={pendingReturnItem}
      />
    </div>
  );
};

export default IssueItemPage;
