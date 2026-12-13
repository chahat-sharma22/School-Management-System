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
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
// import toast from "react-hot-toast";
// import CommonTable from "@/components/ui/CommonTable";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";
import {FiEye} from "react-icons/fi";
import {fetchStudentFeesPayments}  from "@/lib/api/search-fees-payment";
import {Modal} from "@/components/ui/Modal";

const SearchFeesPaymentPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [searchId, setSearchId] = useState("");
  const [data, setData] = useState<any[]>([]);
  const [allData, setAllData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const currencyCode = useCurrencyStore((s) => s.currencyCode) || "USD";
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Fees Collection", "Search Fees Payment")
  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchStudentFeesPayments();
        const arr = Array.isArray(result) ? result : result?.result || [];
        setAllData(arr);
        setData(arr);
      } catch (err) {
        setError(t("searchFeesPayment.toast.loadFailed"));
        setAllData([]);
        setData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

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
              ["payment_id", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }

    return filters;
  };

  // search
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setSearchId(q);
    const kw = q.trim().toLowerCase();
    if (!kw) {
      setData(allData);
      return;
    }
    setData(
      allData.filter((row) => {
        return (
          String(row.payment_id || "").toLowerCase().includes(kw) ||
          String(row.student?.name || row["student."]?.first_name || "").toLowerCase().includes(kw) ||
          String(row.class_?.name || row["class_."]?.name || row.class_ || "").toLowerCase().includes(kw) ||
          String((row.fee_type?.name || row["fee_type."]?.name || row.fee_type) || "").toLowerCase().includes(kw)
        );
      })
    );
  };

  // safe date formatter
  const formatDate = (date: any) => {
    if (!date) return "--";
    if (typeof date === "string") return date;
    if (typeof date === "object" && "year" in date && "month" in date && "day" in date) {
      try {
        const locale = i18n?.language || (typeof navigator !== "undefined" ? navigator.language : "en-US");
        const d = new Date(Number(date.year), Number(date.month) - 1, Number(date.day));
        return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(d);
      } catch {
        const mm = String(date.month).padStart(2, "0");
        const dd = String(date.day).padStart(2, "0");
        return `${date.year}-${mm}-${dd}`;
      }
    }
    // fallback: try toString
    return String(date);
  };

  // safe currency formatter
  const getDecimal = (val: any) => {
    if (val && typeof val === "object" && "decimal" in val) return `${currencySymbol}${val.decimal}`;
    return `${currencySymbol}${val ?? 0}`;
  };

  // delete handlers
  const handleDelete = (id: number) => setDeleteId(id);

  const confirmDelete = async () => {
    if (deleteId == null) return;
    setDeleting(true);
    try {
      // call real delete api here if available
      setData((prev) => prev.filter((p) => p.id !== deleteId));
      setAllData((prev) => prev.filter((p) => p.id !== deleteId));
      toast.custom((tTo) => (
        <Toast
          type="warning"
          message={t("searchFeesPayment.toast.deleted")}
          subText={data.find((p) => p.id === deleteId)?.payment_id || ""}
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
    } catch (err: any) {
      toast.custom((tTo) => (
        <Toast
          type="error"
          message={t("searchFeesPayment.toast.deleteFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  };

  const cancelDelete = () => setDeleteId(null);

  // columns aligned to CommonTable's API (accessor + cell(value, row))
  const columns = [
    {
      header: t("searchFeesPayment.columns.paymentId"),
      accessor: "payment_id"
    },
    {
      header: t("searchFeesPayment.columns.date"),
      accessor: "payment_date",
      cell: (value: any, row: any) => formatDate(value ?? row?.payment_date)
    },
    {
      header: t("searchFeesPayment.columns.name"),
      accessor: "student",
      cell: (value: any, row: any) => value?.name || row?.["student."]?.first_name || row?.student || "--"
    },
    {
      header: t("searchFeesPayment.columns.class"),
      accessor: "class_",
      cell: (value: any, row: any) => value?.name || row?.["class_."]?.name || row?.class_ || "--"
    },
    {
      header: t("searchFeesPayment.columns.feesGroup"),
      accessor: "fees_group",
      cell: (value: any, row: any) => value?.name || row?.["fees_group."]?.name || row?.fees_group || "--"
    },
    {
      header: t("searchFeesPayment.columns.feeType"),
      accessor: "fee_type",
      cell: (value: any, row: any) => value?.name || row?.["fee_type."]?.name || row?.fee_type || "--"
    },
    {
      header: t("searchFeesPayment.columns.mode"),
      accessor: "mode",
      cell: (value: any) => value ?? "--"
    },
    {
      header: t("searchFeesPayment.columns.paid"),
      accessor: "paid_amount",
      cell: (value: any, row: any) => getDecimal(value ?? row?.paid_amount)
    },
    {
      header: t("searchFeesPayment.columns.discount"),
      accessor: "discount",
      cell: (value: any, row: any) => getDecimal(value ?? row?.discount)
    },
    {
      header: t("searchFeesPayment.columns.fine"),
      accessor: "fine",
      cell: (value: any, row: any) => getDecimal(value ?? row?.fine)
    },
    {
      header: t("searchFeesPayment.columns.action"),
      accessor: "actions",
      cell: (_value: any, row: any) => (
        <div className="flex items-center gap-4">
          <button
            title="View"
            onClick={() => { setSelectedRecord(row); setViewModalOpen(true); }}
            className="cursor-pointer"
          >
            <FiEye size={20} className="text-gray-400 hover:text-[#4E99AD]" />
          </button>
          <button
            title="Delete"
            onClick={() => handleDelete(row.id)}
            className="cursor-pointer"
          >
            <RiDeleteBin5Fill size={20} className="text-gray-400 hover:text-red-600" />
          </button>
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
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("searchFeesPayment.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("searchFeesPayment.subtitle")}
              </div>
            </div>
          </div>


          <div className="w-full md:w-auto max-w-lg">
            <FormField>
              <Flex gap={4} className="items-end">
                <Input
                  placeholder={t("searchFeesPayment.searchPlaceholder")}
                  value={searchId}
                  onChange={handleSearchChange}
                  className="w-full h-10"
                />
                <ExportMenu
                  model="school.student.fees.payment"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={[
                    "payment_id",
                    "payment_date",
                    "student.admission_no",
                    "student.first_name",
                    "paid_amount",
                    "status",
                    "mode",
                    "class_.name"
                  ]}
                  fileName="search_fees"
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  filters={buildExportFilters(searchId)}
                  disabled={loading || data.length === 0}
                />
              </Flex>
            </FormField>
          </div>
        </Flex>
        
      <div className="w-full overflow-x-auto">
        <div ref={tableRef} className="table-print-container p-4">
          <CommonTable
            columns={columns}
            data={data}
            loading={loading}
            currentPage={1}
            pageSize={data.length}
            totalItems={data.length}
          />
        </div>
      </div>

      </section>

      <ConfirmModal
        isOpen={deleteId !== null}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        title={t("searchFeesPayment.confirm.deleteTitle")}
        message={t("searchFeesPayment.confirm.deleteMessage")}
        confirmLabel={t("searchFeesPayment.confirm.yesDelete")}
        cancelLabel={t("searchFeesPayment.confirm.cancel")}
        type="delete"
      />

      <Modal isOpen={viewModalOpen} onClose={() => setViewModalOpen(false)} title={t("searchFeesPayment.modal.title")} size="xl">
        {selectedRecord && (
          <div className="space-y-8">
            <div className="bg-blue-50 rounded-lg p-6 shadow-sm">
              <div className="text-lg font-bold text-[#4E99AD] mb-4 flex items-center gap-2">
                <MdShield className="text-[#4E99AD]" size={22} />
                {t("searchFeesPayment.modal.studentDetails")}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                <div>
                  <span className="block text-gray-500 text-xs mb-1">{t("searchFeesPayment.modal.fields.name")}</span>
                  <span className="text-base font-semibold text-gray-800">{selectedRecord.student?.name || selectedRecord.student || "--"}</span>
                </div>
                <div>
                  <span className="block text-gray-500 text-xs mb-1">{t("searchFeesPayment.modal.fields.class")}</span>
                  <span className="text-base font-semibold text-gray-800">{selectedRecord.class_?.name || selectedRecord.class_ || "--"}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-100">
              <div className="text-lg font-bold text-gray-700 mb-4 flex items-center gap-2">
                <FiEye className="text-blue-400" size={20} />
                {t("searchFeesPayment.modal.paymentDetails")}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                <div>
                  <span className="block text-gray-500 text-xs mb-1">{t("searchFeesPayment.modal.fields.paymentId")}</span>
                  <span className="text-base font-semibold text-gray-800">{selectedRecord.payment_id}</span>
                </div>
                <div>
                  <span className="block text-gray-500 text-xs mb-1">{t("searchFeesPayment.modal.fields.date")}</span>
                  <span className="text-base font-semibold text-gray-800">{formatDate(selectedRecord.payment_date)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </Stack>
  );
}

export default SearchFeesPaymentPage;
