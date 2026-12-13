"use client";

import React, { useMemo, useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import DeleteConfirmationModal from "@/components/ui/ConfirmModal";
import { RiDeleteBin5Fill, RiEdit2Fill } from "react-icons/ri";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { useTranslation } from "react-i18next";
import ExportMenu from "@/components/ui/ExportMenu";

type LogEntry = {
  id: number;
  title: string;
  description: string;
  date: string;
  email: boolean;
  group: boolean;
  individual: boolean;
  class: boolean;
};

export default function ScheduleEmailSMSLog() {
  const { t } = useTranslation();
  const router = useRouter();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [noticeToDelete, setNoticeToDelete] = useState<number | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${BASE_URL}/api/communication/scheduled-email?tenant_id=${localStorage.getItem("tenantIDs")}`
      );
      if (!response.ok) {
        throw new Error(t("scheduledEmailLog.errors.fetchFailed"));
      }
      const data = await response.json();
      const mappedLogs = (data.scheduled_emails || [])
        .map((log: any) => {
          const recipientType = log.recipient_type?.toLowerCase().trim() || "";
          const isGroup = recipientType === "group" || recipientType === "bulk";
          const isIndividual = recipientType === "individual";
          const isClass = recipientType === "class";
          const date = new Date(log.schedule_date);
          const formattedDate =
            date.toLocaleDateString("en-US", {
              month: "2-digit",
              day: "2-digit",
              year: "numeric"
            }) +
            " " +
            date
              .toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true
              })
              .toLowerCase();
          return {
            id: log.id,
            title: log.title || t("scheduledEmailLog.na"),
            description: log.message
              .replace(/<[^>]*>/g, "")
              .replace(/&nbsp;/g, " ")
              .replace(/\s+/g, " ")
              .trim(),
            date: formattedDate,
            email: log.email_enabled || false,
            group: isGroup,
            individual: isIndividual,
            class: isClass
          };
        })
        .sort((a: any, b: any) => {
          const dateA = new Date(a.date);
          const dateB = new Date(b.date);
          return dateB.getTime() - dateA.getTime();
        });
      setLogs(mappedLogs);
    } catch (error: any) {
      console.error("Error fetching logs:", error);
      setLogs([]);
      toast.error(error.message || t("scheduledEmailLog.errors.fetchFailed"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [t]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter((l) => l.title.toLowerCase().includes(q) || l.description.toLowerCase().includes(q));
  }, [logs, search]);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filtered.slice(startIndex, endIndex);
  }, [filtered, currentPage, pageSize]);

  const actions = getModuleActions("Communicate", "Schedule Email Log");

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleDelete = (id: number) => {
    setNoticeToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (noticeToDelete) {
      setLoading(true);
      try {
        const response = await fetch(
          `${BASE_URL}/api/communication/cancel-scheduled-email/${noticeToDelete}?tenant_id=${localStorage.getItem("tenantIDs")}`,
          { method: "POST" }
        );
        if (!response.ok) {
          throw new Error(t("scheduledEmailLog.errors.cancelFailed"));
        }
        toast.success(t("scheduledEmailLog.actions.cancelSuccess"));
        await fetchLogs();
      } catch (error: any) {
        console.error("Error cancelling log:", error);
        toast.error(error.message || t("scheduledEmailLog.errors.cancelFailed"));
      } finally {
        setLoading(false);
      }
    }
    setIsDeleteModalOpen(false);
    setNoticeToDelete(null);
  };

  const getColumns = (): Column<LogEntry>[] => {
    return [
      {
        header: t("scheduledEmailLog.columns.title"),
        accessor: "title",
        cell: (value) => <div className="font-medium text-slate-800 text-sm leading-relaxed">{String(value || "")}</div>
      },
      {
        header: t("scheduledEmailLog.columns.message"),
        accessor: "description",
        cell: (value) => {
          const desc = String(value || "");
          return (
            <div className="text-slate-700 text-justify text-sm leading-relaxed max-w-2xl">
              {desc.length > 200 ? desc.substring(0, 600) + "..." : desc}
            </div>
          );
        }
      },
      {
        header: t("scheduledEmailLog.columns.date"),
        accessor: "date",
        cell: (value) => <div className="text-slate-700 text-sm font-medium">{String(value || "")}</div>
      },
      {
        header: t("scheduledEmailLog.columns.email"),
        accessor: "email",
        cell: (value) => {
          const isEmail = Boolean(value);
          return (
            <div className="flex justify-start print-yes-no" data-value={isEmail ? "Yes" : "No"}>
              {isEmail ? (
                <span className="inline-flex items-center justify-center w-5 h-5 bg-slate-100 rounded">
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              ) : (
                <span className="inline-flex items-center justify-center w-5 h-5 bg-slate-100 rounded">
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              )}
            </div>
          );
        }
      },
      {
        header: t("scheduledEmailLog.columns.group"),
        accessor: "group",
        cell: (value) => {
          const isGroup = Boolean(value);
          return (
            <div className="flex justify-start print-yes-no" data-value={isGroup ? "Yes" : "No"}>
              {isGroup ? (
                <span className="inline-flex items-center justify-center w-5 h-5 bg-slate-100 rounded">
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              ) : (
                <span className="inline-flex items-center justify-center w-5 h-5 bg-slate-100 rounded">
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              )}
            </div>
          );
        }
      },
      {
        header: t("scheduledEmailLog.columns.individual"),
        accessor: "individual",
        cell: (value) => {
          const isIndividual = Boolean(value);
          return (
            <div className="flex justify-start print-yes-no" data-value={isIndividual ? "Yes" : "No"}>
              {isIndividual ? (
                <span className="inline-flex items-center justify-center w-5 h-5 bg-slate-100 rounded">
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              ) : (
                <span className="inline-flex items-center justify-center w-5 h-5 bg-slate-100 rounded">
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              )}
            </div>
          );
        }
      },
      {
        header: t("scheduledEmailLog.columns.class"),
        accessor: "class",
        cell: (value) => {
          const isClass = Boolean(value);
          return (
            <div className="flex justify-start print-yes-no" data-value={isClass ? "Yes" : "No"}>
              {isClass ? (
                <span className="inline-flex items-center justify-center w-5 h-5 bg-slate-100 rounded">
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              ) : (
                <span className="inline-flex items-center justify-center w-5 h-5 bg-slate-100 rounded">
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              )}
            </div>
          );
        }
      },
      {
        header: t("scheduledEmailLog.columns.action"),
        accessor: "id",
        cell: (id, row) => {
          const logId = typeof id === "number" ? id : (row as LogEntry).id;
          return (
            <div className="flex justify-start space-x-1">
              {actions?.includes("EDIT") && (
                <button
                  onClick={() => router.push(`/school-admin/communicate/send-email?mode=edit&id=${logId}`)}
                  className="text-slate-400 hover:text-slate-400 cursor-pointer"
                  title={t("scheduledEmailLog.actions.edit")}
                >
                  <RiEdit2Fill className="text-gray-400 hover:text-lime-600 h-6 w-6" />
                </button>
              )}
              {actions?.includes("DELETE") && (
                <button
                  onClick={() => handleDelete(logId)}
                  className="text-slate-400 hover:text-slate-400 cursor-pointer"
                  title={t("scheduledEmailLog.actions.cancel")}
                >
                  <RiDeleteBin5Fill className="text-gray-400 hover:text-red-700 h-6 w-6" />
                </button>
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
            background-color: rgb(50, 45, 139) !important;
            color: #ffffff !important;
            font-weight: bold !important;
            text-align: left !important;
          }
          .printable-table th.text-center {
            text-align: center !important;
          }
          .printable-table tbody tr:nth-child(even) {
            background-color: #f8f8f8 !important;
          }
          .title-col {
            width: 17% !important;
          }
          .description-col {
            width: 34% !important;
          }
          .date-col {
            width: 14% !important;
          }
          .type-col {
            width: 8.5% !important;
          }
          .action-col {
            width: 8.5% !important;
          }
          .print-yes-no {
            display: block !important;
            text-align: center !important;
          }
          .print-yes-no span {
            display: none !important;
          }
          .print-yes-no::after {
            content: attr(data-value) !important;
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
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto">
          <div className="bg-white border-l-4 border-[#4E99AD] shadow-xs rounded-lg mb-3 p-6 no-print">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-lg font-semibold text-slate-800 tracking-tight">{t("scheduledEmailLog.title")}</h1>
              </div>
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
                  {t("scheduledEmailLog.lastUpdated")}: {new Date().toLocaleTimeString()}
                </span>
              </div>
            </div>
          </div>

          <div className="print-only text-center font-bold text-xl mb-4 p-4 bg-white">
            {t("scheduledEmailLog.title")}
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
                  <input
                    type="text"
                    placeholder={t("scheduledEmailLog.search.placeholder")}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-transparent bg-white"
                    aria-label="Search logs"
                  />
                </div>

                <div className="flex items-center gap-1.5 border-l border-slate-300 pl-3">
                  <ExportMenu
                    model="school.communication.scheduled.email"
                    userId={Number(localStorage.getItem("userId")) || 1}
                    fields={["title", "message", "schedule_date", "recipient_type", "email_enabled"]}
                    options={["csv", "excel", "pdf", "print"]}
                    tableRef={tableRef}
                    disabled={loading || filtered.length === 0}
                    filters={search ? [["title", "ilike", search], ["message", "ilike", search]] : undefined}
                  />
                </div>

                <div className="text-sm text-slate-600 font-medium border-l border-slate-300 pl-3">
                  {filtered.length}{" "}
                  {filtered.length === 1
                    ? t("scheduledEmailLog.records.singular")
                    : t("scheduledEmailLog.records.plural")}
                </div>
              </div>
            </div>
            {actions?.includes("VIEW") && (
              <div ref={tableRef} className="table-print-container">
                <CommonTable
                  columns={getColumns()}
                  data={paginatedData}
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

      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("scheduledEmailLog.modal.title")}
        message={t("scheduledEmailLog.modal.message")}
        confirmLabel={t("scheduledEmailLog.modal.confirm")}
        cancelLabel={t("scheduledEmailLog.modal.cancel")}
        type="delete"
      />
    </>
  );
}
