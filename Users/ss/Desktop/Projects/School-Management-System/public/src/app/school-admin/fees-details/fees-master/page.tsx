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
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import { FaTag } from "react-icons/fa6";
import { listFeesMasters, deleteFeesMaster } from "@/lib/api/fees-master";
import { listFeesGroups } from "@/lib/api/fees-group";
import toast from 'react-hot-toast';
import Toast from '@/components/ui/Toast';
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";
import ExportMenu from "@/components/ui/ExportMenu";

export default function FeesMasterListPage() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [feesMasters, setFeesMasters] = useState<any[]>([]);
  const [filteredFeesMasters, setFilteredFeesMasters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [feesGroupMap, setFeesGroupMap] = useState<Record<number, string>>({});
  const actions = getModuleActions("Fees Collection", "Fees Master")
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const tableRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setLoading(true);
    listFeesMasters()
      .then((data: any[]) => {
        setFeesMasters(data);
        setFilteredFeesMasters(data);
      })
      .catch((err: unknown) => setError(t("feesMaster.list.toast.loadFailed")))
      .finally(() => setLoading(false));
    listFeesGroups().then((response: { result: any[]; count: number }) => {
      const groups = response.result;
      const map: Record<number, string> = {};
      groups.forEach(g => { if (g.id && g.name) map[g.id] = g.name; });
      setFeesGroupMap(map);
    });
  }, []);

  const getFeesGroupName = (feesGroup: any) => {
    if (!feesGroup) return '';
    if (typeof feesGroup === 'string') return feesGroup;
    if (typeof feesGroup === 'object' && feesGroup.name) return feesGroup.name;
    if (typeof feesGroup === 'number') return feesGroupMap[feesGroup] || 'Unknown';
    return 'Unknown';
  };

  const getFineType = (fm: any) => {
    if (!fm.fine_type || fm.fine_type === "none") return t("common.no", { defaultValue: "No" });
    if (fm.fine_type === "percentage") return `${t("feesMaster.form.percentage").replace(" (%)", "")} (${getDecimal(fm.fine_percentage)}%)`;
    if (fm.fine_type === "fixed") return `${t("feesMaster.form.fixed")} (${currencySymbol}${getDecimal(fm.fine_fixed)})`;
    if (fm.fine_type === "cumulative") return t("feesMaster.form.cumulative");
    return fm.fine_type;
  };

  const getDecimal = (val: any) => {
    if (val && typeof val === 'object' && 'decimal' in val) return Number(val.decimal);
    return Number(val);
  };

  const formatDueDate = (due_date: any) => {
    if (typeof due_date === 'object' && due_date !== null && 'year' in due_date && 'month' in due_date && 'day' in due_date) {
      try {
        const locale = i18n?.language || (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
        const date = new Date(Number(due_date.year), Number(due_date.month) - 1, Number(due_date.day));
        return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date);
      } catch {
        const m = String(due_date.month).padStart(2, '0');
        const d = String(due_date.day).padStart(2, '0');
        return `${due_date.year}-${m}-${d}`;
      }
    }
    return due_date || '';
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
              ["fees_group.name", "ilike", `%${search}%`],
              ["fine_type", "ilike", `%${search}%`],
              ["fees_type.name", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }

    return filters;
  };

  const handleDelete = (id: number) => {
    setDeleteId(id);
  };

  const confirmDelete = async () => {
    if (deleteId == null) return;
    setDeleting(true);
    try {
      await deleteFeesMaster(deleteId);
      setFeesMasters((prev) => prev.filter((fm) => fm.id !== deleteId));
      setFilteredFeesMasters((prev) => prev.filter((fm) => fm.id !== deleteId));
      toast.custom((tTo) => (
        <Toast
          type="error"
          message={t("feesMaster.list.toast.deleted")}
          subText={getFeesGroupName(feesMasters.find(fm => fm.id === deleteId)?.fees_group) || ""}
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
    } catch (err: any) {
      toast.custom((tTo) => (
        <Toast
          type="error"
          message={t("feesMaster.list.toast.deleteFailed")}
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

  const columns = [
    {
      header: t('feesMaster.list.columns.group'),
      accessor: 'fees_group',
      cell: (_: any, row: any) => (
        <div className="text-sm">{getFeesGroupName(row.fees_group)}</div>
      ),
    },
    {
      header: t('feesMaster.list.columns.code'),
      accessor: 'fees_type',
      cell: (_: any, row: any) => (
        <div className="text-sm">{row["fees_type."]?.name || row.fees_type}</div>
      ),
    },
    {
      header: t('feesMaster.list.columns.amount'),
      accessor: 'amount',
      cell: (_: any, row: any) => (
        <div className="text-sm">{currencySymbol}{getDecimal(row.amount).toFixed(2)}</div>
      ),
    },
    {
      header: t('feesMaster.list.columns.fineType'),
      accessor: 'fine_type',
      cell: (_: any, row: any) => (
        <div className="text-sm">{getFineType(row)}</div>
      ),
    },
    {
      header: t('feesMaster.list.columns.dueDate'),
      accessor: 'due_date',
      cell: (_: any, row: any) => (
        <div className="text-sm">{formatDueDate(row.due_date)}</div>
      ),
    },
    {
      header: t('feesMaster.list.columns.action'),
      accessor: 'action',
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          {actions?.includes("VIEW") && (<button title={t('feesMaster.list.actions.assign')} onClick={() => router.push(`/school-admin/fees-details/fees-master/assign/${row.id}`)} className="cursor-pointer">
            <FaTag size={22} className="text-gray-400 hover:text-[#4E99AD]" />
          </button>)}
         {actions?.includes("EDIT") && ( <button
            title={t('feesMaster.list.actions.edit')}
            onClick={() => router.push(`/school-admin/fees-details/fees-master/${row.id}`)}
            className="cursor-pointer"
          >
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>)}
          {actions?.includes("DELETE") && (<button
            title={t('feesMaster.list.actions.delete')}
            onClick={() => handleDelete(row.id)}
            className="cursor-pointer"
          >
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>)}
        </div>
      ),
    },
  ];

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    if (!e.target.value.trim()) {
      setFilteredFeesMasters(feesMasters);
    } else {
      setFilteredFeesMasters(
        feesMasters.filter((fm) => {
          const groupName = getFeesGroupName(fm.fees_group).toLowerCase();
          const fineType = (fm.fine_type || '').toLowerCase();
          const searchLower = e.target.value.toLowerCase();
          return groupName.includes(searchLower) || fineType.includes(searchLower);
        })
      );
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
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t('feesMaster.list.title')}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t('feesMaster.list.subtitle')}
              </div>
            </div>
          </div>
          <div className="w-full md:w-auto max-w-lg">
            <FormField>
              <Flex gap={4} className="items-end">
                <Input
                  placeholder={t('feesMaster.list.searchPlaceholder')}
                  value={search}
                  onChange={handleSearchChange}
                  className="w-full h-10"
                />
                {actions?.includes("ADD") && (<Button
                  onClick={() => router.push("/school-admin/fees-details/fees-master/create")}
                  className="bg-[#4E99AD] text-white px-4 py-1.5 rounded-md"
                >
                  {t('feesMaster.list.add')}
                </Button>)}
                <ExportMenu
                  model="school.fee.master"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={[
                    "fees_group.name",
                    "fees_type.name",
                    "amount",
                    "fine_type",
                    "due_date"
                  ]}
                  fileName="fees_master"
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  filters={buildExportFilters(search)}
                  disabled={loading || filteredFeesMasters.length === 0}
                />
              </Flex>
            </FormField>
          </div>
        </Flex>
        {actions?.includes("VIEW") && (
          <div ref={tableRef} className="table-print-container">
          <CommonTable
            columns={columns}
            data={filteredFeesMasters}
            loading={loading}
            title=""
            subTitle=""
          />
        </div>
      )}
      </section>

      {/* {loading && <div className="text-center text-gray-500">{t('feesDetails.common.loading')}</div>} */}

      <ConfirmModal
        isOpen={deleteId !== null}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        title={t('feesMaster.list.confirmDeleteTitle')}
        message={t('feesMaster.list.confirmDeleteMessage')}
        confirmLabel={t('feesMaster.list.confirmDelete')}
        cancelLabel={t('feesMaster.list.cancel')}
        type="delete"
      />
    </Stack>
  );
}