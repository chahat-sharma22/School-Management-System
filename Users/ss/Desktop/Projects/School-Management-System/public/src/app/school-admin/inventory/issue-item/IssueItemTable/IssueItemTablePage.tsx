"use client";

import React, { useEffect, useState, useRef } from "react";
import CustomTable from "@/shared/core/CustomTable";
import TableListActions from "@/shared/customComponents/TableListActions.tsx";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { MdInventory } from "react-icons/md";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

import { getCurrentTenantId } from "@/lib/utils";

import { useTranslation } from "react-i18next";

interface IssueItemsData {
  Id: number;
  UserType: string;
  IssueTo: string;
  IssueBy: string;
  IssueDate: string;
  ReturnDate: string;
  Note: string;
  ItemCategory: string;
  Item: string;
  Quantity: string;
  Status: "issued" | "returned";
}

interface IssueItemTableProps {
  data: IssueItemsData[];
  loading: boolean;
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onEdit: (item: IssueItemsData) => void;
  onDelete: (id: number) => void;
  onReturn: (item: IssueItemsData) => void;
  onAdd: () => void;
}

const IssueItemTablePage: React.FC<IssueItemTableProps> = ({
  data = [],
  loading,
  onDelete,
  onAdd,
  onReturn,
}) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState({ page: 1, limit: 5 });

  // 🔍 Filter data based on search input
  const filteredData = data.filter(
    (row) =>
      row.Item.toLowerCase().includes(search.toLowerCase()) ||
      row.ItemCategory.toLowerCase().includes(search.toLowerCase()) ||
      row.IssueTo.toLowerCase().includes(search.toLowerCase())
  );

  // 🔁 Reset page to 1 when search changes
  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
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
              ["note", "ilike", `%${search}%`],
              ["category.name", "ilike", `%${search}%`],
              [ "issue_to.first_name", "ilike", `%${search}%`],
              ["issued_by.first_name", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };

  // 🔢 Ensure page is valid when filtered data length changes
  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredData.length / pagination.limit));
    if (pagination.page > totalPages) {
      setPagination((p) => ({ ...p, page: totalPages }));
    }
  }, [filteredData, pagination.limit, pagination.page]);

  // ✂️ Slice data for pagination
  const startIndex = (pagination.page - 1) * pagination.limit;
  const paginatedData = filteredData.slice(startIndex, startIndex + pagination.limit);
  const tableRef = useRef<HTMLDivElement>(null);

  // 📖 Pagination handler
  const handlePaginationChange = (newPagination: { page: number; limit: number }) => {
    setPagination(newPagination);
  };

  // 🗓️ Format Issue/Return Date
  const formatIssueReturnDate = (issueDate: string, returnDate: string) => {
    if (!returnDate) return issueDate;
    return `${issueDate} - ${returnDate}`;
  };
  const actions = getModuleActions("Inventory", "Issue Item");

  // ✅ Status Button Component
  const StatusButton = ({ item }: { item: IssueItemsData }) => {
    if (item.Status === "returned") {
      return (
        <span className="px-3 py-1 bg-green-100 text-green-800 rounded text-sm font-medium">
          {t("inventory.issueItem.table.returned")}
        </span>
      );
    }

    return (
      <Button
        variant="outlined"
        size="sm"
        onClick={() => onReturn(item)}
        className="px-3 py-1 text-[#4E99AD] border-[#4E99AD] hover:bg-[#4E99AD] hover:text-white"
      >
        {t("inventory.issueItem.table.clickToReturn")}
      </Button>
    );
  };

  // 🧱 Table Columns
  const columns = [
    { header: t("inventory.issueItem.table.item"), accessor: "Item", minWidth: "120px" },
    { header: t("inventory.issueItem.table.note"), accessor: "Note", minWidth: "150px" },
    { header: t("inventory.issueItem.table.itemCategory"), accessor: "ItemCategory", minWidth: "150px" },
    {
      header: t("inventory.issueItem.table.issueReturn"),
      accessor: "IssueReturn",
      cell: (_: unknown, row: IssueItemsData) => (
        <span>{formatIssueReturnDate(row.IssueDate, row.ReturnDate)}</span>
      ),
      minWidth: "200px",
    },
    { header: t("inventory.issueItem.table.issueTo"), accessor: "IssueTo", minWidth: "180px" },
    { header: t("inventory.issueItem.table.issuedBy"), accessor: "IssueBy", minWidth: "180px" },
    { header: t("inventory.issueItem.table.quantity"), accessor: "Quantity", minWidth: "100px" },
    {
      header: t("inventory.issueItem.table.status"),
      accessor: "Status",
      cell: (_: unknown, row: IssueItemsData) => <StatusButton item={row} />,
      minWidth: "180px",
    },
    {
      header: t("inventory.issueItem.table.action"),
      accessor: "Actions",
      cell: (_: unknown, row: IssueItemsData) => (
        <TableListActions onDelete={() => onDelete(row.Id)} />
      ),
      minWidth: "100px",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex justify-between items-center mb-6">
        {/* Left Side: Icon + Title */}
        <div className="flex items-center gap-4">
          <div className="rounded-full bg-blue-200 text-[#4E99AD] p-3">
            <MdInventory size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold">{t("inventory.issueItem.title")}</h1>
            <p className="text-gray-400 text-sm mt-1">{t("inventory.issueItem.subtitle")}</p>
          </div>
        </div>

        {/* Right Side: Search + Add Button */}
        <div className="flex items-center gap-4">
          <Input
            type="text"
            placeholder={t("inventory.issueItem.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64"
          />
          {actions?.includes("ADD") && <Button onClick={onAdd}>{t("inventory.issueItem.issueButton")}</Button>}
          <ExportMenu
            model="school.inventory.item.issue"
            userId={Number(localStorage.getItem("userId")) || 1}
            fields={[
              "item.name",
              "note",
              "category.name",
              "issue_to.first_name",
              "issued_by.first_name",
              "issue_date",
              "return_date",
              "quantity",
              "status"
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
          data={loading ? [] : paginatedData}
          loading={loading}
          pagination={pagination}
          totalItems={filteredData.length}
          onPaginationChange={handlePaginationChange}
        />
      </div>
    </div>
  );
};

export default IssueItemTablePage;
