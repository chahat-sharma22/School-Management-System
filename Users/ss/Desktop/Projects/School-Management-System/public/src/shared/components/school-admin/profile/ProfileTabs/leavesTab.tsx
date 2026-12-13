/* eslint-disable max-len */
"use client";

import type { ReactNode } from "react";
import React, { useState, useMemo } from "react";
import jsPDF from "jspdf";
import autoTable from 'jspdf-autotable';

import type { SxProps } from "@mui/material";
import {
  Box,
  Card,
  Chip,
  IconButton,
  Stack,
  Typography,
  TableSortLabel,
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
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider
} from "@mui/material";
import { 
  Visibility, 
  Search as SearchIcon,
  MedicalServices,
  EventNote,
  ChildCare,
  Description,
  Close,
  Print 
} from "@mui/icons-material";
import { styled } from "@mui/material/styles";
import FormInput from "@/shared/core/FormInput"; // Assuming this is available
import CustomTable, { Column } from "@/shared/core/CustomTable"; // Import the provided CustomTable
import { MdTableChart, MdGridOn, MdPictureAsPdf, MdLocalPrintshop } from 'react-icons/md';
import { useStaffLeaves, type LeaveEntry, type Balances } from "@/shared/components/school-admin/profile/Services/leavesAPI"; // Import the hook

// Extend LeaveEntry type to include name and staffId for dialog

// Styled components for status badges
const StatusChip = styled(Chip)(({ status }: { status: string }) => ({
  backgroundColor:
    status === "Pending" ? "#fef3c7" :
    status === "Disapproved" ? "#fecaca" :
    status === "Approved" ? "#d1fae5" : "#e5e7eb",
  color:
    status === "Pending" ? "#92400e" :
    status === "Disapproved" ? "#991b1b" :
    status === "Approved" ? "#065f46" : "#374151",
  fontSize: "0.75rem",
  height: "24px"
}));

// Status cell renderer
const renderStatusCell = (value: string) => <StatusChip label={value} status={value} />;

// Leave type card component
const LeaveCard = ({ type, total, used, available, icon }: {
  type: string;
  total: number;
  used: number;
  available: number;
  icon: ReactNode;
}) => (
  <Card
    variant="outlined"
    sx={{
      p: 3,
      border: "1px solid #e5e7eb",
      borderRadius: "0.5rem",
      flex: 1,
      textAlign: "left"
    }}
  >
    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
      <Typography variant="h6" fontWeight="medium" color="text.primary">
        {type} ({total})
      </Typography>
      {icon}
    </Stack>
    <Typography variant="body2" color="text.secondary" mb={1}>
      Used: {used}
    </Typography>
    <Typography variant="body2" color="text.secondary">
      Available: {available}
    </Typography>
  </Card>
);

// LeavesTab component (now UI-only, using the hook)
const LeavesTab = () => {
  const { leaveData, balances, loading, error, medicalLeaveTotal, casualLeaveTotal, maternityLeaveTotal } = useStaffLeaves();
  const [searchValue, setSearchValue] = useState("");
  const [showColumnDropdown, setShowColumnDropdown] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState({
    leaveType: true,
    leaveDate: true,
    days: true,
    applyDate: true,
    status: true,
    action: true
  });
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });

  // Dialog state
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState<LeaveEntry | null>(null);

  const handleView = (row: LeaveEntry) => {
    setSelectedLeave(row);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedLeave(null);
  };

  // Action cell renderer - now defined inside the component
  const renderActionCell = (row: LeaveEntry) => (
    <IconButton size="small" color="default" onClick={() => handleView(row)}>
      <Visibility fontSize="small" />
    </IconButton>
  );

  // Filter data based on search
  const filteredData = useMemo(() => {
    if (!searchValue) return leaveData;
    return leaveData.filter((row: LeaveEntry) =>
      row.leaveType.toLowerCase().includes(searchValue.toLowerCase()) ||
      row.leaveDate.toLowerCase().includes(searchValue.toLowerCase()) ||
      row.status.toLowerCase().includes(searchValue.toLowerCase())
    );
  }, [searchValue, leaveData]);

  // Pagination logic
  const totalPages = Math.ceil(filteredData.length / pagination.limit);
  const startIndex = (pagination.page - 1) * pagination.limit;
  const endIndex = startIndex + pagination.limit;
  const currentRecords = filteredData.slice(startIndex, endIndex);
  const handlePaginationChange = (newPagination: { page: number; limit: number }) => {
    setPagination(newPagination);
  };

  const toggleColumn = (column: keyof typeof visibleColumns) => {
    setVisibleColumns(prev => ({ ...prev, [column]: !prev[column] }));
  };

  const restoreAllColumns = () => {
    setVisibleColumns({
      leaveType: true,
      leaveDate: true,
      days: true,
      applyDate: true,
      status: true,
      action: true
    });
  };

  const copyToClipboard = () => {
    const text = filteredData.map(log => 
      `Leave Type: ${log.leaveType}\nLeave Date: ${log.leaveDate}\nDays: ${log.days}\nApply Date: ${log.applyDate}\nStatus: ${log.status}\n---`
    ).join('\n\n');
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  const downloadCSV = () => {
    const headers = ['Leave Type', 'Leave Date', 'Days', 'Apply Date', 'Status'];
    const rows = filteredData.map(log => [
      log.leaveType,
      log.leaveDate,
      log.days,
      log.applyDate,
      log.status
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leaves-log-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const downloadExcel = () => {
    downloadCSV();
  };

  const downloadPDF = () => {
    try {
      const doc = new jsPDF('p', 'mm', 'a4');
      
      // Add header
      doc.setFontSize(16);
      doc.setTextColor(40, 40, 40);
      doc.text('Leaves Log', 14, 15);

      // Prepare headers and column data based on visible columns
      const headers: string[] = [];
      const columnKeys: (keyof LeaveEntry)[] = [];
      const columnStyles: any = {};
      let columnIndex = 0;

      // Define column configuration
      if (visibleColumns.leaveType) {
        headers.push('Leave Type');
        columnKeys.push('leaveType');
        columnStyles[columnIndex] = { cellWidth: 30 };
        columnIndex++;
      }
      if (visibleColumns.leaveDate) {
        headers.push('Leave Date');
        columnKeys.push('leaveDate');
        columnStyles[columnIndex] = { cellWidth: 40 };
        columnIndex++;
      }
      if (visibleColumns.days) {
        headers.push('Days');
        columnKeys.push('days');
        columnStyles[columnIndex] = { cellWidth: 15 };
        columnIndex++;
      }
      if (visibleColumns.applyDate) {
        headers.push('Apply Date');
        columnKeys.push('applyDate');
        columnStyles[columnIndex] = { cellWidth: 25 };
        columnIndex++;
      }
      if (visibleColumns.status) {
        headers.push('Status');
        columnKeys.push('status');
        columnStyles[columnIndex] = { cellWidth: 20 };
        columnIndex++;
      }

      // Prepare table body
      const body: any[][] = filteredData.map((log) => {
        const row: any[] = [];
        columnKeys.forEach((key) => {
          let value = '';
          switch (key) {
            case 'leaveType':
              value = log.leaveType || 'N/A';
              break;
            case 'leaveDate':
              value = log.leaveDate || 'N/A';
              break;
            case 'days':
              value = log.days.toString() || 'N/A';
              break;
            case 'applyDate':
              value = log.applyDate || 'N/A';
              break;
            case 'status':
              value = log.status || 'N/A';
              break;
            default:
              value = 'N/A';
          }
          row.push(value);
        });
        return row;
      });

      // Generate the table
      autoTable(doc, {  // Pass doc as first arg
        head: [headers],
        body: body,
        startY: 25,
        theme: 'grid',
        styles: {
          fontSize: 8,
          cellPadding: 3,
          overflow: 'linebreak',
          lineColor: [200, 200, 200],
          lineWidth: 0.1,
        },
        headStyles: {
          fillColor: [79, 70, 229],
          textColor: 255,
          fontStyle: 'bold',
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
        columnStyles: columnStyles,
        margin: { top: 25, left: 14, right: 14 },
        tableWidth: 'auto',
      });

      // Save the PDF
      doc.save(`leaves-log-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Columns definition using the Column interface
  const columns: Column<LeaveEntry>[] = useMemo(() => {
    const cols: Column<LeaveEntry>[] = [];

    if (visibleColumns.leaveType) {
      cols.push({
        header: "Leave Type",
        accessor: "leaveType",
        align: "left",
        width: "20%",
        sortable: true
      });
    }

    if (visibleColumns.leaveDate) {
      cols.push({
        header: "Leave Date",
        accessor: "leaveDate",
        align: "left",
        width: "25%",
        sortable: true
      });
    }

    if (visibleColumns.days) {
      cols.push({
        header: "Days",
        accessor: "days",
        align: "center",
        width: "10%",
        sortable: true
      });
    }

    if (visibleColumns.applyDate) {
      cols.push({
        header: "Apply Date",
        accessor: "applyDate",
        align: "left",
        width: "20%",
        sortable: true
      });
    }

    if (visibleColumns.status) {
      cols.push({
        header: "Status",
        accessor: "status",
        align: "center",
        width: "15%",
        cell: renderStatusCell
      });
    }

    if (visibleColumns.action) {
      cols.push({
        header: "Action",
        accessor: "id", // Dummy accessor, not used
        align: "center",
        width: "10%",
        cell: (value: any, row: LeaveEntry) => renderActionCell(row as LeaveEntry)
      });
    }

    return cols;
  }, [visibleColumns]);

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Typography variant="h6" color="error">
            Error: {error}
          </Typography>
          <Button onClick={() => window.location.reload()} variant="contained" sx={{ mt: 2 }}>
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
          .leave-type-col {
            width: 20% !important;
          }
          .leave-date-col {
            width: 25% !important;
          }
          .days-col {
            width: 10% !important;
          }
          .apply-date-col {
            width: 20% !important;
          }
          .status-col {
            width: 15% !important;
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
      `}</style>
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto">
          {/* Leave type cards */}
          <div className="bg-white mb-4 p-6">
            <Stack direction="row" spacing={2}>
              <LeaveCard
                type="Medical Leave"
                total={medicalLeaveTotal}
                used={balances.medical.used}
                available={balances.medical.available}
                icon={<MedicalServices sx={{ fontSize: 24, color: "grey.400" }} />}
              />
              <LeaveCard
                type="Casual Leave"
                total={casualLeaveTotal}
                used={balances.casual.used}
                available={balances.casual.available}
                icon={<EventNote sx={{ fontSize: 24, color: "grey.400" }} />}
              />
              <LeaveCard
                type="Maternity Leave"
                total={maternityLeaveTotal}
                used={balances.maternity.used}
                available={balances.maternity.available}
                icon={<ChildCare sx={{ fontSize: 24, color: "grey.400" }} />}
              />
            </Stack>
          </div>

          {/* Main Content Card */}
          <div className="bg-white shadow-sm rounded-lg border border-slate-200">
            {/* Search Bar */}
            <div className="p-3 border-b border-slate-200 bg-slate-50 no-print">
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-md">
                  <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Search by leave type, date or status..."
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-transparent bg-white"
                    aria-label="Search leaves"
                  />
                </div>
                
                <div className="flex items-center gap-1.5 border-l border-slate-300 pl-3">
                  {/* Copy Button */}
                  <button
                    onClick={copyToClipboard}
                    className="p-1.5 hover:bg-slate-200 rounded transition-colors group"
                    title="Copy to clipboard"
                  >
                    <svg className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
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
                      <svg className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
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
                              <label key={key} className="flex items-center px-2 py-2 hover:bg-slate-50 rounded cursor-pointer transition-colors">
                                <input
                                  type="checkbox"
                                  checked={value}
                                  onChange={() => toggleColumn(key as keyof typeof visibleColumns)}
                                  className="mr-2.5 w-3.5 h-3.5 text-[#4E99AD] rounded border-slate-300 focus:ring-2 focus:ring-[#4E99AD]"
                                />
                                <span className="text-sm text-slate-700 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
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
                  {filteredData.length} {filteredData.length === 1 ? 'record' : 'records'}
                </div>
              </div>
            </div>

            <CustomTable<LeaveEntry>
              columns={columns}
              data={loading ? [] : currentRecords}
              pagination={pagination}
              totalItems={filteredData.length}
              onPaginationChange={handlePaginationChange}
              loading={loading}
              className="no-print"
              isDashboard={true}
              isPieChartComponent={false}
              maxHeight="600px"
            />

            {/* Empty state for print */}
            {loading || currentRecords.length === 0 ? (
              <div className="print-only px-6 py-12 text-center">
                {loading ? (
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="w-8 h-8 border-3 border-[#4E99AD] border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-sm text-slate-600 font-medium">Loading leave records...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2">
                    <svg className="w-12 h-12 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="text-sm font-medium text-slate-600">No records found</p>
                    <p className="text-xs text-slate-500">Try adjusting your search criteria</p>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>

        {/* Dialog for Leave Details */}
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="lg" fullWidth sx={{bottom:400}}>
          <DialogTitle sx={{ 
            py: 1,
            px: 3,
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <Typography variant="h6" component="span" fontWeight="600" color="text.primary">
              Details
            </Typography>
            <IconButton
              aria-label="close"
              onClick={handleCloseDialog}
              size="small"
              sx={{
                color: 'text.secondary',
                '&:hover': {
                  bgcolor: 'rgba(0, 0, 0, 0.04)'
                }
              }}
            >
              <Close fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ p: 3, mt:2}}>
            {selectedLeave && (
              <Stack spacing={1} >
                <Stack direction="row" spacing={4} sx={{ columnGap: 15 }}>
                  <Box flex={1} display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      Name
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {selectedLeave.name || 'N/A'}
                    </Typography>
                  </Box>
                  <Box flex={1} display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      Staff ID
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {selectedLeave.staffId || 'N/A'}
                    </Typography>
                  </Box>
                </Stack>
                <Divider />
                <Stack direction="row" spacing={4} sx={{ columnGap: 15 }}>
                  <Box flex={1} display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      Leave
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {selectedLeave.leaveDate} ({selectedLeave.days} Days)
                    </Typography>
                  </Box>
                  <Box flex={1} display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      Leave Type
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {selectedLeave.leaveType}
                    </Typography>
                  </Box>
                </Stack>
                <Divider />
                <Stack direction="row" spacing={4} sx={{ columnGap: 15 }}>
                  <Box flex={1} display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      Status
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {selectedLeave.status}
                    </Typography>
                  </Box>
                  <Box flex={1} display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      Apply Date
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {selectedLeave.applyDate}
                    </Typography>
                  </Box>
                </Stack>
                <Divider />
                <Stack direction="row" spacing={4} sx={{ columnGap: 15 }}>
                  <Box flex={1} display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      Reason
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {selectedLeave.reason || 'N/A'}
                    </Typography>
                  </Box>
                  <Box flex={1} display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      Note
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {selectedLeave.note || 'N/A'}
                    </Typography>
                  </Box>
                </Stack>
              </Stack>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
};

export default LeavesTab;