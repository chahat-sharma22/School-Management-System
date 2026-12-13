"use client";

// ===== Package Imports =====
import React, { useRef } from "react";

// ===== MUI Imports =====
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";

// ===== Core Component Imports =====
import CardHeader from "@/shared/core/CardHeader";
import CustomTable from "@/shared/core/CustomTable";
import TableListActions from "@/shared/core/TableListActions";

// ===== Functional Imports =====
import { useTranslation } from "react-i18next";

// ===== Icon Imports =====
import { IoNewspaperOutline } from "react-icons/io5";

// ===== Type Imports =====
import type { ExamType } from "@/shared/services/examination";
import type { Column } from "@/shared/core/CustomTable";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";

// ===== Props Types =====
type ExamTypeDataTableProps = {
  data: ExamType[];
  total: number;
  pagination: { page: number; limit: number };
  isLoading: boolean;
  onEdit: (row: ExamType) => void;
  onDelete: (row: ExamType) => void;
  setPagination: (pagination: { page: number; limit: number }) => void;
  renderSearchBar: React.ReactNode;
  searchTerm?: string;
};

// ===== Exam Type DataTable Component =====
const ExamTypeDataTable = ({
  data,
  total,
  pagination,
  isLoading,
  onEdit,
  onDelete,
  setPagination,
  searchTerm = "",
  renderSearchBar = <React.Fragment />
}: ExamTypeDataTableProps): React.ReactNode => {
  const tableRef = useRef<HTMLDivElement>(null);
  // ===== Translation Hook =====
  const { t } = useTranslation();

  const buildExportFilters = (searchTerm = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;

    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)], ["is_deleted", "=", false]);
    }

    if (searchTerm) {
      filters.push(["name", "ilike", `%${searchTerm}%`]);
    }

    return filters;
  };

  // ===== Constants =====
  const columns: Column<ExamType>[] = [
    { header: t("examination.examType.table.serialNo"), accessor: "serialNo", width: "80px", align: "center" },
    { header: t("examination.examType.table.examTypeName"), accessor: "name", width: "fit-content" },
    {
      header: t("examination.examType.table.action"),
      accessor: "action",
      minWidth: "150px",
      align: "center",
      cell: (_: unknown, row): React.ReactNode => (
        <TableListActions onEdit={() => onEdit(row)} onDelete={() => onDelete(row)} />
      )
    }
  ];

  // ===== Render =====
  return (
    <Card className="max-w-screen-2xl w-full mx-auto">
      {/* ===== Card Container ===== */}
      <Stack padding={3} gap={2}>
        {/* ===== Card Header ===== */}
        <CardHeader
          title={t("examination.examType.list.title")}
          subTitle={t("examination.examType.list.subtitle")}
          startIcon={<IoNewspaperOutline size={28} className="bg-[#4E99AD]/10 text-[#4E99AD]" />}
          action={
            <div className="flex items-center gap-3">
              {renderSearchBar}
              <ExportMenu
                model="school.exam.type"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={["name"]}
                filters={buildExportFilters(searchTerm)}
                disabled={isLoading || total === 0}
                fileName="result"
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
              />
            </div>
          }
        />

        <Divider />
        {/* ===== Card Content ===== */}
        <div ref={tableRef} className="table-print-container">
          <CustomTable
            columns={columns}
            data={data}
            totalItems={total}
            loading={isLoading}
            pagination={pagination}
            onPaginationChange={setPagination}
          />
        </div>
      </Stack>
    </Card>
  );
};

export default ExamTypeDataTable;
