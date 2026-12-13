"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useRouter } from "next/navigation";
import { RiEyeFill, RiEdit2Fill, RiDeleteBin6Line, RiDownload2Fill } from "react-icons/ri";
import { MessageSquare } from "lucide-react";
import { toast } from "react-hot-toast";
import CommonTable from "@/components/ui/CommonTable";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { showErrorToast } from "@/lib/utils";
import { listPostalReceives, deletePostalReceive, PostalReceive } from "@/lib/api/front-office/postal-receive";
import Toast from "@/components/ui/Toast";
import Spinner from "@/components/ui/Spinner";
import Confirmation from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

export default function PostalReceivePage() {
  const { t: t$ } = useTranslation();
  const router = useRouter();
  const [data, setData] = useState<PostalReceive[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [pageSize, setPageSize] = useState(10);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Front Office", "Postal Receive");

  const fetchData = async () => {
    try {
      setLoading(true);
      const offset = (currentPage - 1) * pageSize;
      const response = await listPostalReceives({
        offset,
        limit: pageSize,
      });
      
      if (response && Array.isArray(response.result)) {
        setData(response.result);
        setTotalItems(response.count || response.result.length);
      } else {
        setData([]);
        setTotalItems(0);
      }
    } catch (error: any) {
      console.error("Error fetching postal receives:", error);
      showErrorToast(t$("frontOffice.postalReceive.list.errors.fetchError"), error.message);
      setData([]);
      setTotalItems(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentPage, pageSize]);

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
    if (!searchTerm) return data;
    
    return data.filter((item) => {
      const searchLower = searchTerm.toLowerCase();
      return (
        item.id?.toString().includes(searchLower) ||
        item.from_title?.toLowerCase().includes(searchLower) ||
        item.reference_no?.toLowerCase().includes(searchLower) ||
        item.to_title?.toLowerCase().includes(searchLower) ||
        formatDate(item.date)?.toLowerCase().includes(searchLower)
      );
    });
  }, [data, searchTerm]);

  const handleDownload = async (row: any) => {
    if (row.attachment_url) {
      try {
        const filename = row.attachment_filename || 'download';
        const response = await fetch(`/api/complaints/download?url=${encodeURIComponent(row.attachment_url)}&filename=${encodeURIComponent(filename)}`);
        if (!response.ok) throw new Error('Network response was not ok.');
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        toast.custom((t: any) => (
          <Toast
            type="success"
            message={t$("frontOffice.postalReceive.list.messages.downloaded")}
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } catch (error: any) {
        console.error("Download failed:", error);
        toast.custom((t: any) => (
          <Toast
            type="error"
            message={t$("frontOffice.postalReceive.list.errors.downloadFailed")}
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      }
    } else if (row.attachment_filename) {
      showErrorToast(t$("frontOffice.postalReceive.list.errors.noDirectDownload"), t$("frontOffice.postalReceive.list.errors.noUrl"));
    } else {
      showErrorToast(t$("frontOffice.postalReceive.list.errors.noAttachment"), t$("frontOffice.postalReceive.list.errors.cannotDownload"));
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    
    try {
      await deletePostalReceive(deleteId);
      toast.custom((t: any) => (
        <Toast
          type="success"
          message={t$("frontOffice.postalReceive.list.messages.deleted")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      setShowDeleteModal(false);
      setDeleteId(null);
      fetchData();
    } catch (error: any) {
      console.error("Error deleting postal receive:", error);
      showErrorToast(t$("frontOffice.postalReceive.list.messages.deleteFailed"), error.message);
    }
  };

  const columns = [
    {
      header: t$("frontOffice.postalReceive.fields.fromTitle"),
      accessor: "from_title",
      cell: (value: any) => <div className="text-sm">{value || "-"}</div>,
    },
    {
      header: t$("frontOffice.postalReceive.fields.referenceNo"),
      accessor: "reference_no",
      cell: (value: any) => <div className="text-sm">{value || "-"}</div>,
    },
    {
      header: t$("frontOffice.postalReceive.fields.toTitle"),
      accessor: "to_title",
      cell: (value: any) => <div className="text-sm">{value || "-"}</div>,
    },
    {
      header: t$("frontOffice.postalReceive.fields.date"),
      accessor: "date",
      cell: (value: any) => <div className="text-sm">{formatDate(value) || "-"}</div>,
    },
    {
      header: t$("frontOffice.postalReceive.list.columns.action"),
      accessor: "action",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          {actions?.includes("VIEW") && <button
            title={t$("common.view")}
            onClick={() => router.push(`/school-admin/front-office/postal-receive/view/${row.id}`)}
            className="cursor-pointer"
          >
            <RiEyeFill size={20} className="text-gray-400 hover:text-[#4E99AD]" />
          </button>}
          {actions?.includes("EDIT") && <button
            title={t$("common.edit")}
            onClick={() => router.push(`/school-admin/front-office/postal-receive/edit/${row.id}`)}
            className="cursor-pointer"
          >
            <RiEdit2Fill size={20} className="text-gray-400 hover:text-green-600" />
          </button>}
          {actions?.includes("DELETE") && <button
            title={t$("common.delete")}
            onClick={() => {
              setDeleteId(row.id);
              setShowDeleteModal(true);
            }}
            className="cursor-pointer"
          >
            <RiDeleteBin6Line size={20} className="text-gray-400 hover:text-red-600" />
          </button>}
          {((row.attachment_url && typeof row.attachment_url === 'string' && row.attachment_url.length > 0) || (row.attachment_filename && typeof row.attachment_filename === 'string' && row.attachment_filename.length > 0)) && (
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

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between p-4 gap-4">
        <div className="flex items-start flex-shrink-0">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <MessageSquare size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.postalReceive.list.title")}</h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.postalReceive.list.subtitle")}</div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="w-full md:w-80">
          <Input
              placeholder={t$("common.search") + "..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-10"
            />
          </div>
          <div className="flex items-center gap-3">
            {actions?.includes("ADD") && <Button
              text={t$("common.add")}
              onClick={() => router.push("/school-admin/front-office/postal-receive/add")}
              className="h-10 px-6 cursor-pointer !bg-[#4E99AD] text-white"
            />}
            <ExportMenu
              model="school.front_office.postal_receive"
              userId={Number(localStorage.getItem('userId')) || 1}
              fields={["reference_no", "to_title", "from_title","date"]}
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
            data={filteredData}
            loading={loading}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={(page: number) => setCurrentPage(page)}
            onPageSizeChange={(size: number) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center min-h-[200px] text-gray-400 text-lg font-medium">
            {t$("frontOffice.postalReceive.list.empty")}
          </div>
        )}
      </div>

      <Confirmation
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeleteId(null);
        }}
        onConfirm={handleDelete}
        title={t$("frontOffice.postalReceive.list.deleteTitle")}
        message={t$("frontOffice.postalReceive.list.deleteMessage")}
        confirmLabel={t$("common.confirmDelete")}
        cancelLabel={t$("common.cancel")}
        type="delete"
      />
    </section>
  );
}