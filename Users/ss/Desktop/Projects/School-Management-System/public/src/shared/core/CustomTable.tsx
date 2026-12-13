/* eslint-disable max-len */
"use client";

import type { ReactNode } from "react";
import React, { useState, useMemo } from "react";

import type { SxProps } from "@mui/material";
import {
  Button,
  CircularProgress,
  Stack,
  Typography,
  TableSortLabel,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper
} from "@mui/material";
import { useTranslation } from "react-i18next";
import FormInput from "./FormInput";

interface Column<T = any> {
  header: string | ReactNode;
  accessor: string;
  width?: string;
  cell?: ((value: any, row: T, array: any) => ReactNode) | ReactNode;
  className?: string;
  align?: "left" | "center" | "right";
  sortable?: boolean;
  frozen?: boolean;
  minWidth?: string;
  maxWidth?: string;
  headerClassName?: string;
  bodyClassName?: string;
}

interface SortConfig {
  key: string;
  direction: "asc" | "desc";
}

interface CustomTableProps<T = any> {
  columns: Column<T>[];
  data: T[];
  className?: string;
  totalItems?: number;
  pagination?: {
    page: number;
    limit: number;
  };
  onPaginationChange?: (pagination: { page: number; limit: number }) => void;
  pageSizeOptions?: number[];
  loading?: boolean;
  title?: ReactNode;
  subTitle?: ReactNode;
  filterSection?: ReactNode;
  isDashboard?: boolean;
  icon?: ReactNode;
  titleRight?: ReactNode;
  isPieChartComponent?: boolean;
  defaultSort?: SortConfig;
  onSort?: (sortConfig: SortConfig) => void;
  frozenColumnsCount?: number;
  maxHeight?: string;
  maxPagesToShow?: number;
  showPagination?: boolean;
  sx?: SxProps;
}

function CustomTable<T = any>({
  columns,
  data,
  className = "",
  totalItems = 0,
  pagination = { page: 1, limit: 10 },
  onPaginationChange = (): void => {},
  pageSizeOptions = [5, 10, 20, 50],
  loading = false,
  title,
  subTitle,
  filterSection,
  isDashboard = false,
  icon,
  titleRight,
  isPieChartComponent,
  defaultSort,
  onSort,
  frozenColumnsCount = 0,
  maxHeight = "600px",
  maxPagesToShow = 5,
  showPagination = true,
  sx
}: CustomTableProps<T>): ReactNode {
  const { t } = useTranslation();
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(defaultSort || null);
  const [frozenColumns] = useState<number>(frozenColumnsCount);

  const totalPages = Math.ceil(totalItems / pagination.limit);
  const startItem = data.length === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endItem = (pagination.page - 1) * pagination.limit + data.length;

  // Enhanced columns with frozen state
  const enhancedColumns = useMemo(
    () =>
      columns.map((col, index) => ({
        ...col,
        frozen: col.frozen || index < frozenColumns,
        minWidth: col.minWidth || col.width || "120px"
      })),
    [columns, frozenColumns]
  );

  // Sort data if no external sort handler
  const sortedData = useMemo(() => {
    if (!sortConfig || onSort) return data;

    return [...data].sort((a, b) => {
      const aValue = a?.[sortConfig.key as keyof T];
      const bValue = b?.[sortConfig.key as keyof T];

      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;

      if (typeof aValue === "string" && typeof bValue === "string") {
        return sortConfig.direction === "asc" ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
      }

      if (typeof aValue === "number" && typeof bValue === "number") {
        return sortConfig.direction === "asc" ? aValue - bValue : bValue - aValue;
      }

      return 0;
    });
  }, [data, sortConfig, onSort]);

  const handleSort = (key: string): void => {
    if (onSort) {
      const newDirection: "asc" | "desc" = sortConfig?.key === key && sortConfig.direction === "asc" ? "desc" : "asc";
      const newSortConfig: SortConfig = { key, direction: newDirection };
      setSortConfig(newSortConfig);
      onSort(newSortConfig);
    } else {
      const newDirection: "asc" | "desc" = sortConfig?.key === key && sortConfig.direction === "asc" ? "desc" : "asc";
      setSortConfig({ key, direction: newDirection });
    }
  };

  const getPageNumbers = (): (number | string)[] => {
    const pages: (number | string)[] = [];
    const halfWindow = Math.floor(maxPagesToShow / 2);

    let startPage = Math.max(1, pagination.page - halfWindow);
    const endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);

    if (endPage - startPage + 1 < maxPagesToShow) {
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }

    if (startPage > 1) {
      pages.push(1);
      if (startPage > 2) pages.push("...");
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) pages.push("...");
      pages.push(totalPages);
    }

    return pages.length > 0 ? pages : [1];
  };

  return (
    <Stack sx={sx} className={`overflow-x-auto w-full custom-table-container ${className}`}>
      <section
        className={`${
          isDashboard
            ? "bg-white p-4 rounded-lg shadow-sm custom-table-section"
            : "bg-white mx-auto max-w-screen-2xl w-full border border-gray-200 rounded-lg shadow-sm custom-table-section"
        }
           ${data.length === 0 || loading ? "min-h-[280px]" : ""} flex flex-col justify-between relative
        `}
      >
        {loading ? (
          <div className="absolute top-0 z-10 left-0 w-full h-full flex items-center justify-center bg-white/40">
            <CircularProgress />
          </div>
        ) : data.length === 0 && !loading ? (
          <div className="custom-table-no-data absolute top-0 z-10 left-0 w-full h-full flex items-center justify-center backdrop-blur-[1.8px] bg-white/40">
            <Typography variant="body1" color="text.secondary">
              {t("customTable.noData")}
            </Typography>
          </div>
        ) : (
          <></>
        )}
        {(icon || title || titleRight) && (
          <div className="custom-table-header flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              {icon && (
                <span className="rounded-full bg-blue-light text-blue w-14 h-14 flex items-center justify-center">
                  {React.cloneElement(icon as React.ReactElement, {
                    size: 30
                  })}
                </span>
              )}
              <div>
                {title && <div className="text-2xl font-medium font-heading text-gray-800">{title}</div>}
                {subTitle && (
                  <div className="text-[12.5px] font-heading  ml-0.5 font-normal text-gray-400">{subTitle}</div>
                )}
              </div>
            </div>
            {titleRight && <div className="flex items-center">{titleRight}</div>}
          </div>
        )}

        {filterSection && <div className="mb-4">{filterSection}</div>}

        {/* Table Container with Horizontal Scroll */}
        <TableContainer
          component={Paper}
          className="hide-scrollbar custom-table-container"
          sx={{
            maxHeight,
            overflowX: "auto",
            "& .MuiTable-root": { minWidth: "100%" }
          }}
          elevation={0}
        >
          <Table
            className={`${isDashboard ? "" : "divide-y divide-gray-200"} custom-table`}
            sx={{
              tableLayout: "fixed",
              borderCollapse: "separate",
              "& .MuiTableCell-root": { border: "none" }
            }}
          >
            <TableHead className="relative z-12 custom-table-head">
              <TableRow className="custom-table-head-row">
                {enhancedColumns.map((column, index) => (
                  <TableCell
                    key={index}
                    className={`${
                      isDashboard
                        ? "px-4 py-3 w-4 text-xs font-medium text-gray-500 uppercase tracking-wider custom-table-head-cell"
                        : "px-5 py-3 text-xs font-medium tracking-wide uppercase cursor-default custom-table-head-cell"
                    }
                        ${column.align === "center" ? "justify-center" : column.align === "right" ? "justify-end" : "justify-start"}
                        ${column.frozen ? "sticky left-0 z-20 bg-white" : ""}
                        ${column.frozen && index > 0 ? "border-r border-gray-200" : ""}
                        ${column.headerClassName || ""}
                        `}
                    sx={{
                      width: column.width || column.minWidth,
                      minWidth: column.minWidth,
                      maxWidth: column.maxWidth,
                      fontSize: ".775rem",
                      fontWeight: "500",
                      fontFamily: "Inter",
                      color: "#000000de",
                      borderBottom: "1px solid #e5e7eb !important",
                      left:
                        !(index === enhancedColumns.length - 1 && column.frozen) && column.frozen
                          ? `${index === 0 ? 0 : enhancedColumns.slice(0, index).reduce((acc, col) => acc + (parseInt(col.minWidth) || 120), 0)}px`
                          : "auto",
                      right: index === enhancedColumns.length - 1 && column.frozen ? 0 : "auto",
                      "&": {
                        boxShadow:
                          column.frozen && index !== enhancedColumns.length - 1
                            ? "4px 0px 8px -1px #00000010"
                            : column.frozen && index === enhancedColumns.length - 1
                              ? "-4px 0px 8px -1px #00000010"
                              : ""
                      }
                    }}
                    align={column.align === "center" ? "center" : column.align === "right" ? "right" : "left"}
                  >
                    {column.sortable ? (
                      <TableSortLabel
                        active={sortConfig?.key === column.accessor}
                        direction={sortConfig?.key === column.accessor ? sortConfig.direction : "asc"}
                        onClick={() => handleSort(column.accessor)}
                        className="cursor-pointer"
                      >
                        {column.header}
                      </TableSortLabel>
                    ) : (
                      column.header
                    )}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody className={`${isDashboard ? "bg-white" : "bg-transparent"} custom-table-body`}>
              {sortedData.map((row, rowIndex) => (
                <TableRow key={rowIndex} className="custom-table-body-row">
                  {enhancedColumns.map((column, colIndex) => (
                    <TableCell
                      key={`${rowIndex}-${colIndex}`}
                      className={`px-5 py-3 break-words text-[13.5px] tracking-wide text-gray-600 cursor-default custom-table-body-cell ${
                        column.align === "center"
                          ? "text-center"
                          : column.align === "right"
                            ? "text-right"
                            : "text-left"
                      } ${column.className || ""} ${
                        column.frozen ? "sticky left-0 z-20 bg-white" : ""
                      } ${column.frozen && colIndex > 0 ? "border-r border-gray-200" : ""} ${column.bodyClassName || ""}`}
                      sx={{
                        fontSize: ".85rem",
                        width: column.width || column.minWidth,
                        minWidth: column.minWidth,
                        borderBottom: "1px solid #e5e7eb !important",
                        left:
                          !(colIndex === enhancedColumns.length - 1 && column.frozen) && column.frozen
                            ? `${colIndex === 0 ? 0 : enhancedColumns.slice(0, colIndex).reduce((acc, col) => acc + (parseInt(col.minWidth) || 120), 0)}px`
                            : "auto",
                        right: colIndex === enhancedColumns.length - 1 && column.frozen ? 0 : "auto",
                        "&": {
                          boxShadow:
                            column.frozen && colIndex !== enhancedColumns.length - 1
                              ? "4px 0px 8px -1px #00000010"
                              : column.frozen && colIndex === enhancedColumns.length - 1
                                ? "-4px 0px 8px -1px #00000010"
                                : ""
                        }
                      }}
                      align={column.align === "center" ? "center" : column.align === "right" ? "right" : "left"}
                    >
                      {typeof column.cell === "function"
                        ? column.cell(row?.[column.accessor as keyof T], row, sortedData)
                        : column.cell !== undefined
                          ? column.cell
                          : (row?.[column.accessor as keyof T] as ReactNode)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {showPagination && (
          <div className="flex relative z-12 items-center justify-between gap-4 px-4 py-3 text-sm text-gray-400 w-full custom-table-pagination">
            <Stack direction="row" className="items-center gap-4">
              {isPieChartComponent ? (
                ""
              ) : (
                <span>
                  {t("customTable.showing", { start: startItem, end: endItem, total: totalItems })}
                </span>
              )}
              <FormInput
                type="select"
                options={pageSizeOptions.map((size) => ({ value: size, label: size.toString() }))}
                value={pagination.limit}
                onChange={(value) => onPaginationChange({ ...pagination, limit: value as number, page: 1 })}
                name="pageSize"
              />
            </Stack>
            {isPieChartComponent ? (
              ""
            ) : (
              <Stack direction="row" alignItems="center" gap={1.4}>
                {/* {pagination.page > 1 && ( */}
                <Button
                  disabled={pagination.page <= 1}
                  variant="contained"
                  color="primary"
                  size="small"
                  sx={{ minWidth: 0 }}
                  onClick={() => onPaginationChange({ ...pagination, page: pagination.page - 1 })}
                  className={`px-3 py-1 rounded bg-blue text-sm ${pagination.page <= 1 ? "bg-[var(--color-blue-600)] cursor-not-allowed" : "hover:bg-blue-400"}`}
                >
                  {t("customTable.prev")}
                </Button>
                {/* )} */}
                {getPageNumbers().map((page, index) => (
                  <Button
                    key={`${page}-${index}`}
                    variant="contained"
                    color={page === pagination.page ? "primary" : "secondary"}
                    size="small"
                    sx={{ minWidth: 0 }}
                    disabled={data?.length === 0}
                    onClick={() =>
                      typeof page === "number" && onPaginationChange({ ...pagination, page: page as number })
                    }
                    // className={`px-3 py-1 rounded text-sm ${
                    //   page === currentPage
                    //     ? "bg-blue text-white"
                    //       : page === "..."
                    //         ? "text-gray-600 cursor-default"
                    //         : "bg-gray-400 text-gray-700 hover:bg-blue-400"
                    // }`}
                  >
                    {page}
                  </Button>
                ))}
                <Button
                  disabled={pagination.page >= totalPages}
                  variant="contained"
                  color="primary"
                  size="small"
                  onClick={() => onPaginationChange({ ...pagination, page: pagination.page + 1 })}
                  className={`px-3 py-1 rounded text-sm bg-blue text-white ${pagination.page >= totalPages ? "bg-gray-300 cursor-not-allowed" : "hover:scale-105"}`}
                >
                  {t("customTable.next")}
                </Button>
              </Stack>
            )}
          </div>
        )}
      </section>
    </Stack>
  );
}

export default CustomTable;
export type { Column, CustomTableProps, SortConfig };