"use client";

import React, { useMemo, useState, useEffect, useRef } from "react";
import { IconButton } from "@mui/material";
import { Input } from "@/components/ui/Input";
import { X } from "lucide-react";
import EmailTemplateCreate from "@/components/ui/create-email-template";
import { Dialog, DialogContent, DialogTitle } from "@mui/material";
import { trytonApiCall } from "@/lib/utils";
import DeleteConfirmationModal from "@/components/ui/ConfirmModal";
import { RiDeleteBin5Fill, RiEdit2Fill } from "react-icons/ri";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import ExportMenu from "@/components/ui/ExportMenu";

interface EmailTemplate {
  id: number;
  title: string;
  message: string;
  variables_used?: string;
  created_by?: number;
  created_date?: {
    __class__: "datetime";
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    microsecond: number;
  };
  attachment_url?: string;
  attachment_filename?: string;
}

interface ExtendedEmailTemplate extends EmailTemplate {
  formattedDate: string;
  messagePreview: string;
}

function EmailTemplateList() {
  const { t } = useTranslation();
  const [templates, setTemplates] = useState<ExtendedEmailTemplate[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<ExtendedEmailTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<number | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Communicate", "Email Template");

  const sanitizeMessage = (html: string) => {
    if (!html) return "";
    return html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  };

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.communication.email.template.search_read",
        params: [
          [],
          0,
          null,
          null,
          [
            "id",
            "title",
            "message",
            "variables_used",
            "created_by",
            "created_date",
            "attachment_url",
            "attachment_filename"
          ],
          {}
        ]
      });

      let fetchedTemplates: EmailTemplate[] = [];
      if (Array.isArray(response)) {
        fetchedTemplates = response as EmailTemplate[];
      } else if (response && Array.isArray((response as any).result)) {
        fetchedTemplates = (response as any).result as EmailTemplate[];
      } else {
        console.error("No templates found in response");
        setTemplates([]);
        setLoading(false);
        return;
      }

      fetchedTemplates.sort((a, b) => {
        if (!a.created_date || !b.created_date) return 0;
        const dateA = new Date(
          a.created_date.year,
          a.created_date.month - 1,
          a.created_date.day,
          a.created_date.hour,
          a.created_date.minute,
          a.created_date.second,
          a.created_date.microsecond / 1000
        );
        const dateB = new Date(
          b.created_date.year,
          b.created_date.month - 1,
          b.created_date.day,
          b.created_date.hour,
          b.created_date.minute,
          b.created_date.second,
          b.created_date.microsecond / 1000
        );
        return dateB.getTime() - dateA.getTime();
      });

      const processedTemplates: ExtendedEmailTemplate[] = fetchedTemplates.map((t) => ({
        ...t,
        formattedDate: t.created_date
          ? new Date(
              t.created_date.year,
              t.created_date.month - 1,
              t.created_date.day,
              t.created_date.hour,
              t.created_date.minute,
              t.created_date.second,
              t.created_date.microsecond / 1000
            ).toLocaleString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              hour12: true
            })
          : "",
        messagePreview: sanitizeMessage(t.message || "")
      }));

      setTemplates(processedTemplates);
      setLastUpdated(new Date().toLocaleTimeString());
      setLoading(false);
    } catch (error) {
      console.error("Error fetching templates:", error);
      setTemplates([]);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, [t]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter((t) => t.title.toLowerCase().includes(q) || t.messagePreview.toLowerCase().includes(q));
  }, [templates, searchTerm]);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filtered.slice(startIndex, endIndex);
  }, [filtered, currentPage, pageSize]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleEdit = (id: number) => {
    const template = templates.find((t) => t.id === id);
    if (template) {
      setSelectedTemplate(template);
      setOpenDialog(true);
    }
  };

  const handleDelete = (id: number) => {
    setTemplateToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (templateToDelete) {
      try {
        setLoading(true);
        await trytonApiCall({
          jsonrpc: "2.0",
          method: "model.school.communication.email.template.delete",
          params: [[templateToDelete], {}]
        });
        await fetchTemplates();
      } catch (error) {
        console.error("Error deleting template:", error);
      } finally {
        setLoading(false);
      }
    }
    setIsDeleteModalOpen(false);
    setTemplateToDelete(null);
  };

  const handleAdd = () => {
    setSelectedTemplate(null);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedTemplate(null);
    window.location.reload();
  };

  const handleCreateTemplate = () => {
    fetchTemplates();
    setOpenDialog(false);
    setSelectedTemplate(null);
  };

  const getColumns = (): Column<ExtendedEmailTemplate>[] => {
    return [
      {
        header: t("emailTemplateList.columns.title"),
        accessor: "title",
        cell: (value) => <div className="font-medium text-slate-800 text-sm leading-relaxed">{String(value || "")}</div>
      },
      {
        header: t("emailTemplateList.columns.message"),
        accessor: "messagePreview",
        cell: (value) => {
          const desc = String(value || "");
          return (
            <div className="text-slate-700 text-justify text-sm leading-relaxed">
              {desc.length > 200 ? desc.substring(0, 600) + "..." : desc}
            </div>
          );
        }
      },
      {
        header: t("emailTemplateList.columns.date"),
        accessor: "formattedDate",
        cell: (value) => <div className="text-slate-700 text-sm font-medium whitespace-nowrap">{String(value || "")}</div>
      },
      {
        header: "Actions",
        accessor: "id",
        cell: (id, row) => {
          const templateId = typeof id === "number" ? id : (row as ExtendedEmailTemplate).id;
          return (
            <div className="flex justify-start gap-2">
              {actions?.includes("EDIT") && (
                <span
                  onClick={() => handleEdit(templateId)}
                  className="cursor-pointer"
                  title={t("emailTemplateList.actions.edit")}
                >
                  <RiEdit2Fill className="text-gray-400 hover:text-lime-600 h-5 w-5" />
                </span>
              )}
              {actions?.includes("DELETE") && (
                <span
                  onClick={() => handleDelete(templateId)}
                  className="cursor-pointer hover:text-red-500"
                  title={t("emailTemplateList.actions.delete")}
                >
                  <RiDeleteBin5Fill className="text-gray-400 hover:text-red-700 h-5 w-5" />
                </span>
              )}
            </div>
          );
        }
      }
    ];
  };

  return (
    <>
      <style jsx global>{`
        .print-only {
          display: none;
        }
        .no-print {
          display: block;
        }
        @media print {
          .print-only {
            display: block !important;
          }
          .no-print {
            display: none !important;
          }
          .printable-table {
            display: table !important;
            table-layout: fixed !important;
            width: 100% !important;
          }
          .printable-table thead,
          .printable-table tbody,
          .printable-table tr,
          .printable-table td,
          .printable-table th {
            display: table-row !important;
            width: auto !important;
          }
          .printable-table td,
          .printable-table th {
            display: table-cell !important;
            padding: 4px !important;
            border: 1px solid #c8c8c8 !important;
            font-size: 8pt !important;
            vertical-align: top !important;
          }
          .printable-table th {
            background-color: #4f46e5 !important;
            color: #ffffff !important;
            font-weight: bold !important;
            text-align: left !important;
          }
          .printable-table th.text-right {
            text-align: right !important;
          }
          .printable-table tbody tr:nth-child(even) {
            background-color: #f8f8f8 !important;
          }
          .title-col {
            width: 25% !important;
          }
          .message-col {
            width: 50% !important;
          }
          .date-col {
            width: 15% !important;
          }
          .action-col {
            width: 10% !important;
            text-align: right !important;
          }
          body {
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .min-h-screen {
            min-height: auto !important;
          }
          .max-w-2xl {
            max-width: none !important;
          }
          .hover\\:bg-slate-50:hover {
            background-color: transparent !important;
          }
          .inline-flex {
            display: inline-flex !important;
          }
          .w-5.h-5 {
            width: 10px !important;
            height: 10px !important;
          }
          svg {
            width: 6px !important;
            height: 6px !important;
          }
          .whitespace-nowrap {
            white-space: normal !important;
          }
        }
      `}</style>
      <div className="">
        <div className="mx-auto">
          <div className="bg-white border-l-4 border-[#4E99AD] shadow-xs rounded-lg mb-3 p-6 no-print">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-lg font-semibold text-slate-800 tracking-tight">{t("emailTemplateList.title")}</h1>
              </div>
              <div className="flex items-center gap-4">
                {actions?.includes("ADD") && (<button
                  onClick={handleAdd}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#4E99AD] font-medium text-sm text-white hover:bg-[#4E99AD] focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:ring-offset-2 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                  {t("emailTemplateList.actions.add")}
                </button>)}
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span>
                    {t("emailTemplateList.lastUpdated")}: {lastUpdated}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="print-only text-center font-bold text-xl mb-4 p-4 bg-white">
            {t("emailTemplateList.title")}
          </div>

          <div className="bg-white shadow-sm rounded-lg border border-slate-200">
            <div className="p-3 border-b border-slate-200 bg-slate-50 no-print">
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-md">
                  <svg
                    className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                  <Input
                    type="text"
                    placeholder={t("emailTemplateList.search.placeholder")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-transparent bg-white"
                  />
                </div>

                <div className="flex items-center gap-1.5 border-l border-slate-300 pl-3">
                  <ExportMenu
                    model="school.communication.email.template"
                    userId={Number(localStorage.getItem("userId")) || 1}
                    fields={["title", "message", "created_date"]}
                    options={["csv", "excel", "pdf", "print"]}
                    tableRef={tableRef}
                    disabled={loading || filtered.length === 0}
                    filters={searchTerm ? [["title", "ilike", searchTerm], ["message", "ilike", searchTerm]] : undefined}
                  />
                </div>

                <div className="text-sm text-slate-600 font-medium border-l border-slate-300 pl-3">
                  {filtered.length}{" "}
                  {filtered.length === 1
                    ? t("emailTemplateList.records.singular")
                    : t("emailTemplateList.records.plural")}
                </div>
              </div>
            </div>

            {actions?.includes("VIEW") && (
              <div ref={tableRef} className="table-print-container">
                <CommonTable
                  columns={getColumns() as unknown as Column<Record<string, unknown>>[]}
                  data={paginatedData as unknown as Record<string, unknown>[]}
                  loading={loading}
                  currentPage={currentPage}
                  pageSize={pageSize}
                  totalItems={filtered.length}
                  onPageChange={handlePageChange}
                  className="w-full"
                  isDashboard={true}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="lg" fullWidth className="no-print">
        <DialogTitle sx={{ m: 0, p: 2, position: "relative" }}>
          {selectedTemplate ? t("emailTemplateList.modal.editTitle") : t("emailTemplateList.modal.addTitle")}
          <IconButton
            aria-label="close"
            onClick={handleCloseDialog}
            sx={{
              position: "absolute",
              right: 8,
              top: 8,
              color: (theme) => theme.palette.grey[500],
              "&:hover": { color: (theme) => theme.palette.grey[700] }
            }}
          >
            <X className="w-4 h-4" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <EmailTemplateCreate
            key={selectedTemplate ? `edit-${selectedTemplate.id}` : "create"}
            onSubmit={handleCreateTemplate}
            template={selectedTemplate || undefined}
            isEditMode={!!selectedTemplate}
          />
        </DialogContent>
      </Dialog>

      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("emailTemplateList.modal.deleteTitle")}
        message={t("emailTemplateList.modal.deleteMessage")}
        confirmLabel={t("emailTemplateList.modal.confirm")}
        cancelLabel={t("emailTemplateList.modal.cancel")}
        type="delete"
      />
    </>
  );
}

export default EmailTemplateList;
