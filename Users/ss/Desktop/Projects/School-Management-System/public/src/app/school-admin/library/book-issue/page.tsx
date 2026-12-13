// app/library/BookIssuedPage.tsx
"use client";

import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { MdLibraryBooks } from "react-icons/md";
import { Input } from "@/components/ui/Input";
import CustomTable from "@/shared/core/CustomTable";
import { debounce } from "lodash";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import ExportMenu from "@/components/ui/ExportMenu";
import { useStudentLibraryIssues } from "@/shared/services/book-issue/page";
import { useTranslation } from "react-i18next";
import Spinner from "@/components/ui/Spinner";

export default function BookIssuedPage() {
  const { t } = useTranslation();
  const { issues, loading, error, refetch } = useStudentLibraryIssues();
  const [searchTerm, setSearchTerm] = useState("");
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  // Reset page on search
  useEffect(() => {
    const handler = debounce(() => {
      setPagination((p) => ({ ...p, page: 1 }));
    }, 300);
    handler();
    return () => handler.cancel();
  }, [searchTerm]);

  // Filter + Sort
  const processed = useMemo(() => {
    let list = [...issues];

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.bookNumber.includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.issueDate.includes(q) ||
          b.dueDate.includes(q) ||
          (b.returnDate && b.returnDate.includes(q))
      );
    }

    if (sortConfig) {
      list.sort((a, b) => {
        const aVal = a[sortConfig.key as keyof typeof a];
        const bVal = b[sortConfig.key as keyof typeof b];
        if (aVal == null) return sortConfig.direction === "asc" ? -1 : 1;
        if (bVal == null) return sortConfig.direction === "asc" ? 1 : -1;
        if (typeof aVal === "string" && typeof bVal === "string") {
          return sortConfig.direction === "asc"
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal);
        }
        if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      });
    }
    return list;
  }, [issues, searchTerm, sortConfig]);

  // Pagination
  const total = processed.length;
  const start = (pagination.page - 1) * pagination.limit;
  const end = start + pagination.limit;
  const currentPageData = processed.slice(start, end);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleSort = useCallback(
    (config: { key: string; direction: "asc" | "desc" }) => {
      setSortConfig(config);
      setPagination((p) => ({ ...p, page: 1 }));
    },
    []
  );

  const handlePaginationChange = (newPag: { page: number; limit: number }) => {
    setPagination(newPag);
  };

  const columns = [
    {
      header: t("library.bookIssued.columns.bookTitle"),
      accessor: "title",
      width: "300px",
      minWidth: "240px",
      sortable: true,
      cell: (_: any, row: any) => <div className="text-sm font-medium">{row.title}</div>,
    },
    {
      header: t("library.bookIssued.columns.bookNumber"),
      accessor: "bookNumber",
      width: "140px",
      minWidth: "120px",
      sortable: true,
      align: "center" as const,
      cell: (_: any, row: any) => <div className="text-sm">{row.bookNumber}</div>,
    },
    {
      header: t("library.bookIssued.columns.author"),
      accessor: "author",
      width: "160px",
      minWidth: "130px",
      sortable: true,
      cell: (_: any, row: any) => <div className="text-sm">{row.author}</div>,
    },
    {
      header: t("library.bookIssued.columns.issueDate"),
      accessor: "issueDate",
      width: "130px",
      minWidth: "110px",
      sortable: true,
      align: "center" as const,
      cell: (v: string) => <div className="text-sm">{v}</div>,
    },
    {
      header: t("library.bookIssued.columns.dueDate"),
      accessor: "dueDate",
      width: "130px",
      minWidth: "110px",
      sortable: true,
      align: "center" as const,
      cell: (v: string) => <div className="text-sm">{v}</div>,
    },
    {
      header: t("library.bookIssued.columns.returnDate"),
      accessor: "returnDate",
      width: "140px",
      minWidth: "120px",
      sortable: true,
      align: "center" as const,
      cell: (v: string | null) => (
        <div className={`text-sm font-medium ${v ? "text-green-600" : "text-gray-400 italic"}`}>
          {v || t("library.bookIssued.status.pending")}
        </div>
      ),
    },
  ];

  if (error) {
    return (
      <Stack gap={6} className="p-8">
        <div className="text-center text-red-500">{error}</div>
        <button
          onClick={refetch}
          className="mx-auto px-6 py-2 bg-[#4E99AD] text-white rounded-lg hover:bg-[#4E99AD]"
        >
          {t("common.tryAgain")}
        </button>
      </Stack>
    );
  }

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        {/* Header */}
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <MdLibraryBooks size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("library.bookIssued.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("library.bookIssued.subtitle")}
              </div>
            </div>
          </div>

          <div className="flex flex-1 justify-end items-end gap-4">
            {/* Search */}
            <div className="w-full md:w-auto max-w-lg">
              <FormField>
                <Input
                  placeholder={t("library.bookIssued.searchPlaceholder")}
                  value={searchTerm}
                  onChange={handleSearch}
                  className="w-full h-10"
                />
              </FormField>
            </div>

            {/* Export Menu */}
            <div className="flex justify-end">
              <ExportMenu
                model="school.library.book.issue"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={["book_title", "book_number", "author", "issue_date", "return_date", "due_date"]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
              />
            </div>
          </div>
        </Flex>

        {/* Table */}
        <div className="p-4 overflow-x-auto">
          {loading ? (
            <div className="flex justify-center items-center min-h-[400px]">
              <Spinner size={48} color="#003EBF" />
            </div>
          ) : (
            <div ref={tableRef} className="table-print-container">
              <CustomTable
                columns={columns}
                data={currentPageData}
                loading={loading}
                pagination={pagination}
                totalItems={total}
                onPaginationChange={handlePaginationChange}
                onSort={handleSort}
                defaultSort={sortConfig || undefined}
                className="min-w-[1000px] w-full"
                maxHeight="600px"
              />
            </div>
          )}
        </div>
      </section>
    </Stack>
  );
}