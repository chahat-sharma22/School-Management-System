"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { MdShield, MdLibraryBooks } from "react-icons/md";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CustomTable from "@/shared/core/CustomTable";
import { fetchBooks, deleteBook } from '@/lib/api/library/book-list';
import { debounce } from 'lodash';
import toast from 'react-hot-toast';
import { useRouter } from "next/navigation";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { getCurrentTenantId } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export default function BookListPage() {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [booksList, setBooksList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [bookToDelete, setBookToDelete] = useState<any | null>(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [total, setTotal] = useState(0);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  const searchQueryRef = useRef("");
  const tableRef = useRef<HTMLDivElement>(null);
  searchQueryRef.current = searchQuery;
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const currencyCode = useCurrencyStore((s) => s.currencyCode) || "USD";
  useEffect(() => {
    const handleSearchChange = debounce(() => {
      setPagination((prev) => JSON.parse(JSON.stringify({ ...prev, page: 1 })));
    }, 500);
    handleSearchChange();
    return (): void => {
      handleSearchChange.cancel();
    };
  }, [searchQuery]);

  const getBooksList = useCallback((filter: any, offset: number, limit: number) => {
    setLoading(true);
    fetchBooks(
      [
        "id",
        "book_title",
        "book_number",
        "isbn_number",
        "author",
        "publisher",
        "subject",
        "rack_number",
        "quantity",
        "book_price",
        "post_date",
        "description",
        "available",
      ],
      offset,
      limit,
      filter
    )
      .then((res) => {
        setTotal(res.count || 0);
        const list = Array.isArray(res.result) ? res.result : [];
        setBooksList(list);
      })
      .catch((err: any) => {
        toast.custom((t) => (
          <Toast
            type="error"
            message="Failed to fetch Books"
            subText={err?.message || ""}
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);
  

useEffect(() => {
    let tenantId = getCurrentTenantId() ?? null;

    getBooksList(
      searchQueryRef.current
        ? [            
          "AND",
          ["active", "=", true],
          ["tenant", "=", tenantId],
          [
            "OR",
            ["book_title", "ilike", `%${searchQueryRef.current}%`],
            ["author", "ilike", `%${searchQueryRef.current}%`],
            ["isbn_number", "ilike", `%${searchQueryRef.current}%`],
            ["description", "ilike", `%${searchQueryRef.current}%`],
            ["book_number", "ilike", `%${searchQueryRef.current}%`],
            ["publisher", "ilike", `%${searchQueryRef.current}%`],
            ["subject", "ilike", `%${searchQueryRef.current}%`],
            ["rack_number", "ilike", `%${searchQueryRef.current}%`],
            // ["quantity", "ilike", `%${searchQueryRef.current}%`],
            ...(isNaN(Number(searchQueryRef.current)) ? [] : [["quantity", "=", Number(searchQueryRef.current)]]),
            ...(isNaN(Number(searchQueryRef.current)) ? [] : [["book_price", "=", Number(searchQueryRef.current)]])
          ]
          ]
        : [],
      (pagination.page - 1) * pagination.limit,
      pagination.limit
    );
  }, [getBooksList, pagination]);

function formatAmount(amount: any) {
    if (amount && typeof amount === "object" && amount.decimal) {
      return `${currencySymbol}${Number(amount.decimal).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    }
    if (typeof amount === "number" || typeof amount === "string") {
      return `${currencySymbol}${Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    }
    return "";
  }

function formatDate(date: any) {
    if (!date) return "";
    if (typeof date === "string") return date;
    if (typeof date === "object" && date.year && date.month && date.day) {
      const m = String(date.month).padStart(2, "0");
      const d = String(date.day).padStart(2, "0");
      return `${date.year}-${m}-${d}`;
    }
    return "";
  }

const columns = [
    {
      header: t("Library.book.Book Title"),
      accessor: "book_title",
      width: "200px",
      minWidth: "180px",
      sortable: true,
      cell: (_: any, row: any) => <div className="text-sm">{row.book_title}</div>,
    },
    {
      header: t("Library.book.Description"),
      accessor: "description",
      width: "250px",
      minWidth: "200px",
      sortable: true,
      cell: (_: any, row: any) => <div className="text-sm">{row.description || "No description"}</div>,
    },
    {
      header: t("Library.book.Book No."),
      accessor: "book_number",
      width: "120px",
      minWidth: "100px",
      sortable: true,
      align: "center" as const,
      cell: (_: any, row: any) => <div className="text-sm">{row.book_number}</div>,
    },
    {
      header: t("Library.book.ISBN No."),
      accessor: "isbn_number",
      width: "150px",
      minWidth: "130px",
      sortable: true,
      cell: (_: any, row: any) => <div className="text-sm">{row.isbn_number}</div>,
    },
    {
      header: t("Library.book.Publisher"),
      accessor: "publisher",
      width: "150px",
      minWidth: "120px",
      sortable: true,
      cell: (_: any, row: any) => <div className="text-sm">{row.publisher}</div>,
    },
    {
      header: t("Library.book.Author"),
      accessor: "author",
      width: "150px",
      minWidth: "120px",
      sortable: true,
      cell: (_: any, row: any) => <div className="text-sm">{row.author}</div>,
    },
    {
      header: t("Library.book.Subject"),
      accessor: "subject",
      width: "120px",
      minWidth: "100px",
      sortable: true,
      cell: (_: any, row: any) => <div className="text-sm">{row.subject}</div>,
    },
    {
      header: t("Library.book.Rack No."),
      accessor: "rack_number",
      width: "100px",
      minWidth: "80px",
      sortable: true,
      align: "center" as const,
      cell: (_: any, row: any) => <div className="text-sm">{row.rack_number}</div>,
    },
    {
      header: t("Library.book.Qty"),
      accessor: "quantity",
      width: "80px",
      minWidth: "60px",
      sortable: true,
      align: "center" as const,
      cell: (_: any, row: any) => <div className="text-sm">{row.quantity}</div>,
    },
    {
      header: t("Library.book.Available"),
      accessor: "available",
      width: "100px",
      minWidth: "80px",
      sortable: true,
      align: "center" as const,
      cell: (_: any, row: any) => <div className="text-sm">{row.available ? row.available : ""}</div>,
    },
    {
      header: t("Library.book.Book Price"),
      accessor: "book_price",
      width: "120px",
      minWidth: "100px",
      sortable: true,
      align: "right" as const,
      cell: (value: any) => <div className="text-sm">{formatAmount(value)}</div>,
    },
    {
      header: t("Library.book.Post Date"),
      accessor: "post_date",
      width: "120px",
      minWidth: "100px",
      sortable: true,
      align: "center" as const,
      cell: (value: any) => <div className="text-sm">{formatDate(value)}</div>,
    },
    {
      header: t("Library.book.Action"),
      accessor: "action",
      width: "120px",
      minWidth: "100px",
      align: "center" as const,
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          <button
            title="Edit"
            onClick={() => router.push(`/school-admin/library/book/edit/${row.id}`)}
            className="cursor-pointer "
          >
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>
          <button title="Delete" onClick={() => handleDeleteClick(row)} className="cursor-pointer">
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>
        </div>
      )
    }
  ];

const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

const handleSort = (sortConfig: { key: string; direction: "asc" | "desc" }) => {
    setSortConfig(sortConfig);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

const handleDeleteClick = (item: any) => {
    setBookToDelete(item);
    setDeleteConfirmOpen(true);
  };

const confirmDelete = async () => {
    if (!bookToDelete) return;
    setLoading(true);
    try {
      await deleteBook(bookToDelete.id);
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("Library.book.Book deleted!")}
          subText={bookToDelete.book_title}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      getBooksList(
        searchQueryRef.current
          ? [
              "OR",
              ["book_title", "ilike", `%${searchQueryRef.current}%`],
              ["author", "ilike", `%${searchQueryRef.current}%`],
              ["isbn_number", "ilike", `%${searchQueryRef.current}%`]
            ]
          : [],
        (pagination.page - 1) * pagination.limit,
        pagination.limit
      );
      setBookToDelete(null);
      setDeleteConfirmOpen(false);
    } catch (err: any) {
      console.error("Delete error:", err);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Library.book.Failed to delete book")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">

            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <MdLibraryBooks size={28} />
            </div>

            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t("Library.book.Book List")}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("Library.book.Add Books records under library")}
              </div>
            </div>

          </div>
          
          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <FormField>
                <Input
                  placeholder={t("Library.book.Search by book title, author, ISBN...")}
                  value={searchQuery}
                  onChange={handleSearch}
                  className="w-full h-10"
                />
              </FormField>
            </div>
            <Button
              text={t("Library.book.Add")}
              onClick={() => router.push("/school-admin/library/book/add")}
              className="mb-2 h-10 px-6 !bg-[#4E99AD] text-white"
            />
          </div>

          <div className="flex justify-end -ml-2">
          <ExportMenu
            model="school.library.book"
            userId={Number(localStorage.getItem('userId')) || 1}
            fields={[
              // "id",
              "book_title",
              "book_number",
              "isbn_number",
              "author",
              "publisher",
              "subject",
              "rack_number",
              "quantity",
              // "book_price",
              // "post_date",
              // "description",
              "available"
            ]}
            // fileName="books_export"
            options={['csv', 'excel', 'pdf', 'print']}
            tableRef={tableRef}
          />
          </div>

        </Flex>

        <div className="p-4 overflow-x-auto">
          <div ref={tableRef} className="table-print-container">
            <CustomTable
              columns={columns}
              data={booksList}
              loading={loading}
              pagination={pagination}
              totalItems={total}
              onPaginationChange={setPagination}
              onSort={handleSort}
              defaultSort={sortConfig || undefined}
              className="min-w-[1000px] w-full"
              maxHeight="600px"
            />
          </div>
        </div>
      </section>

      <ConfirmModal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={confirmDelete}
        title={t("Library.book.Delete Book")}
        message={t("Library.book.Are you sure you want to delete this Book's record?")}
        confirmLabel={t("Library.book.Yes, delete it")}
        cancelLabel={t("Library.book.Cancel")}
        type="delete"
      />
    </Stack>
  );
}