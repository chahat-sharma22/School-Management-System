"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CustomTable from "@/shared/core/CustomTable";
import type { Column, SortConfig } from "@/shared/core/CustomTable";
import { Input } from "@/components/ui/Input";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import Button from "@/components/ui/Button";
import { fetchIssuedBooksByMember, returnBook, type IssuedBookRecord } from "@/lib/api/library/issue-return";
import toast from 'react-hot-toast';
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { RiShareForwardFill } from "react-icons/ri";
import { Modal } from "@/components/ui/Modal";
import FormInput from "@/shared/core/FormInput";
import { ValidationRules } from "@/shared/lib/utils/constants";
import { getCurrentTenantId } from "@/lib/utils";
import { useTranslation } from "react-i18next";

interface IssuedBooksListProps {
  libraryMemberId: number;
  refreshTrigger?: number;
}

type IssuedBookRow = {
  id: number;
  book_title: string;
  book_number: string;
  issue_date: string; // YYYY-MM-DD
  due_return_date: string; // YYYY-MM-DD
  return_date?: string | null; // YYYY-MM-DD | null
};

function formatDate(date: string | null | undefined | any): string {
  if (!date) return "";
  
  // Handle Tryton date object format
  if (typeof date === "object" && date.year && date.month && date.day) {
    const year = date.year;
    const month = String(date.month).padStart(2, "0");
    const day = String(date.day).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  
  // Handle string format
  if (typeof date === "string") {
    return date;
  }
  
  return "";
}

export default function IssuedBooksList({ libraryMemberId, refreshTrigger }: IssuedBooksListProps) {
  const { t } = useTranslation();
  const [data, setData] = useState<IssuedBookRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [search, setSearch] = useState("");
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [selectedBook, setSelectedBook] = useState<IssuedBookRow | null>(null);
  const [returnDate, setReturnDate] = useState("");
  const [returnLoading, setReturnLoading] = useState(false);
  const [minDate, setMinDate] = useState("");
  const [maxDate, setMaxDate] = useState("");
  const searchRef = useRef("");
  const tableRef = useRef<HTMLDivElement>(null);
  searchRef.current = search;

  const columns: Column<IssuedBookRow>[] = useMemo(
    () => [
      {
        header: t("Library.Issue.Book Title"),
        accessor: "book_title",
        width: "150px",
        minWidth: "180px",
        sortable: true,
        cell: (_v, row) => <div className="text-sm">{row.book_title}</div>
      },
      {
        header: t("Library.Issue.Book No."),
        accessor: "book_number",
        width: "120px",
        minWidth: "120px",
        sortable: true,
        cell: (_v, row) => <div className="text-sm">{row.book_number}</div>
      },
      {
        header: t("Library.Issue.Issue Date"),
        accessor: "issue_date",
        width: "120px",
        minWidth: "120px",
        sortable: true,
        align: "center",
        cell: (v) => <div className="text-sm">{formatDate(v as string)}</div>
      },
      {
        header: t("Library.Issue.Due Return Date"),
        accessor: "due_return_date",
        width: "160px",
        minWidth: "140px",
        sortable: true,
        align: "center",
        cell: (v) => <div className="text-sm">{formatDate(v as string)}</div>
      },
      {
        header: t("Library.Issue.Return Date"),
        accessor: "return_date",
        width: "140px",
        minWidth: "120px",
        sortable: true,
        align: "center",
        cell: (v) => <div className="text-sm">{formatDate((v as string) || null)}</div>
      },
      {
        header: t("Library.Issue.Action"),
        accessor: "action",
        width: "120px",
        minWidth: "120px",
        align: "center",
        cell: (_v, row) => (
          !row.return_date ? (
            <button
              onClick={() => handleReturnClick(row)}
              className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
              title="Return Book"
            >
              <RiShareForwardFill size={20}
              className="text-gray-400 hover:text-blue-600 transform -scale-x-100" />
            </button>
          ) : (
            <div className="text-sm text-gray-400 py-1">Returned</div>
          )
        )
      }
    ],
    []
  );

  const fetchData = useCallback(
    (q: string, page: number, limit: number, sort: SortConfig | null) => {
      setLoading(true);
      const offset = (page - 1) * limit;
      const tenantId = getCurrentTenantId() ?? null;
      
      // Build search filter similar to book list
      const searchFilter = q
        ? [
            "AND",
            ["tenant", "=", tenantId],
            [
              "OR",
              ["book.book_title", "ilike", `%${q}%`],
              ["book.book_number", "ilike", `%${q}%`]
            ]
          ]
        : [["tenant", "=", tenantId]];

      // Convert sort config to API format
      const order: [string, 'ASC' | 'DESC'][] = sort 
        ? [[sort.key, sort.direction.toUpperCase() as 'ASC' | 'DESC']]
        : [["status", "ASC"], ["create_date", "DESC"]];

      fetchIssuedBooksByMember(
        libraryMemberId,
        offset,
        limit,
        order,
        [
          "id",
          "book",
          "book.book_title",
          "book.book_number",
          "issue_date",
          "due_date",
          "return_date"
        ],
        searchFilter
      )
        .then((response) => {
          // Handle the response format with result and count
          const result = response?.result || [];
          const count = response?.count || 0;
          
          // Transform API data to component format
          const transformedData: IssuedBookRow[] = result.map((item: any) => ({
            id: item.id,
            book_title: item["book."]?.book_title || "Unknown Book",
            book_number: item["book."]?.book_number || "N/A",
            issue_date: formatDate(item.issue_date),
            due_return_date: formatDate(item.due_date),
            return_date: item.return_date ? formatDate(item.return_date) : null
          }));
          
          setData(transformedData);
          setTotal(count);
        })
        .catch((err: any) => {
          console.error("Failed to fetch issued books:", err);
          toast.custom((tItem) => (
            <Toast
              type="error"
              message={t("Library.Issue.Failed to fetch issued books")}
              subText={err?.message || ""}
              onClose={() => toast.dismiss(tItem.id)}
            />
          ));
          setData([]);
          setTotal(0);
        })
        .finally(() => setLoading(false));
    },
    [libraryMemberId]
  );

  useEffect(() => {
    fetchData(searchRef.current, pagination.page, pagination.limit, sortConfig);
  }, [fetchData, pagination, sortConfig, refreshTrigger]);

  // Debounced search behavior similar to books list
  useEffect(() => {
    const id = setTimeout(() => {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }, 450);
    return () => clearTimeout(id);
  }, [search]);

  function handleSort(next: SortConfig): void {
    setSortConfig(next);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }

  function handleReturnClick(row: IssuedBookRow): void {
    setSelectedBook(row);
    setReturnDate(new Date().toISOString().split('T')[0]); // Set today's date as default
    setMinDate(row.issue_date); // Set minimum date to issue date
    setMaxDate(row.due_return_date); // Set maximum date to due return date
    setReturnModalOpen(true);
  }

  function handleReturnSubmit(): void {
    if (!selectedBook || !returnDate) return;
    
    setReturnLoading(true);
    // Call return API here
    returnBook(selectedBook.id, returnDate)
      .then(() => {
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={t("Library.Issue.Book returned successfully")}
            subText={`${selectedBook.book_title} has been returned`}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
        setReturnModalOpen(false);
        setSelectedBook(null);
        setReturnDate("");
        // Refresh the table
        fetchData(searchRef.current, pagination.page, pagination.limit, sortConfig);
      })
      .catch((err: any) => {
        console.error("Return book failed:", err);
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("Library.Issue.Failed to return book")}
            subText={err?.message || ""}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      })
      .finally(() => {
        setReturnLoading(false);
      });
  }

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t("Library.Issue.Books Issued")}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t("Library.Issue.Issued books for the selected member")}</div>
            </div>
          </div>

          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <Input
                placeholder={t("Library.Issue.Search by title or number")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10"
              />
            </div>
            <div className="flex justify-end -ml-2">
              <ExportMenu
                model="school.library.book.issue"
                userId={Number(localStorage.getItem('userId')) || 1}
                fields={[
                  "id",
                  "book.book_title",
                  "book.book_number",
                  "issue_date",
                  "due_date",
                  "return_date"
                ]}
                options={['csv', 'excel', 'pdf', 'print']}
                tableRef={tableRef}
              />
            </div>
          </div>
        </Flex>

        <div className="p-4 overflow-x-auto">
          <div ref={tableRef} className="table-print-container">
            <CustomTable
              columns={columns}
              data={data}
              loading={loading}
              pagination={pagination}
              // pageSize={pagination.limit}
              totalItems={total}
              onPaginationChange={setPagination}
              // onSort={handleSort}
              // defaultSort={sortConfig || undefined}
              className="min-w-[900px] w-full"
              maxHeight="600px"
            />
          </div>
        </div>
      </section>

      {/* Return Book Modal */}
      <Modal
        isOpen={returnModalOpen}
        onClose={() => setReturnModalOpen(false)}
        title="Confirm Return"
        size="md"
      >
        <div className="p-2">
          <div className="mb-4">
            <p className="text-sm text-gray-600 mb-2">
              {t("Library.Issue.Book:")}<span className="font-medium">{selectedBook?.book_title}</span>
            </p>
            <p className="text-sm text-gray-600">
              {t("Library.Issue.Book Number:")} <span className="font-medium">{selectedBook?.book_number}</span>
            </p>
          </div>
          
          <FormInput
            type="date"
            label={t("Library.Issue.Return Date")}
            value={returnDate}
            // onChange={(value) => setReturnDate(value as string)}
            onChange={(value) => {
              const dateValue = value ? (value as any).format('YYYY-MM-DD') : '';
              setReturnDate(dateValue);
            }}
            required
            validationRules={[
              ValidationRules.nonempty()
            ]}
            minDate={minDate}
            maxDate={maxDate}
            dateFormat="YYYY-MM-DD"
          />
          
          <div className="flex justify-end gap-3 mt-4">
            <Button
              variant="outlined"
              text={t("Library.Issue.Cancel")}
              onClick={() => setReturnModalOpen(false)}
              disabled={returnLoading}
            />
            <Button
              text={t("Library.Issue.Save")}
              onClick={handleReturnSubmit}
              loading={returnLoading}
            />
          </div>
        </div>
      </Modal>
    </Stack>
  );
}