"use client";

import React, { ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface ReportTableProps<T> {
  title: string;
  data: T[];
  loading?: boolean;
  columns?: {
    header: string;
    accessor: keyof T | string;
    align?: "left" | "center" | "right";
    width?: string;
    minWidth?: string;
    cell?: (value: any, row: T, allRows: T[]) => ReactNode;
  }[];
  isDashboard?: boolean;
}

const ReportTable = <T extends Record<string, any>>({
  title,
  data,
  loading = false,
  columns,
}: ReportTableProps<T>) => {
  const { t } = useTranslation();
  // Loading state
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md mb-4 p-4 text-center">
        <h2 className="text-base font-semibold mb-2">{title}</h2>
        <p className="text-gray-500 text-sm">{t("multiBranchOverview.table.loading")}</p>
      </div>
    );
  }

  // No data
  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md mb-4 p-4 text-center">
        <h2 className="text-base font-semibold mb-2">{title}</h2>
        <p className="text-gray-500 text-sm">{t("multiBranchOverview.table.noData")}</p>
      </div>
    );
  }

  // Auto-generate columns if not provided
  const autoColumns =
    columns && columns.length > 0
      ? columns
      : Object.keys(data[0]).map((key) => {
          let formattedHeader = key
            .replace(/([A-Z])/g, " $1") // Add space before capitals
            .replace(/_/g, " ")         // Replace underscores
            .replace(/\s+/g, " ")       // Remove extra spaces
            .trim();

          // Capitalize only first letter
          formattedHeader =
            formattedHeader.charAt(0).toUpperCase() +
            formattedHeader.slice(1).toLowerCase();

          const isPayload = key.toLowerCase().includes("payload");

          return {
            header: formattedHeader,
            accessor: key,
            align: "left" as const,
            minWidth: isPayload ? "250px" : "100px",
            width: isPayload ? "300px" : "auto",
            cell: undefined,
          };
        });

  return (
    <div className="bg-white rounded-lg shadow-md mb-4 overflow-hidden">
      {/* Title */}
      <h2 className="text-base  px-3 py-2 border-gray-500 bg-gray-100">{title}</h2>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-gray-700">
          <thead className=" border-gray text-black text-[13px]">
            <tr>
              {autoColumns.map((col, idx) => (
                <th
                  key={idx}
                  style={{
                    textAlign: col.align || "left",
                    minWidth: col.minWidth,
                    width: col.width,
                  }}
                  className="px-3 py-2 font-medium whitespace-nowrap"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {data.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className="border-gray-300 hover:bg-gray-50 transition-colors"
              >
                {autoColumns.map((col, colIndex) => {
                  const value =
                    typeof col.accessor === "string"
                      ? row[col.accessor as keyof T]
                      : row[col.accessor];

                  return (
                    <td
                      key={colIndex}
                      style={{ textAlign: col.align || "left" }}
                      className="px-3 py-2 truncate max-w-[300px]"
                      title={String(value ?? "")}
                    >
                      {col.cell
                        ? col.cell(value, row, data)
                        : String(value ?? "")}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ReportTable;
