"use client";

import React, { useEffect, useState, useRef } from "react";
import { MdInventory } from "react-icons/md";
import CustomTable from "@/shared/core/CustomTable";
import TableListActions from "@/shared/customComponents/TableListActions.tsx";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import dayjs from "dayjs";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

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

interface AddItemDataProps {
  data: AddItemData[];
  loading: boolean;
  currentPage?: number;
  totalItems?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  onEdit: (item: AddItemData) => void;
  onDelete: (id: number) => void;
  onAdd: () => void;
}


// Helper: extract name from Odoo-style field
const getDisplayValue = (field: any): string => {
  if (!field) return "";
  if (Array.isArray(field)) return field[1] || ""; // [id, name]
  if (typeof field === "object" && field.value !== undefined) return String(field.value);
  return String(field);
};

const AddItemTablePage: React.FC<AddItemDataProps> = ({
  data,
  loading,
  onDelete,
  onAdd,
  onEdit,
}) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState({ page: 1, limit: 5 });
  const tableRef = useRef<HTMLDivElement>(null);
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const actions = getModuleActions("Inventory", "Add Item Stock");
  // Filtered rows (based on search)
  const filteredData = data.filter((row) => {
    const searchLower = search.toLowerCase();

    const itemCategory = (row.ItemCategoryName || getDisplayValue(row.ItemCategory)).toLowerCase();
    const item = (row.ItemName || getDisplayValue(row.Item)).toLowerCase();
    const store = (row.StoreName || getDisplayValue(row.Store)).toLowerCase();
    const supplier = (row.SupplierName || getDisplayValue(row.Supplier)).toLowerCase();
    const description = String(row.Description || "").toLowerCase();
    const purchasePrice = getDisplayValue(row.PurchasePrice).toLowerCase();
    const quantity = String(row.Quantity || "").toLowerCase();

    return (
      itemCategory.includes(searchLower) ||
      item.includes(searchLower) ||
      store.includes(searchLower) ||
      supplier.includes(searchLower) ||
      description.includes(searchLower) ||
      purchasePrice.includes(searchLower) ||
      quantity.includes(searchLower)
    );
  });

  // When search changes, reset to first page
  useEffect(() => {
    setPagination((p) => ({ ...p, page: 1 }));
  }, [search]);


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
              ["item.name", "ilike", `%${search}%`],
              ["category.name", "ilike", `%${search}%`],
              ["supplier.name", "ilike", `%${search}%`],
              ["store.name", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };


  // Ensure current page is valid when filteredData or pageSize changes
  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredData.length / pagination.limit));
    if (pagination.page > totalPages) {
      setPagination((p) => ({ ...p, page: totalPages }));
    }
    // if filteredData becomes empty, set to page 1
    if (filteredData.length === 0 && pagination.page !== 1) {
      setPagination((p) => ({ ...p, page: 1 }));
    }
  }, [filteredData, pagination.limit, pagination.page]);
  const startIndex = (pagination.page - 1) * pagination.limit;
  const paginatedData = filteredData.slice(startIndex, startIndex + pagination.limit);

  const handlePaginationChange = (newPagination: { page: number; limit: number }) => {
    setPagination(newPagination);
  };

  const columns = [
    {
      header: t("inventory.addItemStock.table.item"),
      accessor: "Item",
      maxWidth: "150px",
      cell: (value: any, row: AddItemData) => row.ItemName || getDisplayValue(value),
    },
    {
      header: t("inventory.addItemStock.table.category"),
      accessor: "ItemCategory",
      maxWidth: "150px",
      cell: (value: any, row: AddItemData) => row.ItemCategoryName || getDisplayValue(value),
    },
    {
      header: t("inventory.addItemStock.table.supplier"),
      accessor: "Supplier",
      maxWidth: "150px",
      cell: (value: any, row: AddItemData) => row.SupplierName || getDisplayValue(value),
    },
    {
      header: t("inventory.addItemStock.table.store"),
      accessor: "Store",
      maxWidth: "150px",
      cell: (value: any, row: AddItemData) => row.StoreName || getDisplayValue(value),
    },
    {
      header: t("inventory.addItemStock.table.quantity"),
      accessor: "Quantity",
      maxWidth: "120px",
    },
    {
      header: t("inventory.addItemStock.table.purchasePrice", { currency: currencySymbol }),
      accessor: "PurchasePrice",
      maxWidth: "150px",
      cell: (value: any) => `${currencySymbol}${getDisplayValue(value)}`,
    },
    {
      header: t("inventory.addItemStock.table.date"),
      accessor: "Date",
      maxWidth: "150px",
      cell: (value: any) => {
        if (!value) return "";
        if (typeof value === "string") return value;
        if (value.year && value.month && value.day)
          return dayjs(new Date(value.year, value.month - 1, value.day)).format("YYYY-MM-DD");
        return "";
      },
    },
    {
      header: t("inventory.addItemStock.table.actions"),
      accessor: "actions",
      cell: (_: unknown, row: AddItemData) => (
        <TableListActions onEdit={() => onEdit(row)} onDelete={() => onDelete(row.Id)} />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center bg-white p-4 rounded">
        <div className="flex items-center gap-4 mb-4 md:mb-0">
          <div className="rounded-full bg-blue-100 text-[#4E99AD] p-3">
            <MdInventory size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">{t("inventory.addItemStock.title")}</h1>
            <p className="text-gray-500 text-sm mt-1">{t("inventory.addItemStock.subtitle")}</p>
          </div>
        </div>

        {/* Search + Add */}
        <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto">
          <Input
            type="text"
            placeholder={t("inventory.addItemStock.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64"
          />
          {actions?.includes("ADD") && <Button className="bg-[#4E99AD] text-white px-4 py-2 rounded-lg" onClick={onAdd}>
            {t("inventory.addItemStock.addButton")}
          </Button>}
          <ExportMenu
            model="school.inventory.item.stock"
            userId={Number(localStorage.getItem("userId")) || 1}
            fields={[
              "item.name",
              "category.name",
              "supplier.name",
              "store.name",
              "quantity",
              "purchase_price",
              "date"
            ]}
            options={["csv", "excel", "pdf", "print"]}
            tableRef={tableRef}
            filters={buildExportFilters(search)}
            disabled={loading || filteredData.length === 0}
          />
        </div>
      </div>

      {/* Table */}
      <div ref={tableRef} className="table-print-container">
      <CustomTable
        columns={columns}
        pagination={pagination}
        data={loading ? [] : paginatedData}
        loading={loading}
        totalItems={filteredData.length}
        onPaginationChange={handlePaginationChange}
      />
      </div>
    </div>
  );
};

export default AddItemTablePage;
