"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import Card from "@mui/material/Card";
import Stack from "@mui/material/Stack";
import { TextField } from "@mui/material";
import { MdInventory } from "react-icons/md";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import CardHeader from "@/shared/customComponents/CardHeader";
import CustomTable from "@/shared/core/CustomTable";
import ItemSupplierForm from "@/components/forms/ItemSupplierForm";
import { getCurrentTenantId, trytonApiCall } from "@/lib/utils";
import { RiDeleteBin5Fill } from "react-icons/ri";
import TableListActions from "@/shared/customComponents/TableListActions.tsx";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { useTranslation } from "react-i18next";

export interface ItemSupplierData {
  Id: number;
  Name: string;
  Phone?: string;
  Email?: string;
  Address?: string;
  ContactPersonName?: string;
  ContactPersonPhone?: string;
  ContactPersonEmail?: string;
  Description?: string;
}

const ItemSupplierPage: React.FC = () => {
  const { t } = useTranslation();
  const [supplierData, setSupplierData] = useState<ItemSupplierData[]>([]);
  const [allSuppliers, setAllSuppliers] = useState<ItemSupplierData[]>([]);
  const [editingItem, setEditingItem] = useState<ItemSupplierData | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  const [updateConfirmModal, setUpdateConfirmModal] = useState(false);
  const [pendingUpdateData, setPendingUpdateData] = useState<Omit<ItemSupplierData, "Id"> | null>(null);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [pagination, setPagination] = useState({ page: 1, limit: 5 });
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Inventory", "Item Supplier");

  // ---------------- Fetch suppliers ----------------
  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const result = await trytonApiCall({
        id: 1,
        method: "model.school.inventory.item.supplier.search_read",
        params: [
          [["active", "=", true]],
          0,
          null,
          null,
          [
            "id",
            "name",
            "phone",
            "email",
            "address",
            "contact_person_name",
            "contact_person_phone",
            "contact_person_email",
            "description",
            "active",
          ],
          {},
        ],
      });

      const formatted: ItemSupplierData[] = Array.isArray(result)
        ? result.map((item: any) => ({
            Id: Number(item.id),
            Name: item.name,
            Phone: item.phone || "",
            Email: item.email || "",
            Address: item.address || "",
            ContactPersonName: item.contact_person_name || "",
            ContactPersonPhone: item.contact_person_phone || "",
            ContactPersonEmail: item.contact_person_email || "",
            Description: item.description || "",
          }))
        : [];

      setSupplierData(formatted);
      setAllSuppliers(formatted);
    } catch (err) {
      toast.custom((toastId) => <Toast type="error" message={t("inventory.itemSupplier.toast.fetchFailed")} onClose={() => toast.dismiss(toastId.id)} />);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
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
              ["contact_person_phone", "ilike", `%${search}%`],
              ["email", "ilike", `%${search}%`],
              ["address", "ilike", `%${search}%`],
              ["contact_person_name", "ilike", `%${search}%`],
              ["description", "ilike", `%${search}%`],
              ["phone", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };



  // ---------------- Search ----------------
  const filteredSuppliers = useMemo(() => {
    if (!searchQuery) return allSuppliers;
    const lowerSearch = searchQuery.toLowerCase();
    return allSuppliers.filter((item) =>
      item.Name.toLowerCase().includes(lowerSearch) ||
      item.Phone?.toLowerCase().includes(lowerSearch) ||
      item.Email?.toLowerCase().includes(lowerSearch) ||
      item.Address?.toLowerCase().includes(lowerSearch) ||
      item.ContactPersonName?.toLowerCase().includes(lowerSearch) ||
      item.ContactPersonPhone?.toLowerCase().includes(lowerSearch) ||
      item.ContactPersonEmail?.toLowerCase().includes(lowerSearch) ||
      item.Description?.toLowerCase().includes(lowerSearch)
    );
  }, [searchQuery, allSuppliers]);

  // ---------------- Pagination ----------------
  const pageSize = pagination.limit;
  const paginatedSuppliers = useMemo(() => {
    const start = (pagination.page - 1) * pageSize;
    const end = start + pageSize;
    return filteredSuppliers.slice(start, end);
  }, [filteredSuppliers, pagination]);

  const handlePaginationChange = (newPagination: { page: number; limit: number }) => {
    setPagination(newPagination);
  };

  // ---------------- Save supplier ----------------
  const handleSaveSupplier = async (data: Omit<ItemSupplierData, "Id">) => {
    try {
      const payload: any = { name: data.Name };
      if (data.Phone) payload.phone = data.Phone;
      if (data.Email) payload.email = data.Email;
      if (data.Address) payload.address = data.Address;
      if (data.ContactPersonName) payload.contact_person_name = data.ContactPersonName;
      if (data.ContactPersonPhone) payload.contact_person_phone = data.ContactPersonPhone;
      if (data.ContactPersonEmail) payload.contact_person_email = data.ContactPersonEmail;
      if (data.Description) payload.description = data.Description;

      if (editingItem) {
        await trytonApiCall({
          id: 1,
          method: "model.school.inventory.item.supplier.write",
          params: [[editingItem.Id], payload, {}],
        });

        setSupplierData((prev) =>
          prev.map((item) => (item.Id === editingItem.Id ? { ...item, ...data } : item))
        );

        toast.custom((toastId) => (
          <Toast type="success" message={t("inventory.itemSupplier.toast.updated")} onClose={() => toast.dismiss(toastId.id)} />
        ));

        setEditingItem(null);
      } else {
        const newId = await trytonApiCall({
          id: 1,
          method: "model.school.inventory.item.supplier.create",
          params: [[payload], {}],
        });

        const newItem: ItemSupplierData = { Id: newId[0], ...data };
        setSupplierData((prev) => [...prev, newItem]);

        toast.custom((toastId) => (
          <Toast type="info" message={t("inventory.itemSupplier.toast.created")} onClose={() => toast.dismiss(toastId.id)} />
        ));
      }

      setFormVisible(false);
      setPagination({ page: 1, limit: pageSize });
      await fetchSuppliers();
    } catch (err) {
      console.error("Save supplier error:", err);
      toast.custom((toastId) => (
        <Toast type="error" message={t("inventory.itemSupplier.toast.saveFailed")} onClose={() => toast.dismiss(toastId.id)} />
      ));
    }
  };

  const handleFormSubmit = (data: Omit<ItemSupplierData, "Id">) => {
    if (editingItem) {
      setPendingUpdateData(data);
      setUpdateConfirmModal(true);
    } else {
      handleSaveSupplier(data);
    }
  };

  const confirmUpdate = () => {
    if (pendingUpdateData) {
      handleSaveSupplier(pendingUpdateData);
      setPendingUpdateData(null);
      setUpdateConfirmModal(false);
    }
  };

  const openDeleteModal = (id: number) => {
    setDeleteId(id);
    setDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setLoading(true);
    try {
      await trytonApiCall({
        id: 1,
        method: "model.school.inventory.item.supplier.delete",
        params: [[deleteId], {}],
      });

      toast.custom((toastId) => <Toast type="success" message={t("inventory.itemSupplier.toast.deleted")} onClose={() => toast.dismiss(toastId.id)} />);
      setDeleteModal(false);
      setDeleteId(null);
      await fetchSuppliers();
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setLoading(false);
    }
  };

  const openEditMode = (item: ItemSupplierData) => {
    setEditingItem(item);
    setFormVisible(true);
  };

  const handleCancel = () => {
    setEditingItem(null);
    setFormVisible(false);
  };

  const handleAddNew = () => {
    setEditingItem(null);
    setFormVisible(true);
  };

  // ---------------- Render ----------------
  return (
    <div className="w-full max-w-screen">
      {!formVisible && (
        <Card className="w-full p-6">
          <Stack padding={3} gap={2} direction="row" alignItems="center" justifyContent="space-between">
            <CardHeader title={t("inventory.itemSupplier.list.title")} startIcon={<MdInventory size={28} className="bg-blue-100 text-[#4E99AD] "/>} subTitle={t("inventory.itemSupplier.list.subtitle")} />
            <div className="flex gap-2 items-center">
              <TextField
                sx={{ width: "200px" }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("inventory.itemSupplier.list.searchPlaceholder")}
              />
              {actions.includes("ADD") && <Button onClick={handleAddNew}>{t("inventory.itemSupplier.list.add")}</Button>}
              <ExportMenu
            model="school.inventory.item.supplier"
            userId={Number(localStorage.getItem("userId")) || 1}
            fields={[
              "name",
              "description",
              "email",
              "phone",
              "contact_person_name",
              "address",
              "contact_person_email",
              "contact_person_phone"
            ]}
            options={["csv", "excel", "pdf", "print"]}
            tableRef={tableRef}
            filters={buildExportFilters(searchQuery)}
            disabled={loading || filteredSuppliers.length === 0}
          />
            </div>
          </Stack>

          <div className="overflow-x-auto mt-4">
          <div ref={tableRef} className="table-print-container">
            <CustomTable
              columns={[
                { header: t("inventory.itemSupplier.table.name"), accessor: "Name" },
                { header: t("inventory.itemSupplier.table.phone"), accessor: "Phone" },
                { header: t("inventory.itemSupplier.table.email"), accessor: "Email" },
                { header: t("inventory.itemSupplier.table.address"), accessor: "Address" },
                { header: t("inventory.itemSupplier.table.contactPersonName"), accessor: "ContactPersonName" },
                { header: t("inventory.itemSupplier.table.contactPersonEmail"), accessor: "ContactPersonEmail" },
                { header: t("inventory.itemSupplier.table.description"), accessor: "Description" },
                {
                  header: t("inventory.itemSupplier.table.actions"),
                  accessor: "Actions",
                  cell: (_: unknown, row: ItemSupplierData) => (
                    <div className="flex gap-2">
                      {actions.includes("EDIT") && <TableListActions onEdit={() => openEditMode(row)} />}
                      {actions.includes("DELETE") && <button onClick={() => openDeleteModal(row.Id)}>
                        <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
                      </button>}
                    </div>
                  ),
                },
              ]}
              pagination={pagination}
              data={loading ? [] : paginatedSuppliers}
              loading={loading}
              totalItems={filteredSuppliers.length}
              onPaginationChange={handlePaginationChange}
            />
          </div>
          </div>
        </Card>
      )}

      {formVisible && (
        <div className="rounded-lg border-none">
          <ItemSupplierForm
            defaultValues={editingItem || {}}
            editingItem={editingItem}
            onSubmit={handleFormSubmit}
            onCancel={handleCancel}
          />
        </div>
      )}

      <ConfirmModal
        isOpen={updateConfirmModal}
        onClose={() => setUpdateConfirmModal(false)}
        onConfirm={confirmUpdate}
        title={t("inventory.itemSupplier.confirm.updateTitle")}
        message={t("inventory.itemSupplier.confirm.updateMessage")}
        confirmLabel={t("inventory.itemSupplier.confirm.updateConfirm")}
        cancelLabel={t("inventory.itemSupplier.confirm.cancel")}
        type="save"
      />

      <ConfirmModal
        isOpen={deleteModal}
        onClose={() => setDeleteModal(false)}
        onConfirm={confirmDelete}
        title={t("inventory.itemSupplier.confirm.deleteTitle")}
        message={t("inventory.itemSupplier.confirm.deleteMessage")}
        confirmLabel={t("inventory.itemSupplier.confirm.deleteConfirm")}
        cancelLabel={t("inventory.itemSupplier.confirm.cancel")}
        type="delete"
      />
    </div>
  );
};

export default ItemSupplierPage;
