"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Phone } from "lucide-react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CommonTable from "@/components/ui/CommonTable";
import { listPhoneCallLogs, deletePhoneCallLog } from "@/lib/api/front-office/phone-call-log";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useRouter } from "next/navigation";
import { RiEdit2Fill, RiDeleteBin5Fill, RiEyeFill } from "react-icons/ri";
import Spinner from "@/components/ui/Spinner";
import Confirmation from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

export default function PhoneCallLogListPage() {
  const { t: t$ } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [phoneCallLogs, setPhoneCallLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedPhoneCallLog, setSelectedPhoneCallLog] = useState<any>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const actions = getModuleActions("Front Office", "Phone Call Log");

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const response = await listPhoneCallLogs({ offset: 0, limit: 1000 });
      const list = Array.isArray(response.result) ? response.result : [];
      setPhoneCallLogs(list);
    } catch (err: any) {
      toast.custom((t) => (
        <Toast
          type="error"
          message={t$("frontOffice.phoneCallLog.list.errors.load")}
          subText={err?.message || t$("common.unexpectedError")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (value: any) => {
    if (!value) return "";
    if (typeof value === "string") {
      try {
        const d = new Date(value);
        if (isNaN(d.getTime())) return "";
        return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}`;
      } catch {
        return "";
      }
    }
    if (typeof value === "object" && value.year && value.month && value.day) {
      const m = String(value.month).padStart(2, "0");
      const d = String(value.day).padStart(2, "0");
      return `${m}/${d}/${value.year}`;
    }
    try {
      const d = new Date(value);
      return isNaN(d.getTime()) ? "" : `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}`;
    } catch {
      return "";
    }
  };

  const filteredData = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return phoneCallLogs;
    return phoneCallLogs.filter((log: any) => {
      return (
        (log.name && log.name.toLowerCase().includes(term)) ||
        (log.phone && String(log.phone).toLowerCase().includes(term)) ||
        (log.date && formatDate(log.date).toLowerCase().includes(term)) ||
        (log.next_follow_up_date && formatDate(log.next_follow_up_date).toLowerCase().includes(term)) ||
        (log.call_type && log.call_type.toLowerCase().includes(term))
      );
    });
  }, [phoneCallLogs, searchTerm]);

  const columns = [
    {
      header: t$("frontOffice.phoneCallLog.fields.name"),
      accessor: "name",
      cell: (value: any) => <div className="text-sm">{value}</div>,
    },
    {
      header: t$("frontOffice.phoneCallLog.fields.phone"),
      accessor: "phone",
      cell: (value: any) => <div className="text-sm">{value}</div>,
    },
    {
      header: t$("frontOffice.phoneCallLog.fields.date"),
      accessor: "date",
      cell: (value: any) => <div className="text-sm">{formatDate(value)}</div>,
    },
    {
      header: t$("frontOffice.phoneCallLog.fields.nextFollowUpDate"),
      accessor: "next_follow_up_date",
      cell: (value: any) => <div className="text-sm">{formatDate(value)}</div>,
    },
    {
      header: t$("frontOffice.phoneCallLog.fields.callType"),
      accessor: "call_type",
      cell: (value: any, _row: any) => (
        <div className="text-sm">
          {value
            ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase()
            : ""}
        </div>
      ),
    },    
    ...(actions?.includes("EDIT") || actions?.includes("DELETE") || actions?.includes("VIEW") ?
    [{
      header: t$("frontOffice.phoneCallLog.list.columns.action"),
      accessor: "action",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          {actions?.includes("VIEW") && <button
            title={t$("common.view")}
            onClick={() => router.push(`/school-admin/front-office/phone-call-log/view/${row.id}`)}
            className="cursor-pointer"
          >
            <RiEyeFill size={20} className="text-gray-400 hover:text-[#4E99AD]" />
          </button>}
          {actions?.includes("EDIT") && <button
            title={t$("common.edit")}
            onClick={() => router.push(`/school-admin/front-office/phone-call-log/edit/${row.id}`)}
            className="cursor-pointer"
          >
            <RiEdit2Fill size={20} className="text-gray-400 hover:text-lime-600" />
          </button>}
          {actions?.includes("DELETE") && <button
            title="Delete"
            onClick={() => {
              setSelectedPhoneCallLog(row);
              setShowDeleteConfirm(true);
            }}
            className="cursor-pointer"
          >
            <RiDeleteBin5Fill size={20} className="text-gray-400 hover:text-red-700" />
          </button>}
        </div>
      ),
    }]
    : []),
  ];

  const handleDelete = async () => {
    if (!selectedPhoneCallLog) return;
    setLoading(true);
    try {
      await deletePhoneCallLog(selectedPhoneCallLog.id);
      toast.custom((t: any) => (
        <Toast
          type="success"
          message={t$("frontOffice.phoneCallLog.list.messages.deleted")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      await load();
    } catch (err: any) {
      toast.custom((t) => (
        <Toast
          type="error"
          message={t$("frontOffice.phoneCallLog.list.messages.deleteFailed")}
          subText={err?.message || t$("common.unexpectedError")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setLoading(false);
      setShowDeleteConfirm(false);
      setSelectedPhoneCallLog(null);
    }
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between p-4 gap-4">
        <div className="flex items-start flex-shrink-0">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <Phone size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.phoneCallLog.list.title")}</h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.phoneCallLog.list.subtitle")}</div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="w-full md:w-80">
            <Input
              placeholder={t$("common.search") + "..."}
              value={searchTerm}
              onChange={handleSearch}
              className="w-full h-10"
            />
          </div>
          <div className="flex items-center gap-3">
            {actions?.includes("ADD") && <Button
              text={t$("common.add")}
              onClick={() => router.push("/school-admin/front-office/phone-call-log/add")}
              className="h-10 px-6 cursor-pointer !bg-[#4E99AD] text-white"
            />}

            <ExportMenu
              model="school.front_office.phone_call_log"
              userId={Number(localStorage.getItem('userId')) || 1}
              fields={["name", "call_type", "phone", "next_follow_up_date", "date"]}
              options={["csv", "excel", "pdf", "print"]}
              tableRef={tableRef}
              disabled={loading || filteredData.length === 0}
            />
          </div>
        </div>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
            <Spinner size={40} color="#4E99AD" />
          </div>
        ) : filteredData.length > 0 ? (
          <div ref={tableRef} className="table-print-container">
          <CommonTable
            columns={columns}
            data={filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize)}
            loading={loading}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredData.length}
            onPageChange={(page) => setCurrentPage(page)}
            onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
          />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center min-h-[200px] text-gray-400 text-lg font-medium">
            {t$("frontOffice.phoneCallLog.list.empty")}
          </div>
        )}
      </div>

      <Confirmation
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setSelectedPhoneCallLog(null);
        }}
        onConfirm={handleDelete}
        title={t$("frontOffice.phoneCallLog.list.deleteTitle")}
        message={t$("frontOffice.phoneCallLog.list.deleteMessage")}
        confirmLabel={t$("common.confirmDelete")}
        cancelLabel={t$("common.cancel")}
        type="delete"
      />
    </section>
  );
}