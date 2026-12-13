"use client";

import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  IconButton,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  CircularProgress,
  Typography
} from '@mui/material';
import {
  MdTableChart,
  MdGridOn,
  MdPictureAsPdf,
  MdLocalPrintshop,
  MdMoreVert
} from 'react-icons/md';
import { useAuth } from '@/lib/context/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import Toast from '@/components/ui/Toast';
import { getCurrentTenantId } from '@/lib/utils';

// Centralized array of models that should skip tenant filtering
const MODELS_SKIP_TENANT_FILTER = [
  'school.user_tenant_rel',
  // Add other models here that should skip tenant filtering
];

// Types
interface ExportMenuProps {
  model: string;
  userId: number;
  fields: string[];
  fileName?: string;
  filters?: any[];
  baseUrl?: string;
  sessionId?: string;
  options?: ('csv' | 'excel' | 'pdf' | 'print')[];
  tableRef?: React.RefObject<HTMLElement>;
  className?: string;
  disabled?: boolean;
  onPrint?: () => void;
  unique_by?: string[];
  customMethod?: string;
}

interface ExportRequest {
  model: string;
  format: 'csv' | 'excel' | 'pdf';
  tenant?: number | null;
  user_id: number;
  fields: string[];
  filters?: any[];
  unique_by?: string[];
  customMethod?: string;
}

const ExportMenu: React.FC<ExportMenuProps> = ({
  model,
  userId,
  fields,
  fileName = 'export',
  filters,
  baseUrl,
  sessionId,
  options = ['csv', 'excel', 'pdf', 'print'],
  tableRef,
  className,
  disabled = false,
  onPrint,
  unique_by,
  customMethod
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const { t } = useTranslation();

  const open = Boolean(anchorEl);

  // Get session ID from props or context
  const getSessionId = () => {
    if (sessionId) return sessionId;
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sessionId') || '';
    }
    return '';
  };

  // Get base URL from props or environment
  const getBaseUrl = () => {
    if (baseUrl) return baseUrl;
    if (typeof window !== 'undefined') {
      return process.env.NEXT_PUBLIC_BASE_URL || '';
    }
    return '';
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleExport = async (format: 'csv' | 'excel' | 'pdf') => {
    setLoading(format);


    try {
      // Check if current model should skip tenant filter (from centralized array)
      const shouldSkipTenantFilter = MODELS_SKIP_TENANT_FILTER.includes(model);
      
      // Only get tenant if we're not skipping the tenant filter
      const tenant : number | null = shouldSkipTenantFilter ? null : (getCurrentTenantId() ?? null);
      
      const exportRequest: ExportRequest = {
        model,
        format,
        ...(tenant ? { tenant } : {}),
        user_id: userId,
        fields,
        filters,
        ...(unique_by ? { unique_by } : {}),
        ...(customMethod ? { custom_method: customMethod } : {})
      };
      let authToken;
      let user_Id;
      if (typeof window !== 'undefined') {
        authToken = localStorage.getItem('authToken') || '';
        user_Id = Number(localStorage.getItem('userId')) || '';
      }

      const response = await axios.post(`${getBaseUrl()}/api/export/`, exportRequest, {
        headers: {
          'Authorization': `Session ${getSessionId()}`,
          'Content-Type': 'application/json',
          'X-Session-Token' :`Session ${authToken}`,
          'X-Session-Id' : user_Id
        }
      });

      // Check if response is successful
      if (response.status === 200) {
        const { success, message } = response.data; 

      if(response.data === "File has been sent to your registered email") {
        toast.custom((ti) => (
          <Toast
            type="success"
            message={t('exportMenu.toast.emailSent')}
            subText={t('exportMenu.toast.exportSuccessSub', { format: format.toUpperCase() })}
            onClose={() => toast.dismiss(ti.id)}
          />
        ));
      }else if (!success) {
          toast.custom((ti) => (
            <Toast
              type="error"
              message={message || t('exportMenu.toast.exportFailed')}
              subText={t('exportMenu.toast.exportFailedSub', { format: format.toUpperCase() })}
              onClose={() => toast.dismiss(ti.id)}
            />
          ));
        } else {
          toast.custom((ti) => (
            <Toast
              type="success"
              message={t('exportMenu.toast.emailSent')}
              subText={t('exportMenu.toast.exportSuccessSub', { format: format.toUpperCase() })}
              onClose={() => toast.dismiss(ti.id)}
            />
          ));
        }
      } else {
        throw new Error(`Unexpected response status: ${response.status}`);
      }

      handleClose();
    } catch (err: any) {
      console.error(`Export ${format} failed:`, err);
      toast.custom((ti) => (
        <Toast
          type="error"
          message={t('exportMenu.toast.errorExport')}
          subText={err?.message || t('exportMenu.toast.tryLater')}
          onClose={() => toast.dismiss(ti.id)}
        />
      ));
    } finally {
      setLoading(null);
    }
  };

  const handlePrint = () => {
    try {
      // Use custom print handler if provided
      if (onPrint) {
        onPrint();
        handleClose();
        return;
      }

      // Fallback to default print behavior
      if (tableRef?.current) {
        // Print only the table container
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          // Clone the table container
          const tableClone = tableRef.current.cloneNode(true) as HTMLElement;

          // Find and extract only the table element from the cloned content
          const tableElement = tableClone.querySelector('table');

          if (tableElement) {
            // Apply print-specific styles to make scrollable content visible
            const printStyles = `
              <style>
                @media print {
                  * {
                    -webkit-print-color-adjust: exact !important;
                    color-adjust: exact !important;
                  }
                  body { 
                    font-family: Arial, sans-serif; 
                    margin: 0; 
                    padding: 20px;
                    background: white !important;
                  }
                  .print-container {
                    width: 100% !important;
                    max-width: none !important;
                    overflow: visible !important;
                  }
                  
                  /* Generic table styling - works for both MUI and regular tables */
                  table {
                    width: 100% !important;
                    border-collapse: collapse !important;
                    table-layout: auto !important;
                    border: 1px solid #333 !important;
                  }
                  th, td {
                    border: 1px solid #ccc !important;
                    padding: 12px 8px !important;
                    text-align: left !important;
                    white-space: nowrap !important;
                    font-size: 12px !important;
                  }
                  th {
                    background-color: #f5f5f5 !important;
                    font-weight: bold !important;
                    text-transform: uppercase !important;
                    font-size: 11px !important;
                  }
                  
                  /* Hide action column (last column) - works for any table */
                  th:last-child,
                  td:last-child {
                    display: none !important;
                  }
                  
                  /* Hide pagination and other non-table elements */
                  .MuiTablePagination-root,
                  .pagination,
                  .MuiStack-root:has(.MuiTablePagination-root),
                  .MuiTablePagination-toolbar,
                  .pagination-container,
                  .table-pagination {
                    display: none !important;
                  }
                  
                  /* MUI-specific styling (only applies if MUI classes exist) */
                  .MuiTableContainer-root {
                    overflow: visible !important;
                    max-height: none !important;
                  }
                  .MuiTable-root {
                    min-width: 100% !important;
                  }
                  .MuiTableCell-root {
                    border: 1px solid #ccc !important;
                    padding: 12px 8px !important;
                  }
                  .MuiTableHead-root .MuiTableCell-root {
                    background-color: #f5f5f5 !important;
                    font-weight: bold !important;
                    text-transform: uppercase !important;
                  }
                  
                  /* Hide only sort arrows, keep header text (MUI specific) */
                  .MuiTableSortLabel-icon,
                  .MuiSvgIcon-root {
                    display: none !important;
                  }
                  .MuiTableSortLabel-root {
                    display: block !important;
                  }
                  .MuiTableSortLabel-root span {
                    display: block !important;
                  }
                  
                  /* Generic sort arrow hiding (for non-MUI tables) */
                  .sort-arrow,
                  .sort-icon,
                  .arrow-up,
                  .arrow-down,
                  .sort-indicator {
                    display: none !important;
                  }
                  
                  /* Hide any buttons or interactive elements */
                  button, 
                  .MuiIconButton-root,
                  .btn,
                  .button,
                  input[type="button"],
                  input[type="submit"] {
                    display: none !important;
                  }
                  
                  /* Ensure all table content is visible */
                  .table-container,
                  .data-table,
                  .table-wrapper {
                    overflow: visible !important;
                    max-height: none !important;
                  }
                }
              </style>
            `;

            printWindow.document.write(`
              <html>
                <head>
                  <title>${t('exportMenu.printWindow.title')}</title>
                  ${printStyles}
                </head>
                <body>
                  <div class="print-container">
                    ${tableElement.outerHTML}
                  </div>
                </body>
              </html>
            `);
            printWindow.document.close();

            // Add event listeners to handle print dialog
            printWindow.onbeforeunload = () => {
              setTimeout(() => {
                window.focus();
              }, 100);
            };

            // Handle print completion or cancellation
            printWindow.onafterprint = () => {
              printWindow.close();
              window.focus();
            };

            // Trigger print
            printWindow.print();

            // Fallback: close window after a delay if user doesn't interact
            setTimeout(() => {
              if (!printWindow.closed) {
                printWindow.close();
                window.focus();
              }
            }, 10000); // 10 seconds timeout
          } else {
            // Fallback to full page print
            window.print();
          }
        } else {
          // Fallback to full page print
          window.print();
        }
      } else {
        // Print entire page
        window.print();
      }
      handleClose();
    } catch (err) {
      console.error('❌ Print failed:', err);
      toast.custom((ti) => (
        <Toast
          type="error"
          message={t('exportMenu.toast.printFailed')}
          subText={t('exportMenu.toast.tryAgain')}
          onClose={() => toast.dismiss(ti.id)}
        />
      ));
    }
  };

  const getIcon = (format: string) => {
    switch (format) {
      case 'csv':
        return <MdTableChart size={20} />;
      case 'excel':
        return <MdGridOn size={20} />;
      case 'pdf':
        return <MdPictureAsPdf size={20} />;
      case 'print':
        return <MdLocalPrintshop size={20} />;
      default:
        return null;
    }
  };

  const getLabel = (format: string) => {
    switch (format) {
      case 'csv':
        return t('exportMenu.label.csv');
      case 'excel':
        return t('exportMenu.label.excel');
      case 'pdf':
        return t('exportMenu.label.pdf');
      case 'print':
        return t('exportMenu.label.print');
      default:
        return format;
    }
  };

  const exportOptions = options.map(option => ({
    key: option,
    icon: getIcon(option),
    label: getLabel(option),
    action: option === 'print' ? handlePrint : () => handleExport(option as 'csv' | 'excel' | 'pdf')
  }));

  return (
    <>
      <IconButton
        onClick={handleClick}
        disabled={disabled}
        className={className}
        aria-label={t('exportMenu.aria.exportOptions')}
        aria-controls={open ? 'export-menu' : undefined}
        aria-haspopup="true"
        aria-expanded={open ? 'true' : undefined}
      >
        <MdMoreVert />
      </IconButton>

      <Menu
        id="export-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        slotProps={{
          paper: {
            style: {
              minWidth: 160,
              marginTop: '6px',
            },
          },
        }}
      >
        {exportOptions.map((option) => (
          <MenuItem
            key={option.key}
            onClick={option.action}
            disabled={loading === option.key}
          >
            <ListItemIcon>
              {loading === option.key ? (
                <CircularProgress size={20} />
              ) : (
                option.icon
              )}
            </ListItemIcon>
            <ListItemText
              // primary={option.label} 
              primary={
                <Typography sx={{ fontSize: '0.85rem !important' }}>
                  {option.label}
                </Typography>
              }

            />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

export default ExportMenu;
