"use client";

import React, { type ReactNode } from "react";
import Flex from "./Flex";
import Button from "./Button";
import Spinner from "./Spinner";
import { useTranslation } from "react-i18next";

interface Column<T = Record<string, unknown>> {
  header: string | ReactNode;
  accessor: string;
  cell?: ((value: unknown, row: T) => ReactNode) | ReactNode;
  className?: string;
}

interface CommonTableProps<T = Record<string, unknown>> {
  columns: Column<T>[];
  data: T[];
  className?: string;
  currentPage?: number;
  pageSize?: number;
  totalItems?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  // pageSizeOptions?: number[];
  loading?: boolean;
  loadingText?: ReactNode;
  noDataText?: string;
  title?: ReactNode;
  subTitle?: ReactNode;
  filterSection?: ReactNode;
  isDashboard?: boolean;
  icon?: ReactNode;
  titleRight?: ReactNode;
  isPieChartComponent?: boolean;
}

function CommonTable<T extends Record<string, unknown> = Record<string, unknown>>({
  columns,
  data,
  className = "",
  currentPage = 1,
  pageSize = 10,
  totalItems = 10,
  onPageChange = () => {},
  onPageSizeChange = () => {},
  // pageSizeOptions = [10, 20, 50],
  loading = false,
  loadingText = (
    <div className="flex justify-center items-center">
      <Spinner size={40} color="#4E99AD" />
    </div>
  ),
  title,
  subTitle,
  filterSection,
  isDashboard = false,
  icon,
  titleRight,
  isPieChartComponent
}: // header,
CommonTableProps<T>) {
  const totalPages = Math.ceil(totalItems / pageSize);
  // const startItem = (currentPage - 1) * pageSize + 1;
  // const endItem = Math.min(currentPage * pageSize, totalItems);
  const startItem = data?.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = (currentPage - 1) * pageSize + data?.length;
  const { t } = useTranslation();

  const getPageNumbers = () => {
    const maxPagesToShow = 5;
    const pages: (number | string)[] = [];
    const halfWindow = Math.floor(maxPagesToShow / 2);

    let startPage = Math.max(1, currentPage - halfWindow);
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

    return pages;
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newPageSize = Number.parseInt(e.target.value, 10);
    onPageSizeChange(newPageSize);
    onPageChange(1); // Reset to page 1
  };

  return (
    <div className={`w-full ${className}`}>
      <section
        className={
          isDashboard
            ? "bg-white p-4 rounded-lg shadow-sm"
            : "bg-white mx-auto max-w-screen-2xl w-full p-4 border border-gray-100 rounded-lg shadow-sm"
        }
      >
        {(icon || title || titleRight) && (
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              {icon && (
                <span className="rounded-full bg-blue-light text-[#4E99AD] w-14 h-14 flex items-center justify-center">
                  {React.cloneElement(icon as React.ReactElement, {
                    size: 30
                  })}
                </span>
              )}
              <div>
                {title && <div className="text-2xl font-medium font-heading text-gray-800">{title}</div>}
                {subTitle && (
                  <div className="text-[12.5px] font-heading ml-0.5 font-normal text-gray-400">{subTitle}</div>
                )}
              </div>
            </div>
            {titleRight && <div className="flex items-center">{titleRight}</div>}
          </div>
        )}

        {filterSection && <div className="mb-4">{filterSection}</div>}

        <div className="overflow-x-auto max-w-full">
          <table className={`min-w-full table-auto ${isDashboard ? "" : "divide-y divide-gray-200"}`}>
            <thead>
              <tr>
                {columns?.map((column, index) => (
                  <th
                    key={index}
                    className={
                      isDashboard
                        ? "px-4 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap min-w-[100px]"
                        : "px-5 py-3 text-sm text-left font-medium tracking-wide whitespace-nowrap uppercase min-w-[100px]"
                    }
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={isDashboard ? "bg-white" : "bg-transparent divide-y divide-gray-200"}>
              {loading ? (
                <tr>
                  <td colSpan={columns.length} className="text-center py-6">
                    <div className="flex flex-col items-center justify-center gap-2">
                  <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
                    <Spinner size={40} color="#4E99AD" />
                  </div>
                    </div>
                  </td>
                </tr>
              ) : data?.length === 0 ? (
                <tr>
                  <td colSpan={columns?.length} className="text-center py-4 text-gray-500">
                    {t("commonTable.noData")}
                  </td>
                </tr>
              ) : (
                data?.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {columns.map((column, colIndex) => (
                      <td
                        key={`${rowIndex}-${colIndex}`}
                        className={`px-5 py-3 text-[13.5px] tracking-wide text-gray-600 text-left break-words min-w-[100px] max-w-[150px] ${column.className || ""}`}
                      >
                        {typeof column.cell === "function"
                          ? column.cell(row[column.accessor], row)
                          : column.cell !== undefined
                            ? column.cell
                            : (row[column.accessor] as ReactNode)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm text-gray-400 w-full">
          <Flex className="items-center gap-4">
            {isPieChartComponent ? (
              ""
            ) : (
              <span>
                {t("commonTable.showing", {
                  start: startItem,
                  end: endItem,
                  total: totalItems
                })}
              </span>
            )}
          </Flex>
          {isPieChartComponent ? (
            ""
          ) : (
            <Flex className="items-center gap-2">
              {currentPage > 1 && (
                <button
                  disabled={currentPage <= 1}
                  onClick={() => onPageChange(currentPage - 1)}
                  className={`px-3 py-1 rounded bg-[#4E99AD] text-sm ${
                    currentPage <= 1 ? "bg-[#4E99AD] cursor-not-allowed opacity-50" : "hover:bg-[#4E99AD] hover:opacity-90"
                  }`}
                >
                  {t("commonTable.prev")}
                </button>
              )}
              {getPageNumbers().map((page, index) => (
                <button
                  key={`${page}-${index}`}
                  onClick={() => typeof page === "number" && onPageChange(page)}
                  className={`px-3 py-1 rounded text-sm ${
                    page === currentPage
                      ? "bg-[#4E99AD] text-white"
                      : page === "..."
                        ? "text-gray-600 cursor-default"
                        : "bg-gray-400 text-gray-700 hover:bg-[#4E99AD]"
                  }`}
                >
                  {page.toString()}
                </button>
              ))}
              <button
                disabled={currentPage >= totalPages}
                onClick={() => onPageChange(currentPage + 1)}
                className={`px-3 py-1 rounded text-sm bg-[#4E99AD] text-white ${
                  currentPage >= totalPages ? "bg-gray-300 cursor-not-allowed" : "hover:scale-105"
                }`}
              >
                {t("commonTable.next")}
              </button>
            </Flex>
          )}
        </div>
      </section>
    </div>
  );
}

export default CommonTable;
export type { Column, CommonTableProps };
