"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { MessageSquare } from "lucide-react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CommonTable from "@/components/ui/CommonTable";
import { listComplaints, deleteComplaint, getComplaintTypes, type ComplaintType } from "@/lib/api/front-office/complain";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useRouter } from "next/navigation";
import { RiEdit2Fill, RiDeleteBin5Fill, RiEyeFill, RiDownload2Fill } from "react-icons/ri";
import Spinner from "@/components/ui/Spinner";
import Confirmation from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";


export default function ComplaintListPage() {
  const { t: t$ } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [complaintTypes, setComplaintTypes] = useState<ComplaintType[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const router = useRouter();
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Front Office", "Complain");

  useEffect(() => {
    load();
  }, []);


  const load = async () => {
    setLoading(true);
    try {
      const types = await getComplaintTypes();
      setComplaintTypes(Array.isArray(types) ? types : types?.result || []);

      const response = await listComplaints({ offset: 0, limit: 1000 });
      const list = Array.isArray(response.result) ? response.result : [];
      setComplaints(list);
    } catch (err: any) {
      toast.custom((t) => (
        <Toast
          type="error"
          message={t$("frontOffice.complaint.list.errors.loadComplaints")}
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
    if (!term) return complaints;
    return complaints.filter((c: any) => {
      const complaintType = complaintTypes.find((t) => t.id === c.complaint_type)?.name || c.complaint_type || "";
      return (
        (c.id && String(c.id).toLowerCase().includes(term)) ||
        (complaintType && complaintType.toLowerCase().includes(term)) ||
        (c.complain_by && c.complain_by.toLowerCase().includes(term)) ||
        (c.phone && String(c.phone).toLowerCase().includes(term)) ||
        (c.date && formatDate(c.date).toLowerCase().includes(term))
      );
    });
  }, [complaints, searchTerm, complaintTypes]);

  const handleDownload = async (row: any) => {
    const fileName = row.attachment_filename || row.document_upload_filename || `complaint_${row.id}`;
    if (!row.attachment_url) {
      toast.custom((t) => (
        <Toast
          type="info"
          message={t$("frontOffice.complaint.list.messages.attachmentAvailable")}
          subText={fileName || t$("frontOffice.complaint.list.messages.noDirectLink")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      return;
    }
    try {
      const apiUrl = `/api/complaints/download?url=${encodeURIComponent(row.attachment_url)}&filename=${encodeURIComponent(fileName)}`;
      const res = await fetch(apiUrl);
      if (!res.ok) throw new Error(t$("frontOffice.complaint.list.errors.downloadFailed"));
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      toast.custom((t) => (
        <Toast
          type="error"
          message={t$("frontOffice.complaint.list.errors.downloadFailed")}
          subText={err?.message || t$("frontOffice.complaint.list.errors.downloadFailedSub")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    }
  };

  const columns = [
    {
      header: t$("frontOffice.complaint.list.columns.complainNo"),
      accessor: "id",
      cell: (value: any) => <div className="text-sm font-medium">{value}</div>,
    },
    {
      header: t$("frontOffice.complaint.fields.complaintType"),
      accessor: "complaint_type",
      cell: (value: any) => {
        const type = complaintTypes.find((t) => t.id === value);
        return <div className="text-sm">{type ? type.name : value}</div>;
      },
    },
    {
      header: t$("frontOffice.complaint.fields.complainBy"),
      accessor: "complain_by",
    },
    {
      header: t$("frontOffice.complaint.fields.phone"),
      accessor: "phone",
    },
    {
      header: t$("frontOffice.complaint.fields.date"),
      accessor: "date",
      cell: (value: any) => <div className="text-sm">{formatDate(value)}</div>,
    },
    {
      header: t$("frontOffice.complaint.list.columns.action"),
      accessor: "action",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          {actions?.includes("VIEW") && <button
            title={t$("common.view")}
            onClick={() => router.push(`/school-admin/front-office/complain/view/${row.id}`)}
            className="cursor-pointer"
          >
            <RiEyeFill size={20} className="text-gray-400 hover:text-[#4E99AD]" />
          </button>}
          {actions?.includes("EDIT") && <button
            title={t$("common.edit")}
            onClick={() => router.push(`/school-admin/front-office/complain/edit/${row.id}`)}
            className="cursor-pointer"
          >
            <RiEdit2Fill size={20} className="text-gray-400 hover:text-lime-600" />
          </button>}
          {actions?.includes("DELETE") && <button
            title={t$("common.delete")}
            onClick={() => {
              setSelectedComplaint(row);
              setShowDeleteConfirm(true);
            }}
            className="cursor-pointer"
          >
            <RiDeleteBin5Fill size={20} className="text-gray-400 hover:text-red-700" />
          </button>}
          {((row.attachment_url && typeof row.attachment_url === 'string' && row.attachment_url.length > 0) || (row.document_upload_filename && typeof row.document_upload_filename === 'string' && row.document_upload_filename.length > 0)) && (
              <button
                title={t$("common.download")}
                onClick={() => handleDownload(row)}
                className="cursor-pointer"
              >
                <RiDownload2Fill size={20} className="text-gray-400 hover:text-[#4E99AD]" />
              </button>
            )}
        </div>
      ),
    },
  ];

  const handleDelete = async () => {
    if (!selectedComplaint) return;
    setLoading(true);
    try {
      await deleteComplaint(selectedComplaint.id);
      toast.custom((t: any) => (
        <Toast
          type="success"
          message="Complaint deleted"
          onClose={() => toast.dismiss(t.id)}
        />
      )); 
      await load();
    } catch (err: any) {
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to delete complaint"
          subText={err?.message || ""}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setLoading(false);
      setShowDeleteConfirm(false);
      setSelectedComplaint(null);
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
            <MessageSquare size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.complaint.list.title")}</h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.complaint.list.subtitle")}</div>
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
              onClick={() => router.push("/school-admin/front-office/complain/add")}
              className="h-10 px-6 cursor-pointer !bg-[#4E99AD] text-white"
            />}
            <ExportMenu
              model="school.front_office.complaint"
              userId={Number(localStorage.getItem('userId')) || 1}
              fields={["id", "complaint_type.name", "complain_by","phone","create_date"]}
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
            {t$("frontOffice.complaint.list.empty")}
          </div>
        )}
      </div>

      <Confirmation
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setSelectedComplaint(null);
        }}
        onConfirm={handleDelete}
        title={t$("frontOffice.complaint.list.deleteTitle", { id: selectedComplaint?.id || "" })}
        message={t$("frontOffice.complaint.list.deleteMessage", { id: selectedComplaint?.id || "" })}
        confirmLabel={t$("common.confirmDelete")}
        cancelLabel={t$("common.cancel")}
        type="delete"
      />
    </section>
  );
}