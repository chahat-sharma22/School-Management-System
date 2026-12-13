"use client";

import React, { useMemo, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { FaEye } from "react-icons/fa";
import { useRouter } from "next/navigation";
import { Link } from "@mui/material";
import {
  Stack,
  Box,
  Typography,
  Paper,
  TextField,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
} from "@mui/material";
import CustomTable, { Column } from "@/shared/core/CustomTable";
import { ReportType } from "./index";

interface ReportTableProps {
  data: any[];
  selectedReport: ReportType;
}

const ReportTable: React.FC<ReportTableProps> = ({ data, selectedReport }) => {
  const router = useRouter();
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const [filteredData, setFilteredData] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [searchTerm, setSearchTerm] = useState("");
  const [openModal, setOpenModal] = useState(false);
  const [modalData, setModalData] = useState<any[]>([]);
  const [noDataMessage, setNoDataMessage] = useState<string | null>(null);

  // Mounting flag
  useEffect(() => setMounted(true), []);
  // Initially show all data
  useEffect(() => setFilteredData(data), [data]);

  const capitalize = (text: string) =>
    text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

  const formatCellValue = (value: any): string => {
    if (value === null || value === undefined) return "-";
    if (typeof value === "object") {
      if (value.__class__ === "date") {
        return `${value.year}-${String(value.month).padStart(2, "0")}-${String(
          value.day
        ).padStart(2, "0")}`;
      }
      if (value instanceof Date) return value.toISOString().split("T")[0];
      return JSON.stringify(value);
    }
    return String(value);
  };

  // 🔍 Search functionality
  useEffect(() => {
    const lowerSearch = searchTerm.toLowerCase().trim();
    if (!lowerSearch) {
      setFilteredData(data);
      setPagination({ page: 1, limit: 10 });
      return;
    }
    const result = data.filter((row) =>
      Object.values(row).some((val) =>
        formatCellValue(val).toLowerCase().includes(lowerSearch)
      )
    );
    setFilteredData(result);
    setPagination({ page: 1, limit: 10 });
  }, [searchTerm, data]);

  // 🧱 Table columns
  const columns: Column[] = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return [];

    const cols: Column[] = Object.keys(filteredData[0])
      .filter((key) => !(selectedReport === "dailyCollection" && key === "payment_ids"))
      .map((key) => {
        // Make "name" clickable for payroll
        if (selectedReport === "payroll" && key === "name") {
          return {
            header: key.replace(/_/g, " ").toUpperCase(),
            accessor: key,
            cell: (_value: any, row: any) => (
              <Link
                component="button"
                variant="body2"
                underline="none"    
                onClick={() =>
                  router.push(`/school-admin/profile?id=${row.staff_id}&role=${row.role}`)
                }
                sx={{ color: "#4E99AD", cursor: "pointer" }}
              >
                {row.name}
              </Link>
            ),
            align: "left",
            minWidth: "150px",
          };
        }

        // Default column
        return {
          header: key.replace(/_/g, " ").toUpperCase(),
          accessor: key,
          cell: (value: any) => formatCellValue(value),
          align: "left",
          minWidth: "110px",
        };
      });

    // VIEW column for dailyCollection
    if (selectedReport === "dailyCollection") {
      cols.push({
        header: t("reports.table.view"),
        accessor: "view",
        align: "center",
        cell: (_value: any, row: any) => (
          <FaEye
            size={20}
            onClick={() => {
              const dateString = formatCellValue(row.date);
              const amount = Number(row.amount || 0);

              if (amount <= 0) {
                setModalData([]);
                setNoDataMessage(t("reports.table.noDataForDate"));
                setOpenModal(true);
                return;
              }

              const allSameDate = data.filter(
                (item) => formatCellValue(item.date) === dateString
              );
              setModalData(allSameDate);
              setNoDataMessage(null);
              setOpenModal(true);
            }}
            style={{ color: "grey", cursor: "pointer", transition: "0.2s ease" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#4E99AD")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "grey")}
          />
        ),
        minWidth: "10px",
      });
    }

    return cols;
  }, [filteredData, selectedReport, data, router, t]);

  // 📑 Pagination or full data
  const paginatedData = useMemo(() => {
    // Show all rows for payroll
    if (selectedReport === "payroll") return filteredData;

    const start = (pagination.page - 1) * pagination.limit;
    return filteredData.slice(start, start + pagination.limit);
  }, [filteredData, pagination, selectedReport]);

  // ✅ Grand Total row for filtered data
  const totalsRow: Record<string, any> = useMemo(() => {
    const totals: Record<string, any> = {};
    if (!filteredData || filteredData.length === 0) return totals;

    Object.keys(filteredData[0]).forEach((key) => {
      const numericValues = filteredData
        .map((row) => Number(row[key]))
        .filter((v) => !isNaN(v));
      totals[key] = numericValues.length > 0 ? numericValues.reduce((a, b) => a + b, 0) : "";
    });

    totals[Object.keys(filteredData[0])[0]] = t("reports.table.grandTotal");
    return totals;
  }, [filteredData, t]);

  // Combine paginated data + Grand Total
  const dataWithTotals = useMemo(() => [...paginatedData, totalsRow], [paginatedData, totalsRow]);

  if (!mounted || !filteredData) return null;

  return (
    <Paper sx={{ p: 2, mt: 2 }}>
      {/* Header + Search */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography sx={{ fontWeight: 700, fontSize: "2rem" }}>
          {t("reports.common.reportTitle", { name: t(`reports.${selectedReport}.label`) })}
        </Typography>
        <TextField
          size="small"
          placeholder={t("reports.table.searchPlaceholder")}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </Stack>

      <Divider sx={{ mb: 2 }} />

      {/* Table */}
      <Box position="relative">
        <CustomTable
          columns={columns}
          data={dataWithTotals}
          totalItems={filteredData.length}
          pagination={selectedReport === "payroll" ? undefined : pagination}
          onPaginationChange={setPagination}
        />
      </Box>

      {/* Modal for dailyCollection VIEW */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="lg" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, fontSize: "1.5rem", backgroundColor: "#f5f5f5", borderBottom: "1px solid #e0e0e0" }}>
          {t("reports.table.collectionDetails")}
        </DialogTitle>

        <DialogContent sx={{ p: 2, backgroundColor: "#fff" }}>
          {noDataMessage ? (
            <Typography textAlign="center" sx={{ py: 4, color: "grey", fontWeight: 500 }}>
              {noDataMessage}
            </Typography>
          ) : (
            <CustomTable
              columns={columns.filter((col) => col.accessor !== "view")}
              data={modalData}
              totalItems={modalData.length}
              pagination={{ page: 1, limit: modalData.length }}
              onPaginationChange={() => {}}
            />
          )}
        </DialogContent>

        <DialogActions sx={{ backgroundColor: "#f5f5f5", borderTop: "1px solid #e0e0e0" }}>
          <Button 
            onClick={() => setOpenModal(false)} 
            variant="outlined" 
            color="primary"
            sx={{
              color: "#4E99AD",
              borderColor: "#4E99AD",
              "&:hover": {
                borderColor: "#4E99AD",
                backgroundColor: "#4E99AD",
                color: "white"
              }
            }}
          >
            {t("reports.table.close")}
          </Button>
        </DialogActions>
      </Dialog>

      <style jsx>{`
        .grand-total-row {
          font-weight: 700;
          background-color: #f5f5f5;
        }
      `}</style>
    </Paper>
  );
};

export default ReportTable;
