"use client";

// ===== Package Imports =====
import React, { useRef } from "react";

// ===== MUI Imports =====
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";

// ===== Core Component Imports =====
import CardHeader from "@/shared/core/CardHeader";
import CustomTable from "@/shared/core/CustomTable";
import TableListActions, { TableListActionButton } from "@/shared/core/TableListActions";

// ===== Custom Hooks Imports =====
import { useTranslation } from "react-i18next";
import { useUrl } from "@/shared/hooks/useUrl";

// ===== Icon Imports =====
import { IoNewspaperOutline } from "react-icons/io5";
import { FiPlus } from "react-icons/fi";

// ===== Type Imports =====
import type { ExamGroup, ExamType } from "@/shared/services/examination";
import type { Column } from "@/shared/core/CustomTable";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";

// ===== Props Types =====
type ExamGroupDataTableProps = {
  data: ExamGroup[];
  total: number;
  pagination: { page: number; limit: number };
  isLoading: boolean;
  onEdit: (row: ExamGroup) => void;
  onDelete: (row: ExamGroup) => void;
  setPagination: (pagination: { page: number; limit: number }) => void;
  renderSearchBar: React.ReactNode;
  searchTerm?: string;
};

// ===== Exam Type DataTable Component =====
const ExamGroupDataTable = ({
  data,
  total,
  pagination,
  isLoading,
  onEdit,
  onDelete,
  setPagination,
  searchTerm = "",
  renderSearchBar = <React.Fragment />
}: ExamGroupDataTableProps): React.ReactNode => {
  // ===== Custom Hook =====
  const { t } = useTranslation();
  const { router } = useUrl();
  const tableRef = useRef<HTMLDivElement>(null);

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
  const columns: Column<ExamGroup>[] = [
    { header: t("examination.examGroup.table.serialNo"), accessor: "serialNo", width: "80px", align: "center" },
    {
      header: t("examination.examGroup.table.examGroupName"),
      accessor: "name",
      width: "250px",
      cell: (examGroupName, row) => (
        <Tooltip
          title={row?.description || t("examination.examGroup.table.noDescription")}
          placement="right"
          slotProps={{ popper: { className: "custom-1" } }}
        >
          <Typography fontSize="13.6px !important" width="fit-content">
            {examGroupName as string}
          </Typography>
        </Tooltip>
      )
    },
    {
      header: t("examination.examGroup.table.noOfExams"),
      accessor: "noOfExams",
      width: "125px",
      align: "center"
    },
    {
      header: t("examination.examGroup.table.examType"),
      accessor: "examType",
      width: "180px",
      cell: (value: unknown): React.ReactNode => {
        const examType = value as ExamType;
        return <Typography fontSize="13.6px !important">{examType?.name}</Typography>;
      }
    },
    {
      header: t("examination.examGroup.table.action"),
      accessor: "action",
      minWidth: "150px",
      align: "center",
      cell: (_: unknown, row): React.ReactNode => (
        <TableListActions
          onEdit={() => onEdit(row)}
          onDelete={() => onDelete(row)}
          actions={
            <TableListActionButton
              title={t("examination.examGroup.table.addExam")} 
              icon={<FiPlus color="#4E99AD" size={22} />}
              onClick={() => router.push(`/school-admin/examination/exam-group/exam-list?groupId=${row.id}`)}
            />
          }
        />
      )
    }
  ];

  // ===== Render =====
  return (
    <Card className="max-w-screen-2xl w-full mx-auto">
      {/* ===== Card Container ===== */}
      <Stack padding={3} gap={2}>
        <CardHeader
          title={t("examination.examGroup.list.title")}
          subTitle={t("examination.examGroup.list.subtitle")}
          startIcon={<IoNewspaperOutline size={28} className="bg-[#4E99AD]/10 text-[#4E99AD]" />}
          action={
            <div className="flex items-center gap-3">
              {renderSearchBar}
              <ExportMenu
                model="school.exam.group"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={["name", "exam_type.name", "description", "active_exam"]}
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

export default ExamGroupDataTable;
