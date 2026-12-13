"use client";
import React, { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useRouter } from "next/navigation";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { MdShield } from "react-icons/md";
import { FaTag } from "react-icons/fa6";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import { listFeesDiscounts, deleteFeesDiscount } from "@/lib/api/fees-discount";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";

const FeesDiscountListPage = () => {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const [discounts, setDiscounts] = useState<any[]>([]);
  const [filteredDiscounts, setFilteredDiscounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const actions = getModuleActions("Fees Collection", "Fees Discount")
  const tableRef = useRef<HTMLDivElement>(null);
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  useEffect(() => {
    loadFeesDiscounts();
  }, [currentPage, pageSize]);

  const loadFeesDiscounts = async () => {
    setLoading(true);
    try {
      const data = await listFeesDiscounts(
        [
          "id",
          "name",
          "discount_code",
          "discount_type",
          "percentage",
          "amount",
          "use_count",
          "expiry_date",
          "description"
        ],
        (currentPage - 1) * pageSize,
        pageSize
      );
      const list = Array.isArray(data.result) ? data.result : [];
      setDiscounts(list);
      setFilteredDiscounts(list);
      setTotalItems(data.count);
    } catch (err: any) {
      setError(err.message || t("feesDiscount.list.toast.loadFailed"));
      setDiscounts([]);
      setFilteredDiscounts([]);
      toast.custom((toastItem) => (
        <Toast
          type="error"
          message={t("feesDiscount.list.toast.loadFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(toastItem.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id: number) => {
    setDeleteId(id);
  };

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;

    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }

    if (search) {
      filters.push(
        [
          "AND",
          [
            ["tenant", "=", Number(tenantId)],
            [
              "OR",
              ["name", "ilike", `%${search}%`],
              ["discount_type", "ilike", `%${search}%`],
              ["discount_code", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }

    return filters;
  };

  const confirmDelete = async () => {
    if (deleteId === null) return;
    setDeleting(true);
    try {
      await deleteFeesDiscount(deleteId);
      setDiscounts((prev) => prev.filter((d) => d.id !== deleteId));
      setFilteredDiscounts((prev) => prev.filter((d) => d.id !== deleteId));
      setTotalItems((prev) => prev - 1);
      toast.custom((tTo) => (
        <Toast
          type="warning"
          message={t("feesDiscount.list.toast.deleted")}
          subText={discounts.find((d) => d.id === deleteId)?.name || ""}
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
    } catch (err: any) {
      toast.custom((tTo) => (
        <Toast
          type="error"
          message={t("feesDiscount.list.toast.deleteFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  };

  const cancelDelete = () => {
    setDeleteId(null);
  };

  const formatDate = (date: any) => {
    if (typeof date === "object" && date !== null && "year" in date && "month" in date && "day" in date) {
      try {
        const locale = i18n?.language || (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
        const d = new Date(Number(date.year), Number(date.month) - 1, Number(date.day));
        return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(d);
      } catch {
        const m = String(date.month).padStart(2, "0");
        const dd = String(date.day).padStart(2, "0");
        return `${date.year}-${m}-${dd}`;
      }
    }
    return date || "";
  };

  const getDecimal = (val: any) => {
    if (val && typeof val === "object" && "decimal" in val) return Number(val.decimal);
    return Number(val);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setCurrentPage(1);
    if (!e.target.value.trim()) {
      setFilteredDiscounts(discounts);
    } else {
      setFilteredDiscounts(
        discounts.filter(
          (d) =>
            (d.name || "").toLowerCase().includes(e.target.value.toLowerCase()) ||
            (d.discount_code || "").toLowerCase().includes(e.target.value.toLowerCase())
        )
      );
    }
  };

  const columns = [
    {
      header: t("feesDiscount.list.columns.name"),
      accessor: "name",
      cell: (_: any, row: any) => <div className="text-sm">{row.name}</div>
    },
    {
      header: t("feesDiscount.list.columns.code"),
      accessor: "discount_code",
      cell: (_: any, row: any) => <div className="text-sm">{row.discount_code}</div>
    },
    {
      header: t("feesDiscount.list.columns.percentage"),
      accessor: "percentage",
      cell: (_: any, row: any) => <div className="text-sm">{getDecimal(row.percentage)}</div>
    },
    {
      header: `${t("feesDiscount.list.columns.amount")} (${currencySymbol})`,
      accessor: "amount",
      cell: (_: any, row: any) => <div className="text-sm">{getDecimal(row.amount)}</div>
    },
    {
      header: t("feesDiscount.list.columns.useCount"),
      accessor: "use_count",
      cell: (_: any, row: any) => <div className="text-sm">{row.use_count}</div>
    },
    {
      header: t("feesDiscount.list.columns.expiryDate"),
      accessor: "expiry_date",
      cell: (_: any, row: any) => <div className="text-sm">{formatDate(row.expiry_date)}</div>
    },
    {
      header: t("feesDiscount.list.columns.action"),
      accessor: "action",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          {actions?.includes("VIEW") && (
            <button title={t("feesDiscount.list.actions.assign")} onClick={() => router.push(`/school-admin/fees-details/fees-discount/assign/${row.id}`)} className="cursor-pointer">
              <FaTag size={22} className="text-gray-400 hover:text-[#4E99AD]" />
            </button>)}
          {actions?.includes("EDIT") && (
            <button
              title={t("feesDiscount.list.actions.edit")}
              onClick={() => router.push(`/school-admin/fees-details/fees-discount/${row.id}`)}
              className="cursor-pointer"
            >
              <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
            </button>
          )}
          {actions?.includes("DELETE") && (
            <button title={t("feesDiscount.list.actions.delete")} onClick={() => handleDelete(row.id)} className="cursor-pointer">
              <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <MdShield size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t('feesDiscount.list.title')}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t('feesDiscount.list.subtitle')}
              </div>
            </div>
          </div>
          <div className="w-full md:w-auto max-w-lg">
            <FormField>
              <Flex gap={4} className="items-end">
                <Input
                  placeholder={t('feesDiscount.list.searchPlaceholder')}
                  value={search}
                  onChange={handleSearchChange}
                  className="w-full h-10"
                />
                {actions?.includes("ADD") && (
                  <Button
                  onClick={() => router.push("/school-admin/fees-details/fees-discount/create")}
                  className="bg-[#4E99AD] text-white px-4 py-1.5 rounded-md"
                >
                  {t('feesDiscount.list.add')}
                </Button>
              )}
              <ExportMenu
                  model="school.fees.discount"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={[
                    "name",
                    "discount_type",
                    "discount_code",
                    "percentage",
                    "amount",
                    "use_count",
                    "expiry_date",
                    "description"
                  ]}
                  fileName="fees_disccount"
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  filters={buildExportFilters(search)}
                  disabled={loading || filteredDiscounts.length === 0}
                />
              </Flex>
            </FormField>
          </div>
        </Flex>
        <div className="p-4">
          {loading ? (
            <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t('feesDetails.common.loading')}
            </div>
          ) : filteredDiscounts.length > 0 ? (
            <div ref={tableRef} className="table-print-container">
            <CommonTable
              columns={columns}
              data={filteredDiscounts}
              loading={loading}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={totalItems}
              onPageChange={(page) => setCurrentPage(page)}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            // pageSizeOptions={[10, 20, 50, 100]}
            />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[200px] text-gray-400 text-lg font-medium">{t('feesDetails.common.noData')}</div>
          )}
        </div>
      </section>

      <ConfirmModal
        isOpen={deleteId !== null}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        title={t('feesDiscount.list.confirmDeleteTitle')}
        message={t('feesDiscount.list.confirmDeleteMessage')}
        confirmLabel={t('feesDiscount.list.confirmDelete')}
        cancelLabel={t('feesDiscount.list.cancel')}
        type="delete"
      />
    </Stack>
  );
};

export default FeesDiscountListPage;
