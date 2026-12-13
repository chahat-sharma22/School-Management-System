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
import { FiEye } from "react-icons/fi";
import { fetchOfflineBankPayments } from "@/lib/api/expense";
import toast from 'react-hot-toast';
import Toast from '@/components/ui/Toast';
import { Modal } from "@/components/ui/Modal";
import { trytonApiCall } from "@/lib/utils";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";

const OfflineBankPaymentsPage = () => {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const [payments, setPayments] = useState<any[]>([]);
  const [filteredPayments, setFilteredPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editedValues, setEditedValues] = useState<any>({});
  const actions = getModuleActions("Fees Collection", "Offline Bank Payments")
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const tableRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setLoading(true);
    fetchOfflineBankPayments()
      .then((data) => {
        const filtered = data.filter((item: any) =>
          ["cash", "card"].includes((item.mode || "").toLowerCase())
        );
        const processedData = filtered.map((item: any) => ({
          ...item,
          student: {
            id: item.student,
            name: item["student."]?.first_name || "",
            admission_no: item["student."]?.admission_no || ""
          }
        }));
        setPayments(processedData);
        setFilteredPayments(processedData);
      })
      .catch((err) => setError(t("offlineBankPayments.toast.loadFailed")))
      .finally(() => setLoading(false));
  }, []);

  const handleView = (record: any) => {
    setSelectedRecord(record);
    setEditedValues({
      paid_amount: getDecimal(record.paid_amount) || 0,
      fine: getDecimal(record.fine) || 0,
      status: record.status || "PENDING",
      comment: record.comment || ""
    });
    setViewModalOpen(true);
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
              ["payment_id", "ilike", `%${search}%`],
              ["student.admission_no", "ilike", `%${search}%`],
              ["student.first_name", "ilike", `%${search}%`],
              ["class_.name", "ilike", `%${search}%`],
            ]
          ]
        ]
      );
    }

    return filters;
  };
  const confirmDelete = async () => {
    if (deleteId == null) return;
    setDeleting(true);
    try {
      setPayments((prev) => prev.filter((p) => p.id !== deleteId));
      setFilteredPayments((prev) => prev.filter((p) => p.id !== deleteId));
      toast.custom((tTo) => (
        <Toast
          type="warning"
          message={t("offlineBankPayments.toast.deleted")}
          subText={payments.find(p => p.id === deleteId)?.payment_id || ""}
          onClose={() => toast.dismiss(tTo.id)}
        />
      ));
    } catch (err: any) {
      toast.custom((tTo) => (
        <Toast
          type="error"
          message={t("offlineBankPayments.toast.deleteFailed")}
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

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    if (!e.target.value.trim()) {
      setFilteredPayments(payments);
    } else {
      const s = e.target.value.toLowerCase();
      setFilteredPayments(
        payments.filter((p) => {
          const isOffline = ["offline", "cash", "card"].includes((p.mode || "").toLowerCase());
          return isOffline && (
            (p.student?.name || "").toLowerCase().includes(s) ||
            (p.admission_no || "").toLowerCase().includes(s) ||
            (p["student."]["class_."].name).toLowerCase().includes(s) ||
            (p.payment_id || "").toString().toLowerCase().includes(s)
          );
        })
      );
    }
  };
  const formatDate = (date: any) => {
    if (typeof date === 'object' && date !== null && 'year' in date && 'month' in date && 'day' in date) {
      try {
        const locale = i18n?.language || (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
        const d = new Date(Number(date.year), Number(date.month) - 1, Number(date.day));
        return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(d);
      } catch {
        const m = String(date.month).padStart(2, '0');
        const dd = String(date.day).padStart(2, '0');
        return `${date.year}-${m}-${dd}`;
      }
    }
    return date || '';
  };

  const getDecimal = (val: any) => {
    if (val && typeof val === 'object' && 'decimal' in val) return Number(val.decimal);
    return Number(val);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditedValues((prev: any) => ({
      ...prev,
      [name]: name === "paid_amount" || name === "fine" ? Number(value) : value
    }));
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditedValues((prev: any) => ({
      ...prev,
      status: e.target.value
    }));
  };

  const handleSave = async () => {
    if (!selectedRecord || !selectedRecord.id) return;
    try {
      const response = await trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.student.fees.payment.write",
        id: 3,
        params: [
          [selectedRecord.id],
          {
            paid_amount: editedValues.paid_amount,
            fine: editedValues.fine,
            status: editedValues.status,
            // status:"APPROVED",
            // comment: editedValues.comment
          },
          {}
        ]
      });
      const data = await response;
      if (data?.result) {
        setPayments((prev) =>
          prev.map((p) =>
            p.id === selectedRecord.id
              ? { ...p, paid_amount: editedValues.paid_amount, fine: editedValues.fine, status: editedValues.status, comment: editedValues.comment }
              : p
          )
        );
        setFilteredPayments((prev) =>
          prev.map((p) =>
            p.id === selectedRecord.id
              ? { ...p, paid_amount: editedValues.paid_amount, fine: editedValues.fine, status: editedValues.status, comment: editedValues.comment }
              : p
          )
        );
        toast.custom((t) => (
          <Toast
            type="success"
            message="Payment updated successfully!"
            onClose={() => toast.dismiss(t.id)}
          />
        ));
        setViewModalOpen(false);
      } else {
        setViewModalOpen(false);
        window.location.reload();
      }
    } catch (err: any) {
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to update payment"
          subText={err?.message || ""}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    }
  };

  const columns = [
    {
      header: t('offlineBankPayments.modal.fields.requestId'),
      accessor: 'id',
      cell: (_: any, row: any) => (
        <div className="text-sm">{row.id}</div>
      ),
    },
    {
      header: t('offlineBankPayments.modal.fields.admissionNo'),
      accessor: 'admission_no',
      cell: (_: any, row: any) => (
        <div className="text-sm">{row?.["student."]?.["admission_no"] || ""}</div>
      ),
    },
    {
      header: t('offlineBankPayments.modal.fields.name'),
      accessor: 'name',
      cell: (_: any, row: any) => (
        <div className="text-sm">{row?.["student."]?.first_name || ""}</div>
      ),
    },
    {
      header: t('offlineBankPayments.modal.fields.class'),
      accessor: 'class',
      cell: (_: any, row: any) => (
        <div className="text-sm">{row?.["student."]?.["class_."]?.name || row.class_ || ""}</div>
      ),
    },
    {
      header: t('offlineBankPayments.modal.fields.paymentDate'),
      accessor: 'payment_date',
      cell: (_: any, row: any) => (
        <div className="text-sm">{formatDate(row.payment_date)}</div>
      ),
    },
    {
      header: t('offlineBankPayments.modal.fields.submitDate'),
      accessor: 'submit_date',
      cell: (_: any, row: any) => (
        <div className="text-sm">{formatDate(row.create_date)}</div>
      ),
    },
    {
      header: `${t('offlineBankPayments.modal.fields.amount')} (${currencySymbol})`,
      accessor: 'amount',
      cell: (_: any, row: any) => (
        <div className="text-sm">{getDecimal(row.paid_amount)}</div>
      ),
    },
    {
      header: t('offlineBankPayments.modal.fields.status'),
      accessor: 'status',
      cell: (_: any, row: any) => (
        <div className="text-sm">
          {row.status ? (
            <span className={`px-2 py-1 rounded text-xs font-semibold ${row.status === "APPROVED" ? "bg-green-100 text-green-700" :
                row.status === "PENDING" ? "bg-orange-100 text-orange-700" :
                  row.status === "REJECTED" ? "bg-red-100 text-red-700" :
                    "bg-gray-100 text-gray-700"
              }`}>
              {row.status}
            </span>
          ) : ""}
        </div>
      ),
    },
    {
      header: t('offlineBankPayments.modal.fields.statusDate'),
      accessor: 'status_date',
      cell: (_: any, row: any) => (
        <div className="text-sm">{formatDate(row.status_date)}</div>
      ),
    },
    {
      header: t('offlineBankPayments.modal.fields.paymentId'),
      accessor: 'payment_id',
      cell: (_: any, row: any) => (
        <div className="text-sm">{row.payment_id || ""}</div>
      ),
    },
    {
      header: t('common.action'),
      accessor: 'action',
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          {actions?.includes("VIEW") && (
            <button
              title="View"
              onClick={() => handleView(row)}
              className="cursor-pointer"
            >
              <FiEye size={22} className="text-gray-400 hover:text-[#4E99AD]" />
            </button>
          )}
          {actions?.includes("DELETE") && (
            <button
              title="Delete"
              onClick={() => handleDelete(row.id)}
              className="cursor-pointer"
            >
              <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
            </button>
          )}
        </div>
      ),
    },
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
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t('offlineBankPayments.title')}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t('offlineBankPayments.subtitle')}
              </div>
            </div>
          </div>
          <div className="w-full md:w-auto max-w-lg">
            <FormField>
              <Flex gap={4} className="items-end">
                <Input
                  placeholder={t('offlineBankPayments.searchPlaceholder')}
                  value={search}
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
                  fileName="offline_bank_payments"
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  filters={buildExportFilters(search)}
                  disabled={loading || filteredPayments.length === 0}
                />
              </Flex>
            </FormField>
          </div>
        </Flex>
        <div ref={tableRef} className="table-print-container p-4">
        <CommonTable
          columns={columns}
          data={filteredPayments}
          loading={loading}
          title=""
          subTitle=""
        />
        </div>
      </section>

      {/* {loading && <div className="text-center text-gray-500">{t('offlineBankPayments.states.loading')}</div>} */}

      <ConfirmModal
        isOpen={deleteId !== null}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        title={t('offlineBankPayments.confirm.deleteTitle')}
        message={t('offlineBankPayments.confirm.deleteMessage')}
        confirmLabel={t('offlineBankPayments.confirm.yesDelete')}
        cancelLabel={t('offlineBankPayments.confirm.cancel')}
        type="delete"
      />

      <Modal
        isOpen={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        title={t('offlineBankPayments.modal.title')}
        size="xl"
      >
        <div className="bg-white p-6 rounded-lg shadow-lg">
          {selectedRecord && (
            <div className="space-y-6">
              <div>
                <div className="text-lg font-semibold text-gray-800 mb-2">{t('offlineBankPayments.modal.studentDetails')}</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.admissionNo')}:</span> {selectedRecord.student?.admission_no || ""}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.name')}:</span> {selectedRecord["student."]?.first_name || ""}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.class')}:</span> {selectedRecord["student."]?.["class_."]?.name || ""}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.mobile')}:</span> {selectedRecord["student."]?.mobile_number || ""}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.email')}:</span> {selectedRecord["student."]?.email || ""}</div>
                </div>
              </div>
              <div>
                <div className="text-lg font-semibold text-gray-800 mb-2">{t('offlineBankPayments.modal.paymentDetails')}</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.requestId')}:</span> {selectedRecord.id}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.paymentDate')}:</span> {formatDate(selectedRecord.payment_date)}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.submitDate')}:</span> {formatDate(selectedRecord.submit_date)}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.feesGroup')}:</span> {selectedRecord.fees_group || ""}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.paymentFrom')}:</span> {selectedRecord.payment_from || ""}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.paymentMode')}:</span> {selectedRecord.mode || ""}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.feesCode')}:</span> {selectedRecord.fees_code || ""}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.approvedRejectedDate')}:</span> {formatDate(selectedRecord.approved_rejected_date)}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.reference')}:</span> {selectedRecord.reference || ""}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.proof')}:</span> {selectedRecord.proof_of_payment || ""}</div>
                  <div><span className="font-medium">{t('offlineBankPayments.modal.fields.paymentId')}:</span> {selectedRecord.payment_id || ""}</div>
                </div>
              </div>
              {selectedRecord.status === "PENDING" && (
                <div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                    <div>
                      <span className="font-medium">{t('offlineBankPayments.modal.fields.amount')} ({currencySymbol}):</span>
                      <Input
                        name="paid_amount"
                        type="number"
                        value={editedValues.paid_amount}
                        onChange={handleInputChange}
                        className="w-32 ml-2 p-1 border rounded"
                      />
                    </div>
                    <div>
                      <span className="font-medium">{t('offlineBankPayments.modal.fields.fine')} ({currencySymbol}):</span>
                      <Input
                        name="fine"
                        type="number"
                        value={editedValues.fine}
                        onChange={handleInputChange}
                        className="w-32 ml-2 p-1 border rounded"
                      />
                    </div>
                    <div>
                      <span className="font-medium">{t('offlineBankPayments.modal.fields.status')}:</span>
                      <div className="ml-2 flex items-center space-x-4">
                        <label className="flex items-center">
                          <Input
                            type="radio"
                            name="status"
                            value="APPROVED"
                            checked={editedValues.status === "APPROVED"}
                            onChange={handleStatusChange}
                            className="mr-1"
                          />
                          {t('common.approve', { defaultValue: 'Approve' })}
                        </label>
                        <label className="flex items-center">
                          <Input
                            type="radio"
                            name="status"
                            value="REJECTED"
                            checked={editedValues.status === "REJECTED"}
                            onChange={handleStatusChange}
                            className="mr-1"
                          />
                          {t('common.reject', { defaultValue: 'Reject' })}
                        </label>
                      </div>
                    </div>
                    <div>
                      <span className="font-medium">{t('offlineBankPayments.modal.fields.comment')}:</span>
                      <Input
                        name="comment"
                        value={editedValues.comment}
                        onChange={handleInputChange}
                        className="w-full ml-2 p-1 border rounded"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end mt-4">
                    <Button onClick={handleSave} className="bg-[#4E99AD] text-white px-4 py-2 rounded hover:bg-[#4E99AD]">{t('offlineBankPayments.modal.buttons.save')}</Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </Stack>
  );
};

export default OfflineBankPaymentsPage;