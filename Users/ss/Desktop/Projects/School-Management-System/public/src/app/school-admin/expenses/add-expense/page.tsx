"use client";

import React, { useEffect, useState, useRef } from "react";
import { MdShield } from "react-icons/md";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CommonTable from "@/components/ui/CommonTable";
import { fetchExpenseHeads } from "@/lib/api/expense-head";
import { fetchAllExpenses, deleteExpense } from "@/lib/api/expense";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { useTranslation } from "react-i18next";

export default function AddExpenseListPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [expenseHeads, setExpenseHeads] = useState<{ id: number; name: string }[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [filteredExpenses, setFilteredExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<any | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const tableRef = useRef<HTMLDivElement>(null);
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";

  useEffect(() => {
    loadExpenses();
    fetchExpenseHeads()
      .then((res) => {
        const heads = Array.isArray(res.result) ? res.result : [];
        setExpenseHeads(heads);
      })
      .catch(() => setExpenseHeads([]));
  }, [t]);


  const loadExpenses = async () => {
    setLoading(true);
    try {
      const data = await fetchAllExpenses(
        ["id", "name", "invoice_number", "amount", "date", "description", "expense_head"],
        0,
        1000
      );
      const list = Array.isArray(data.result) ? data.result : [];
      setExpenses(list);
      setFilteredExpenses(list);
    } catch (err: any) {
      setError(err.message || "Failed to fetch expenses");
      setExpenses([]);
      setFilteredExpenses([]);
    } finally {
      setLoading(false);
    }
  };

  function formatAmount(amount: any) {
    if (amount && typeof amount === "object" && amount.decimal) {
      return `${Number(amount.decimal).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    }
    if (typeof amount === "number" || typeof amount === "string") {
      return `${Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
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
      header: t("expenseList.columns.name"),
      accessor: "name",
      className: "w-1/7 text-xs",
      cell: (_: any, row: any) => <div className="text-sm">{row.name}</div>
    },
    {
      header: t("expenseList.columns.description"),
      accessor: "description",
      className: "w-1/7 text-xs",
      cell: (_: any, row: any) => <div className="text-sm">{row.description}</div>
    },
    {
      header: t("expenseList.columns.invoice"),
      accessor: "invoice_number",
      className: "w-1/7 text-xs",
      cell: (_: any, row: any) => <div className="text-sm">{row.invoice_number}</div>
    },
    {
      header: t("expenseList.columns.date"),
      accessor: "date",
      className: "w-1/7 text-xs",
      cell: (value: any) => <div className="text-sm">{formatDate(value)}</div>
    },
    {
      header: t("expenseList.columns.head"),
      accessor: "expense_head",
      className: "w-1/7 text-xs",
      cell: (value: any) => {
        const head = expenseHeads.find((h) => h.id === value);
        return <div className="text-sm">{head ? head.name : value}</div>;
      }
    },
    {
      header: `${t("expenseList.columns.amount")} (${currencySymbol})`,
      accessor: "amount",
      className: "w-1/7 text-xs",
      cell: (value: any) => <div className="text-sm">{`${currencySymbol}${formatAmount(value)}`}</div>
    },
    {
      header: "Action",
      accessor: "action",
      className: "w-1/7 text-xs",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          <button
            title={t("expenseList.actions.edit")}
            onClick={() => router.push(`/school-admin/expenses/add-expense/edit/${row.id}`)}
            className="cursor-pointer"
          >
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>
          <button
            title={t("expenseList.actions.delete")}
            onClick={() => handleDeleteClick(row)}
            className="cursor-pointer"
          >
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>
        </div>
      )
    }
  ];

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const searchValue = e.target.value;
    setSearch(searchValue);
    setCurrentPage(1);
    if (!searchValue.trim()) {
      setFilteredExpenses(expenses);
    } else {
      setFilteredExpenses(
        expenses.filter((item: any) => item.name?.toLowerCase().startsWith(searchValue.toLowerCase()))
      );
    }
  };

  const handleDeleteClick = (item: any) => {
    setExpenseToDelete(item);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!expenseToDelete) return;
    setLoading(true);
    try {
      await deleteExpense(expenseToDelete.id);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("expenseList.actions.deleted")}
          subText={expenseToDelete.name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      await loadExpenses();
      setExpenseToDelete(null);
      setDeleteConfirmOpen(false);
    } catch (err: any) {
      // handle error toast if needed
    } finally {
      setLoading(false);
    }
  };

  const paginatedExpenses = filteredExpenses.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <MdShield size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("expenseList.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("expenseList.subtitle")}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="w-full md:w-80">
              <Input
                placeholder={t("expenseList.search.placeholder")}
                value={search}
                onChange={handleSearchChange}
                className="w-full h-10"
              />
            </div>
            <div className="flex items-center gap-3">
              <Button
                text={t("expenseList.actions.add")}
                onClick={() => router.push("/school-admin/expenses/add-expense/add")}
                className="h-10 px-6 cursor-pointer bg-[#4E99AD] text-white"
              />
              <ExportMenu
                model="school.expense"
                userId={Number(localStorage.getItem('userId')) || 1}
                fields={["name", "description", "invoice_number", "expense_head.name", "amount", "date"]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                disabled={loading || filteredExpenses.length === 0}
              />
            </div>
          </div>
        </Flex>

        <div className="p-4">
          {loading ? (
            <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("expenseList.loading")}
            </div>
          ) : filteredExpenses.length > 0 ? (
            <div ref={tableRef} className="table-print-container">
              <CommonTable
                columns={columns}
                data={paginatedExpenses}
                loading={loading}
                currentPage={currentPage}
                pageSize={pageSize}
                totalItems={filteredExpenses.length}
                onPageChange={(page) => setCurrentPage(page)}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("expenseList.empty")}
            </div>
          )}
        </div>
      </section>

      <ConfirmModal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={confirmDelete}
        title={t("expenseList.modal.deleteTitle")}
        message={t("expenseList.modal.deleteMessage")}
        confirmLabel={t("expenseList.modal.confirm")}
        cancelLabel={t("expenseList.modal.cancel")}
        type="delete"
      />
    </Stack>
  );
}
