"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { User } from "lucide-react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CommonTable from "@/components/ui/CommonTable";
import { listVisitorBooks, deleteVisitorBook } from "@/lib/api/front-office/visitor-book";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useRouter } from "next/navigation";
import { RiEdit2Fill, RiDeleteBin5Fill, RiEyeFill, RiDownload2Fill } from "react-icons/ri";
import Spinner from "@/components/ui/Spinner";
import Confirmation from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

// Reusable component to handle truncation and conditional tooltip
const TruncatedText: React.FC<{
  value: string;
  maxWidth: string;
  className?: string;
}> = ({ value, maxWidth, className = "" }) => {
  const [isTruncated, setIsTruncated] = useState(false);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkTruncation = () => {
      if (textRef.current) {
        setIsTruncated(textRef.current.scrollWidth > textRef.current.offsetWidth);
      }
    };
    checkTruncation();
    window.addEventListener("resize", checkTruncation);
    return () => window.removeEventListener("resize", checkTruncation);
  }, [value]);

  return (
    <div className={`relative group ${maxWidth}`}>
      <div ref={textRef} className={`text-[13.5px] text-gray-600 truncate ${className}`}>
        {value}
      </div>
      {isTruncated && (
        <div className="absolute hidden group-hover:block bg-gray-200 text-black text-xs rounded p-2 z-10 max-w-[250px] break-words shadow-lg top-full left-0 mt-1">
          {value}
        </div>
      )}
    </div>
  );
};

export default function VisitorBookListPage() {
  const { t: t$ } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [visitors, setVisitors] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedVisitor, setSelectedVisitor] = useState<any>(null);
  const router = useRouter();
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Front Office", "Visitor Book");
  useEffect(() => {
    loadVisitors();
  }, []);

  const loadVisitors = async () => {
    setLoading(true);
    try {
      const response = await listVisitorBooks({ offset: 0, limit: 1000 });
      const list = Array.isArray(response.result) ? response.result : [];
      setVisitors(list);
    } catch (err: any) {
      toast.custom((t) => (
        <Toast
          type="error"
          message={t$("frontOffice.visitorBook.list.errors.loadFailed")}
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
    try {
      const d = new Date(value);
      if (isNaN(d.getTime())) return "";
      return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}`;
    } catch {
      return "";
    }
  };

  const formatTime = (value: any) => {
    if (!value) return "";
    if (typeof value === "string" && value.match(/^\d{2}:\d{2}/)) {
      try {
        const [hours, minutes] = value.split(":").map(Number);
        const period = hours >= 12 ? "PM" : "AM";
        const formattedHours = hours % 12 || 12;
        return `${formattedHours}:${String(minutes).padStart(2, "0")} ${period}`;
      } catch {
        return "";
      }
    }
    return "";
  };

  const filteredData = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();

    return visitors
      .filter((v: any) => {
        if (!term) return true;
        return (
          String(v.id).toLowerCase().includes(term) ||
          ((v.purpose || "").toLowerCase().includes(term)) ||
          ((v.meeting_with || "").toLowerCase().includes(term)) ||
          ((v.visitor_name || "").toLowerCase().includes(term)) ||
          ((v.phone || "").toLowerCase().includes(term)) ||
          ((v.date && formatDate(v.date).toLowerCase().includes(term))) ||
          ((v.id_card || "").toLowerCase().includes(term)) ||
          ((v.in_time && formatTime(v.in_time).toLowerCase().includes(term))) ||
          ((v.out_time && formatTime(v.out_time).toLowerCase().includes(term)))
        );
      })
      .map((v) => ({
        ...v,
        purpose:
          v.purpose && v.purpose.length > 10
            ? v.purpose.slice(0, 10) + "…"
            : v.purpose,
      }));
  }, [visitors, searchTerm]);

  const handleDownload = async (row: any) => {
    const fileName = row.document_upload_filename || `visitor_${row.id}`;
    if (!row.attachment_url) {
      toast.custom((t) => (
        <Toast
          type="error"
          message={t$("frontOffice.visitorBook.list.messages.noAttachment")}
          subText={fileName || t$("frontOffice.visitorBook.list.messages.noDirectLink")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      return;
    }
    try {
      const apiUrl = `/api/visitor-book/download?url=${encodeURIComponent(row.attachment_url)}&filename=${encodeURIComponent(fileName)}`;
      const res = await fetch(apiUrl);
      if (!res.ok) throw new Error(`Failed to fetch file from proxy: ${res.status} ${res.statusText}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.custom((t) => (
        <Toast
          type="success"
          message={t$("frontOffice.visitorBook.list.messages.downloaded")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } catch (err: any) {
      console.error("Download failed:", err);
      window.open(row.attachment_url, '_blank');
    }
  };

  const handleDelete = async () => {
    if (!selectedVisitor) return;
    setLoading(true);
    try {
      await deleteVisitorBook(selectedVisitor.id);
      toast.custom((t: any) => (
        <Toast
          type="success"
          message="Visitor record deleted"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      await loadVisitors();
    } catch (err: any) {
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to delete visitor record"
          subText={err?.message || "An unexpected error occurred"}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setLoading(false);
      setShowDeleteConfirm(false);
      setSelectedVisitor(null);
    }
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const columns = [
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.visitorBook.fields.purpose")}</div>,
      accessor: "purpose",
      cell: (value: any) => <TruncatedText value={String(value || "")} maxWidth="max-w-[160px]" />,
      width: "16%",
    },
    ...(localStorage.getItem('productRole') !== "Student" && localStorage.getItem('productRole') !== "Parent"  ?
      [
        {
          header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.visitorBook.fields.meetingWith")}</div>,
          accessor: "meeting_with",
          cell: (value: any) => <TruncatedText value={String(value || "")} maxWidth="max-w-[160px]" className="capitalize" />,
          width: "16%",
        },
      ] : []),
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.visitorBook.fields.visitorName")}</div>,
      accessor: "visitor_name",
      cell: (value: any) => <TruncatedText value={String(value || "")} maxWidth="max-w-[160px]" />,
      width: "16%",
    },
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.visitorBook.fields.phone")}</div>,
      accessor: "phone",
      cell: (value: any) => <TruncatedText value={String(value || "")} maxWidth="max-w-[120px]" />,
      width: "12%",
    },
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.visitorBook.fields.idCard")}</div>,
      accessor: "id_card",
      cell: (value: any) => <TruncatedText value={String(value || "")} maxWidth="max-w-[120px]" />,
      width: "12%",
    },
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.visitorBook.fields.numberOfPersons")}</div>,
      accessor: "number_of_person",
      cell: (value: any) => <TruncatedText value={String(value || "")} maxWidth="max-w-[100px]" />,
      width: "10%",
    },
    ...(localStorage.getItem('productRole') == "Student" || localStorage.getItem('productRole') == "Parent" ?
      [
        {
          header: <div className="whitespace-normal break-words text-sm">Note</div>,
          accessor: "note",
          cell: (value: any) => <TruncatedText value={String(value || "")} maxWidth="max-w-[100px]" />,
          width: "10%",
        },
      ] : []),
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.visitorBook.fields.date")}</div>,
      accessor: "date",
      cell: (value: any) => <TruncatedText value={formatDate(value) || ""} maxWidth="max-w-[100px]" />,
      width: "10%",
    },
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.visitorBook.fields.inTime")}</div>,
      accessor: "in_time",
      cell: (value: any) => <TruncatedText value={formatTime(value) || ""} maxWidth="max-w-[100px]" />,
      width: "10%",
    },
    {
      header: <div className="whitespace-normal break-words text-sm">{t$("frontOffice.visitorBook.fields.outTime")}</div>,
      accessor: "out_time",
      cell: (value: any) => <TruncatedText value={formatTime(value) || ""} maxWidth="max-w-[100px]" />,
      width: "10%",
    },
    {
      header: (
        <div className="whitespace-normal break-words text-sm">{t$("frontOffice.visitorBook.list.columns.action")}</div>
      ),
      accessor: "action",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-1 w-full min-w-[140px]">
          {actions?.includes("VIEW") && localStorage.getItem('productRole') !== "Student" && localStorage.getItem('productRole') !== "Parent" &&  (
            <button
              title={t$("common.view")}
              onClick={() =>
                router.push(
                  `/school-admin/front-office/visitor-book/view/${row.id}`
                )
              }
              className="cursor-pointer"
            >
              <RiEyeFill size={20} className="text-gray-400 hover:text-[#4E99AD]" />
            </button>
          )}
          {actions?.includes("EDIT") && localStorage.getItem('productRole') !== "Student" && localStorage.getItem('productRole') !== "Parent" && (
            <button
              title={t$("common.edit")}
              onClick={() =>
                router.push(
                  `/school-admin/front-office/visitor-book/edit/${row.id}`
                )
              }
              className="cursor-pointer"
            >
              <RiEdit2Fill
                size={20}
                className="text-gray-400 hover:text-lime-600"
              />
            </button>
          )}
          {actions?.includes("DELETE") && localStorage.getItem('productRole') !== "Student" && localStorage.getItem('productRole') !== "Parent" && (
            <button
              title={t$("common.delete")}
              onClick={() => {
                setSelectedVisitor(row);
                setShowDeleteConfirm(true);
              }}
              className="cursor-pointer"
            >
              <RiDeleteBin5Fill
                size={20}
                className="text-gray-400 hover:text-red-700"
              />
            </button>)}
          {(row.attachment_url || row.document_upload_filename) && localStorage.getItem('productRole') !== "Student" && localStorage.getItem('productRole') !== "Parent" &&   (
            <button
              title={t$("common.download")}
              onClick={() => handleDownload(row)}
              className="cursor-pointer"
            >
              <RiDownload2Fill
                size={20}
                className="text-gray-400 hover:text-[#4E99AD]"
              />
            </button>
          )}
        </div>
      ),
      width: "140px",
    },
  ];

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between p-4 gap-4">
        <div className="flex items-start flex-shrink-0">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <User size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.visitorBook.list.title")}</h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.visitorBook.list.subtitle")}</div>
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
              onClick={() => router.push("/school-admin/front-office/visitor-book/add")}
              className="h-10 px-6 cursor-pointer !bg-[#4E99AD] text-white"
            />}

            <ExportMenu
              model="school.front_office.visitor_book"
              userId={Number(localStorage.getItem('userId')) || 1}
              fields={["visitor_name", "meeting_with", "phone", "purpose.name", "date", "in_time", "out_time", "number_of_person", "id_card"]}
              options={["csv", "excel", "pdf", "print"]}
              tableRef={tableRef}
              disabled={loading || filteredData.length === 0}
            />
          </div>
        </div>

      </div>

      <div className="p-4 overflow-x-hidden">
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
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
              className="overflow-x-hidden"
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center min-h-[200px] text-gray-400 text-lg font-medium">
            {t$("frontOffice.visitorBook.list.empty")}
          </div>
        )}
      </div>

      <Confirmation
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setSelectedVisitor(null);
        }}
        onConfirm={handleDelete}
        title={t$("frontOffice.visitorBook.list.deleteTitle", { id: selectedVisitor?.id || "" })}
        message={t$("frontOffice.visitorBook.list.deleteMessage", { id: selectedVisitor?.id || "", name: selectedVisitor?.visitor_name || "" })}
        confirmLabel={t$("common.confirmDelete")}
        cancelLabel={t$("common.cancel")}
        type="delete"
      />
    </section>
  );
}