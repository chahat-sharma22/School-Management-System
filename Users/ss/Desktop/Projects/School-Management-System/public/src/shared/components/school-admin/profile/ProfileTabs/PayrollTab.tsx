/* eslint-disable max-len */
"use client";

import type { ReactNode } from "react";
import React, { useState, useMemo, useCallback } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useCurrencyStore } from "@/lib/store/currencyStore";

import {
  Card,
  Chip,
  Button,
  Stack,
  Typography,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  FormControl,
  InputAdornment,
  OutlinedInput,
  Pagination,
} from "@mui/material";
import {
  Search as SearchIcon,
  AccountBalanceWallet,
  TrendingUp,
  AttachMoney,
  RemoveCircleOutline,
} from "@mui/icons-material";
import { styled } from "@mui/material/styles";
import CustomTable, { Column } from "@/shared/core/CustomTable";
import { MdTableChart, MdGridOn, MdPictureAsPdf } from "react-icons/md";
import { useStaffPayrolls, PayrollEntry } from "@/shared/components/school-admin/profile/Services/payRollTab";
import PayslipDialog from "@/components/ui/paySlipDialog";

// Styled components for status badges
const StatusChip = styled(Chip)(({ status }: { status: string }) => ({
  backgroundColor:
    status === "Paid" ? "#d1fae5" : status === "Generated" ? "#fef3c7" : "#fecaca",
  color:
    status === "Paid" ? "#065f46" : status === "Generated" ? "#92400e" : "#991b1b",
  fontSize: "0.75rem",
  height: "24px",
  fontWeight: 500,
}));

// Status cell renderer
const renderStatusCell = (value: string) => <StatusChip label={value} status={value} />;

// Summary card component
const SummaryCard = ({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) => (
  <Card
    variant="outlined"
    sx={{
      p: { xs: 2, sm: 3 }, // Smaller padding on extra-small screens
      border: "1px solid #e5e7eb",
      borderRadius: "0.5rem",
      width: { xs: "100%", sm: "auto" }, // Full width on xs, auto on sm and above
      flex: { xs: "none", sm: 1 }, // Disable flex grow on xs, enable on sm
      boxSizing: "border-box",
    }}
  >
    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
      <Typography variant="h6" fontWeight="normal" color="text.primary">
        {label}
      </Typography>
      {icon}
    </Stack>
    <Typography variant="body2" color="text.secondary" mb={1}>
      {value}
    </Typography>
  </Card>
);

// Transform PayrollEntry to table row shape
type TableRow = {
  id: number;
  payslipNumber: string;
  monthYear: string;
  date: string;
  mode: string;
  status: string;
  netSalary: string;
};

const transformToTableRows = (payrolls: PayrollEntry[]): TableRow[] => {
  return payrolls.map((payroll) => ({
    id: payroll.id,
    payslipNumber: payroll.number,
    monthYear: `${payroll.month} - ${payroll.year}`,
    date: payroll.paymentDate,
    mode: payroll.paymentMode,
    status: payroll.status,
    netSalary: payroll.netSalary.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
  }));
};

// PayrollTab component
const PayrollTab = () => {
  const { payrollData, loading, error, refetch } = useStaffPayrolls();
  const [searchValue, setSearchValue] = useState("");
  const [showColumnDropdown, setShowColumnDropdown] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState({
    payslipNumber: true,
    monthYear: true,
    date: true,
    mode: true,
    status: true,
    netSalary: true,
    action: true,
  });
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [isPayslipOpen, setIsPayslipOpen] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState<PayrollEntry | null>(null);
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const currencyCode = useCurrencyStore((s) => s.currencyCode) || "USD";
  // Use precomputed totals from payrollData
  const summaries = useMemo(() => {
    const formatCurrency = (value: number) =>
      value.toLocaleString("en-US", {
        style: "currency",
        currency: currencyCode,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).replace(currencySymbol, "");

    const payroll = payrollData[0] || {
      totalNetPaid: 0,
      totalGrossSalary: 0,
      totalEarnings: 0,
      totalDeductions: 0,
    };

    return {
      totalNetSalaryPaid: formatCurrency(payroll.totalNetPaid),
      totalGrossSalary: formatCurrency(payroll.totalGrossSalary),
      totalEarning: formatCurrency(payroll.totalEarnings),
      totalDeduction: formatCurrency(payroll.totalDeductions),
    };
  }, [payrollData]);

  // Transform payroll data to table rows
  const tableRows = useMemo(() => transformToTableRows(payrollData), [payrollData]);

  // Filter data based on search
  const filteredData = useMemo(() => {
    if (!searchValue) return tableRows;
    return tableRows.filter((row: TableRow) =>
      Object.values(row).some((value) =>
        String(value).toLowerCase().includes(searchValue.toLowerCase())
      )
    );
  }, [searchValue, tableRows]);

  // Pagination logic
  const totalPages = Math.ceil(filteredData.length / pagination.limit);
  const startIndex = (pagination.page - 1) * pagination.limit;
  const endIndex = startIndex + pagination.limit;
  const currentRecords = filteredData.slice(startIndex, endIndex);

  const handlePaginationChange = (newPagination: { page: number; limit: number }) => {
    setPagination(newPagination);
  };

  const toggleColumn = (column: keyof typeof visibleColumns) => {
    setVisibleColumns((prev) => ({ ...prev, [column]: !prev[column] }));
  };

  const restoreAllColumns = () => {
    setVisibleColumns({
      payslipNumber: true,
      monthYear: true,
      date: true,
      mode: true,
      status: true,
      netSalary: true,
      action: true,
    });
  };

  const copyToClipboard = () => {
    const text = filteredData
      .map(
        (log) =>
          `Payslip #: ${log.payslipNumber}\nMonth-Year: ${log.monthYear}\nDate: ${log.date}\nMode: ${log.mode}\nStatus: ${log.status}\nNet Salary: ${log.netSalary}\n---`
      )
      .join("\n\n");
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  const downloadCSV = () => {
    const headers = Object.keys(visibleColumns)
      .filter((key) => visibleColumns[key as keyof typeof visibleColumns] && key !== "action")
      .map((key) => key.replace(/([A-Z])/g, " $1").trim());
    const rows = filteredData.map((log) =>
      Object.keys(visibleColumns)
        .filter((key) => visibleColumns[key as keyof typeof visibleColumns] && key !== "action")
        .map((key) => log[key as keyof TableRow] || "N/A")
    );

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payrolls-log-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const downloadExcel = () => {
    downloadCSV(); // Excel download reuses CSV logic for simplicity
  };

  const downloadPDF = () => {
    try {
      const doc = new jsPDF("p", "mm", "a4");

      // Add header
      doc.setFontSize(16);
      doc.setTextColor(40, 40, 40);
      doc.text("Payrolls Log", 14, 15);

      // Prepare headers and column data based on visible columns
      const headers: string[] = [];
      const columnKeys: (keyof TableRow)[] = [];
      const columnStyles: any = {};
      let columnIndex = 0;

      const columnConfig: Record<string, { header: string; width: number }> = {
        payslipNumber: { header: "Payslip #", width: 25 },
        monthYear: { header: "Month - Year", width: 35 },
        date: { header: "Date", width: 30 },
        mode: { header: "Mode", width: 25 },
        status: { header: "Status", width: 20 },
        netSalary: { header: `Net Salary (${currencySymbol})`, width: 25 },
      };

      Object.keys(visibleColumns)
        .filter((key) => visibleColumns[key as keyof typeof visibleColumns] && key !== "action")
        .forEach((key) => {
          headers.push(columnConfig[key].header);
          columnKeys.push(key as keyof TableRow);
          columnStyles[columnIndex] = { columnWidth: columnConfig[key].width };
          columnIndex++;
        });

      // Prepare table body
      const body: any[][] = filteredData.map((log) => {
        const row: any[] = [];
        columnKeys.forEach((key) => {
          row.push(log[key] || "N/A");
        });
        return row;
      });

      // Generate the table
      autoTable(doc, {
        head: [headers],
        body,
        startY: 25,
        theme: "grid",
        styles: {
          fontSize: 8,
          cellPadding: 3,
          overflow: "linebreak",
          lineColor: [200, 200, 200],
          lineWidth: 0.1,
        },
        headStyles: {
          fillColor: [79, 70, 229],
          textColor: 255,
          fontStyle: "bold",
          fontSize: 9,
          cellPadding: 4,
        },
        bodyStyles: {
          textColor: [40, 40, 40],
          fontSize: 8,
        },
        alternateRowStyles: {
          fillColor: [248, 248, 248],
        },
        columnStyles,
        margin: { top: 25, left: 14, right: 14 },
        tableWidth: "auto",
      });

      // Save the PDF
      doc.save(`payrolls-log-${new Date().toISOString().split("T")[0]}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Error generating PDF. Please try again.");
    }
  };

  // Action cell renderer
  const renderActionCell = useCallback(
    (id: number) => {
      const handleClick = () => {
        const fullPayroll = payrollData.find((p) => p.id === id);
        if (fullPayroll) {
          setSelectedPayroll(fullPayroll);
          setIsPayslipOpen(true);
        }
      };

      return (
        <Button
          variant="outlined"
          size="small"
          onClick={handleClick}
          sx={{
            minWidth: "auto",
            px: 1,
            fontSize: "0.5rem",
            textTransform: "none",
            borderRadius: 0.5,
          }}
        >
          Payslip
        </Button>
      );
    },
    [payrollData]
  );

  // Dynamic columns definition
  const columns: Column<TableRow>[] = useMemo(() => {
    const cols: Column<TableRow>[] = [];
    const columnDefinitions: Record<
      string,
      Omit<Column<TableRow>, "accessor"> & { accessor: keyof TableRow }
    > = {
      payslipNumber: {
        header: "Payslip #",
        accessor: "payslipNumber",
        align: "left",
        width: "110px",
        sortable: true,
      },
      monthYear: {
        header: "Month - Year",
        accessor: "monthYear",
        align: "left",
        width: "120px",
        sortable: true,
      },
      date: {
        header: "Date",
        accessor: "date",
        align: "left",
        width: "100px",
        sortable: true,
      },
      mode: {
        header: "Mode",
        accessor: "mode",
        align: "left",
        width: "100px",
        sortable: true,
      },
      status: {
        header: "Status",
        accessor: "status",
        align: "center",
        width: "100px",
        cell: renderStatusCell,
      },
      netSalary: {
        header: "Net Salary",
        accessor: "netSalary",
        align: "right",
        width: "140px",
        sortable: true,
      },
      action: {
        header: "Action",
        accessor: "id",
        align: "center",
        width: "110px",
        cell: (value: number) => renderActionCell(value),
      },
    };

    Object.keys(visibleColumns)
      .filter((key) => visibleColumns[key as keyof typeof visibleColumns])
      .forEach((key) => {
        cols.push(columnDefinitions[key]);
      });

    return cols;
  }, [visibleColumns, renderActionCell]);

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Typography variant="h6" color="error">
            Error: {error}
          </Typography>
          <Button onClick={refetch} variant="contained" sx={{ mt: 2 }}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <style jsx global>{`
        .print-only {
          display: none;
        }
        .no-print {
          display: block;
        }
        @media print {
          .print-only {
            display: block !important;
          }
          .no-print {
            display: none !important;
          }
          .printable-table {
            display: table !important;
            table-layout: fixed !important;
            width: 100% !important;
          }
          .printable-table thead,
          .printable-table tbody,
          .printable-table tr,
          .printable-table td,
          .printable-table th {
            display: table-row !important;
            width: auto !important;
          }
          .printable-table td,
          .printable-table th {
            display: table-cell !important;
            padding: 4px !important;
            border: 1px solid #c8c8c8 !important;
            font-size: 8pt !important;
            vertical-align: top !important;
          }
          .printable-table th {
            background-color: #4f46e5 !important;
            color: #ffffff !important;
            font-weight: bold !important;
            text-align: left !important;
          }
          .printable-table th.text-center {
            text-align: center !important;
          }
          .printable-table tbody tr:nth-child(even) {
            background-color: #f8f8f8 !important;
          }
          .payslip-col {
            width: 15% !important;
          }
          .month-year-col {
            width: 20% !important;
          }
          .date-col {
            width: 15% !important;
          }
          .mode-col {
            width: 15% !important;
          }
          .status-col {
            width: 15% !important;
          }
          .net-salary-col {
            width: 10% !important;
          }
          .action-col {
            width: 10% !important;
          }
          body {
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .min-h-screen {
            min-height: auto !important;
          }
          .max-w-2xl {
            max-width: none !important;
          }
          .hover\\:bg-slate-50:hover {
            background-color: transparent !important;
          }
          .inline-flex {
            display: inline-flex !important;
          }
          .w-5.h-5 {
            width: 10px !important;
            height: 10px !important;
          }
          svg {
            width: 6px !important;
            height: 6px !important;
          }
          .whitespace-nowrap {
            white-space: normal !important;
          }
        }
        .MuiTableCell-root {
          font-size: 0.75rem !important;
          white-space: normal !important;
          word-break: break-word !important;
          overflow: visible !important;
        }
        .MuiTableCell-head {
          font-size: 0.75rem !important;
          white-space: normal !important;
          word-break: break-word !important;
          overflow: visible !important;
        }
        /* Ensure cards stack vertically on smaller screens */
        @media (max-width: 1060px) {
          .summary-card-container {
            flex-direction: column !important;
            gap: 16px !important; /* Matches spacing: 2 */
          }
          .MuiCard-root {
            width: 100% ! important;
            max-width: 100% !important; /* Ensure full width */
            margin-bottom: 16px !important; /* Consistent spacing */
          }
        }
      `}</style>
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto">
          {/* Summary cards */}
          <div className="bg-white mb-4 p-6">
            <Stack
              className="summary-card-container"
              direction={{ xs: "column", sm: "row" }}
              spacing={{ xs: 2, sm: 2 }}
              sx={{
                display: "flex",
                flexDirection: { xs: "column", sm: "row" }, // Explicit flex direction
                alignItems: { xs: "stretch", sm: "flex-start" },
                width: "100%",
                gap: { xs: "16px", sm: "16px" }, // Consistent gap
              }}
            >
              <SummaryCard
                label="Total Net Salary Paid"
                value={summaries.totalNetSalaryPaid}
                icon={<AccountBalanceWallet sx={{ fontSize: 24, color: "grey.400" }} />}
              />
              <SummaryCard
                label="Total Gross Salary"
                value={summaries.totalGrossSalary}
                icon={<AttachMoney sx={{ fontSize: 24, color: "grey.400" }} />}
              />
              <SummaryCard
                label="Total Earnings"
                value={summaries.totalEarning}
                icon={<TrendingUp sx={{ fontSize: 24, color: "grey.400" }} />}
              />
              <SummaryCard
                label="Total Deductions"
                value={summaries.totalDeduction}
                icon={<RemoveCircleOutline sx={{ fontSize: 24, color: "grey.400" }} />}
              />
            </Stack>
          </div>

          {/* Main Content Card */}
          <div className="bg-white shadow-sm rounded-lg border border-slate-200">
            {/* Search Bar */}
            <div className="p-3 border-b border-slate-200 bg-slate-50 no-print">
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-md">
                  <svg
                    className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                  <input
                    type="text"
                    placeholder="Search by payslip, month, status or mode..."
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-transparent bg-white"
                    aria-label="Search payrolls"
                  />
                </div>

                <div className="flex items-center gap-1.5 border-l border-slate-300 pl-3">
                  {/* Copy Button */}
                  <button
                    onClick={copyToClipboard}
                    className="p-1.5 hover:bg-slate-200 rounded transition-colors group"
                    title="Copy to clipboard"
                  >
                    <svg
                      className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-800"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                  </button>

                  {/* Excel Button */}
                  <button
                    onClick={downloadExcel}
                    className="p-1.5 hover:bg-green-50 rounded transition-colors group"
                    title="Download Excel"
                  >
                    <MdGridOn className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-700" />
                  </button>

                  {/* CSV Button */}
                  <button
                    onClick={downloadCSV}
                    className="p-1.5 hover:bg-[#4E99AD]/10 rounded transition-colors group"
                    title="Download CSV"
                  >
                    <MdTableChart className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-900" />
                  </button>

                  {/* PDF Button */}
                  <button
                    onClick={downloadPDF}
                    className="p-1.5 hover:bg-red-50 rounded transition-colors group"
                    title="Download PDF"
                  >
                    <MdPictureAsPdf className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-700" />
                  </button>

                  {/* Columns Dropdown */}
                  <div className="relative">
                    <button
                      onClick={() => setShowColumnDropdown(!showColumnDropdown)}
                      className="p-1.5 hover:bg-slate-200 rounded transition-colors group"
                      title="Manage columns"
                    >
                      <svg
                        className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-800"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2"
                        />
                      </svg>
                    </button>

                    {showColumnDropdown && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setShowColumnDropdown(false)}
                        ></div>
                        <div className="absolute right-0 mt-2 w-52 bg-white rounded-lg shadow-lg border border-slate-200 z-20">
                          <div className="p-3">
                            <div className="text-xs font-semibold text-slate-700 px-2 py-1.5 mb-2 border-b border-slate-200">
                              Toggle Columns
                            </div>
                            {Object.entries(visibleColumns).map(([key, value]) => (
                              <label
                                key={key}
                                className="flex items-center px-2 py-2 hover:bg-slate-50 rounded cursor-pointer transition-colors"
                              >
                                <input
                                  type="checkbox"
                                  checked={value}
                                  onChange={() => toggleColumn(key as keyof typeof visibleColumns)}
                                  className="mr-2.5 w-3.5 h-3.5 text-[#4E99AD] rounded border-slate-300 focus:ring-2 focus:ring-[#4E99AD]"
                                />
                                <span className="text-sm text-slate-700 capitalize">
                                  {key.replace(/([A-Z])/g, " $1").trim()}
                                </span>
                              </label>
                            ))}
                            <div className="border-t border-slate-200 mt-2 pt-2">
                              <button
                                onClick={restoreAllColumns}
                                className="w-full text-xs text-[#4E99AD] hover:text-[#4E99AD]/80 font-medium px-2 py-2 hover:bg-[#4E99AD]/10 rounded transition-colors"
                              >
                                Restore All Columns
                              </button>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="text-sm text-slate-600 font-medium border-l border-slate-300 pl-3">
                  {filteredData.length} {filteredData.length === 1 ? "record" : "records"}
                </div>
              </div>
            </div>

            <CustomTable<TableRow>
              columns={columns}
              data={loading ? [] : currentRecords}
              pagination={pagination}
              totalItems={filteredData.length}
              onPaginationChange={handlePaginationChange}
              loading={loading}
              className="no-print"
              isDashboard={true}
              isPieChartComponent={false}
              maxHeight="700px"
            />

            {/* Empty state for print */}
            {loading || currentRecords.length === 0 ? (
              <div className="print-only px-6 py-12 text-center">
                {loading ? (
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="w-8 h-8 border-3 border-[#4E99AD] border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-sm text-slate-600 font-medium">
                      Loading payroll records...
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2">
                    <svg
                      className="w-12 h-12 text-slate-300"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <p className="text-sm font-medium text-slate-600">No records found</p>
                    <p className="text-xs text-slate-500">Try adjusting your search criteria</p>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {isPayslipOpen && selectedPayroll && (
        <PayslipDialog
          isOpen={isPayslipOpen}
          onClose={() => setIsPayslipOpen(false)}
          payroll={selectedPayroll}
        />
      )}
    </>
  );
};

export default PayrollTab;