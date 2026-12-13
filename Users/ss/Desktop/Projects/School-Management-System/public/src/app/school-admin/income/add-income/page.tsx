"use client";

import React, { useEffect, useState, useRef } from "react";
import { MdShield } from "react-icons/md";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CommonTable from "@/components/ui/CommonTable";
import { fetchIncomeHeads, fetchIncomes, deleteIncome } from "@/lib/api/income";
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

export default function IncomeListPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [incomeHeads, setIncomeHeads] = useState<{ id: number; name: string }[]>([]);
  const [incomes, setIncomes] = useState<any[]>([]);
  const [filteredIncomes, setFilteredIncomes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [incomeToDelete, setIncomeToDelete] = useState<any | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const tableRef = useRef<HTMLDivElement>(null);
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";

  useEffect(() => {
    loadIncomes();
  }, [t]);

  const loadIncomes = async () => {
    setLoading(true);
    try {
      const heads = await fetchIncomeHeads();
      setIncomeHeads(Array.isArray(heads) ? heads : heads.result || []);

      const incomeData = await fetchIncomes(
        ["id", "name", "invoice_number", "amount", "date", "description", "income_head"],
        0,
        1000
      );

      const list = Array.isArray(incomeData.result) ? incomeData.result : [];
      setIncomes(list);
      setFilteredIncomes(list);
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("incomeList.actions.fetchFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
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
      header: t("incomeList.columns.name"),
      accessor: "name",
      className: "w-1/7 text-xs",
      cell: (_: any, row: any) => <div className="text-sm">{row.name}</div>
    },
    {
      header: t("incomeList.columns.description"),
      accessor: "description",
      className: "w-1/7 text-xs",
      cell: (_: any, row: any) => <div className="text-sm">{row.description}</div>
    },
    {
      header: t("incomeList.columns.invoice"),
      accessor: "invoice_number",
      className: "w-1/7 text-xs",
      cell: (_: any, row: any) => <div className="text-sm">{row.invoice_number}</div>
    },
    {
      header: t("incomeList.columns.date"),
      accessor: "date",
      className: "w-1/7 text-xs",
      cell: (value: any) => <div className="text-sm">{formatDate(value)}</div>
    },
    {
      header: t("incomeList.columns.head"),
      accessor: "income_head",
      className: "w-1/7 text-xs",
      cell: (value: any) => {
        const head = incomeHeads.find((h) => h.id === value);
        return <div className="text-sm">{head ? head.name : value}</div>;
      }
    },
    {
      header: `${t("incomeList.columns.amount")} (${currencySymbol})`,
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
            title={t("incomeList.actions.edit")}
            onClick={() => router.push(`/school-admin/income/add-income/edit/${row.id}`)}
            className="cursor-pointer"
          >
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>
          <button
            title={t("incomeList.actions.delete")}
            onClick={() => handleDeleteClick(row)}
            className="cursor-pointer"
          >
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>
        </div>
      )
    }
  ];

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const searchValue = e.target.value;
    setSearch(searchValue);
    setCurrentPage(1);
    if (!searchValue.trim()) {
      setFilteredIncomes(incomes);
    } else {
      setFilteredIncomes(incomes.filter((item: any) => item.name?.toLowerCase().startsWith(searchValue.toLowerCase())));
    }
  };

  const handleDeleteClick = (item: any) => {
    setIncomeToDelete(item);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!incomeToDelete) return;
    setLoading(true);
    try {
      await deleteIncome(incomeToDelete.id);
      toast.custom((tItem) => (
        <Toast
          type="warning"
          message={t("incomeList.actions.deleted")}
          subText={incomeToDelete.name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      await loadIncomes();
      setIncomeToDelete(null);
      setDeleteConfirmOpen(false);
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("incomeList.actions.deleteFailed")}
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
              <MdShield size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("incomeList.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("incomeList.subtitle")}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="w-full md:w-80">
              <Input
                placeholder={t("incomeList.search.placeholder")}
                value={search}
                onChange={handleSearch}
                className="w-full h-10"
              />
            </div>
            <div className="flex items-center gap-3">
              <Button
                text={t("incomeList.actions.add")}
                onClick={() => router.push("/school-admin/income/add-income/add")}
                className="h-10 px-6 cursor-pointer bg-[#4E99AD] text-white"
              />
              <ExportMenu
                model="school.income"
                userId={Number(localStorage.getItem('userId')) || 1}
                fields={["name", "description", "invoice_number", "income_head.name", "amount", "date"]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                disabled={loading || filteredIncomes.length === 0}
              />
            </div>
          </div>
        </Flex>

        <div className="p-4">
          {loading ? (
            <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("incomeList.loading")}
            </div>
          ) : filteredIncomes.length > 0 ? (
            <div ref={tableRef} className="table-print-container">
              <CommonTable
                columns={columns}
                data={filteredIncomes.slice((currentPage - 1) * pageSize, currentPage * pageSize)}
                loading={loading}
                currentPage={currentPage}
                pageSize={pageSize}
                totalItems={filteredIncomes.length}
                onPageChange={(page) => setCurrentPage(page)}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("incomeList.empty")}
            </div>
          )}
        </div>
      </section>

      <ConfirmModal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={confirmDelete}
        title={t("incomeList.modal.deleteTitle")}
        message={t("incomeList.modal.deleteMessage")}
        confirmLabel={t("incomeList.modal.confirm")}
        cancelLabel={t("incomeList.modal.cancel")}
        type="delete"
      />
    </Stack>
  );
}
