"use client";

import React, { useEffect, useState, useRef } from "react";
import { FaShareAlt, FaFilePdf } from "react-icons/fa";
import { FormField } from "@/components/forms/FormField";
import CommonTable from "@/components/ui/CommonTable";
import { Input } from "@/components/ui/Input";
import { HiEye, HiTrash } from "react-icons/hi";
import { CgSoftwareDownload } from "react-icons/cg";
import {
  fetchShareList,
  fetchShareListCount,
  deleteSharedContent
} from "@/lib/api/download-center/upload-share-content";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { toast } from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";
import { useTranslation } from "react-i18next";

type TableRow = Record<string, any>;

export default function ContentTypePage(): React.JSX.Element {
  const { t } = useTranslation();
  const [data, setData] = useState<TableRow[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedShare, setSelectedShare] = useState<TableRow | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState<TableRow | null>(null);
  const pageSize = 10;
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [youtubeTitles, setYoutubeTitles] = useState<Record<string, string>>({});
  const tableRef = useRef<HTMLDivElement>(null);

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;

    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }

    if (search) {
      filters.push([
        "AND",
        [
          ["tenant", "=", Number(tenantId)],
          [
            "OR",
            ["title", "ilike", `%${search}%`],
            ["description", "ilike", `%${search}%`],
            ["share_type", "ilike", `%${search}%`]
          ]
        ]
      ]);
    }

    return filters;
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const offset = (currentPage - 1) * pageSize;
      const { result } = await fetchShareList({ offset, limit: pageSize, search });
      const count = await fetchShareListCount(search);

      setData(result);
      setTotalItems(count || 0);
    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      loadData();
    }, 400);
    return () => clearTimeout(delayDebounce);
  }, [search, currentPage, t]);

  const handleDelete = (item: TableRow) => {
    setDeleteItem(item);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteItem) return;

    try {
      setLoading(true);
      await deleteSharedContent(deleteItem.id);

      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("contentSharePage.toast.deleteSuccess")}
          subText={deleteItem.title}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));

      await loadData();
    } catch (err) {
      console.error("Delete failed:", err);
      toast.custom((tItem) => (
        <Toast type="error" message={t("contentSharePage.toast.deleteError")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteItem(null);
    }
  };

  const handleDownload = async (item: any) => {
    const fileName =
      item.attachment_filename || item.video_file_filename || item.thumbnail_filename || `postal_dispatch_${item.id}`;
    const downloadUrl = item.attachment_url || item.video_file_url || item.thumbnail_url;

    if (!downloadUrl) {
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("contentSharePage.toast.noAttachment")}
          subText={fileName || "No direct link provided"}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      return;
    }

    try {
      const apiUrl = `/api/complaints/download?url=${encodeURIComponent(
        downloadUrl
      )}&filename=${encodeURIComponent(fileName)}`;

      const res = await fetch(apiUrl);
      if (!res.ok) throw new Error("Failed to fetch file");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("contentSharePage.toast.downloadSuccess")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("contentSharePage.toast.downloadError")}
          subText={err?.message || "Could not download the file"}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  const formatYouTubeTitle = (title: string): string => {
    const words = title.trim().split(/\s+/);
    if (words.length <= 4) return title;
    return words.slice(0, 4).join(" ") + "....";
  };

  const fetchYouTubeTitle = async (url: string): Promise<string> => {
    try {
      const response = await fetch(`https://www.youtube.com/oembed?url=${url}&format=json`);
      if (!response.ok) throw new Error("Failed to fetch video title");
      const data = await response.json();
      return formatYouTubeTitle(data.title || "YouTube Video");
    } catch (error) {
      console.error("Error fetching YouTube title:", error);
      return "YouTube Video";
    }
  };

  const openModal = async (share: TableRow) => {
    setSelectedShare(share);
    setIsModalOpen(true);

    if (share?.contents?.length > 0) {
      const titles: Record<string, string> = {};
      for (const content of share.contents) {
        if (content.video_url) {
          titles[content.video_url] = await fetchYouTubeTitle(content.video_url);
        }
      }
      setYoutubeTitles(titles);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedShare(null);
    setYoutubeTitles({});
  };

  useEffect(() => {
    loadData();
  }, [currentPage, t]);

  return (
    <>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
              <FaShareAlt size={24} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{t("contentSharePage.table.title")}</h2>
              <p className="text-[12.5px] text-gray-400">{t("contentSharePage.table.subtitle")}</p>
            </div>
          </div>

          {/* Search + Export */}
          <div className="flex items-center gap-3 mt-3 md:mt-0">
            <Input
              placeholder="Search through shared content..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64 h-10 placeholder:italic placeholder:text-gray-400/60 placeholder:font-normal"
            />
            <ExportMenu
              model="school.content.share.recipient"
              userId={Number(localStorage.getItem("userId")) || 1}
              fields={["title", "share_type", "share_date", "valid_upto", "shared_by.name","description"]}
              fileName="content_share_list"
              options={["csv", "excel", "pdf", "print"]}
              tableRef={tableRef}
              filters={buildExportFilters(search)}
              disabled={loading || totalItems === 0}
            />
          </div>
        </div>

        <div ref={tableRef} className="table-print-container">
          <CommonTable
            columns={[
              { header: t("contentSharePage.table.columns.title"), accessor: "title" },
              { header: t("contentSharePage.table.columns.sendTo"), accessor: "share_type" },
              { header: t("contentSharePage.table.columns.shareDate"), accessor: "share_date" },
              { header: t("contentSharePage.table.columns.validUpto"), accessor: "valid_upto" },
              { header: t("contentSharePage.table.columns.sharedBy"), accessor: "shared_by" },
              {
                header: t("contentSharePage.table.columns.description"),
                accessor: "description",
                cell: (value: unknown) => {
                  const text = String(value ?? "");
                  return text.length > 20 ? `${text.substring(0, 20)}...` : text;
                }
              },
              {
                header: t("contentSharePage.table.columns.action"),
                accessor: "id",
                cell: (_value: unknown, row: TableRow) => (
                  <div className="flex gap-2">
                    <button
                      className="text-gray-500 hover:text-[#4E99AD]"
                      onClick={() => openModal(row)}
                      title={t("contentSharePage.table.actionTitles.view")}
                    >
                      <HiEye size={20} />
                    </button>
                    <button
                      className="text-red-500 hover:text-red-700"
                      onClick={() => handleDelete(row)}
                      title={t("contentSharePage.table.actionTitles.delete")}
                    >
                      <HiTrash size={20} />
                    </button>
                  </div>
                )
              }
            ]}
            data={data}
            loading={loading}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={(page) => setCurrentPage(page)}
          />
        </div>
      </div>

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("contentSharePage.deleteModal.title")}
        message={t("contentSharePage.deleteModal.message", { title: deleteItem?.title || "" })}
        confirmLabel={t("contentSharePage.deleteModal.confirm")}
        cancelLabel={t("contentSharePage.deleteModal.cancel")}
        type="delete"
      />

      {isModalOpen && selectedShare && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="flex flex-col gap-4 bg-white rounded-lg w-full max-w-4xl max-h-[78vh] overflow-hidden">
            <h3 className="text-lg border-b border-gray-300 font-semibold py-2 px-6">
              {t("contentSharePage.modal.viewTitle")}
            </h3>

            <div className="flex gap-2 justify-between px-6 overflow-y-auto">
              <div className="space-y-2 w-full">
                <div className="mb-4">
                  <span className="text-l font-bold text-gray-800">{selectedShare.title}</span>
                </div>
                <div>
                  <span className="text-m font-semibold text-gray-700">{t("contentSharePage.modal.sharedDate")}</span>{" "}
                  <span className="text-m text-gray-700">{selectedShare.share_date}</span>
                  <span className="ml-12 text-m font-semibold text-gray-700">
                    {t("contentSharePage.modal.validUpto")}
                  </span>{" "}
                  <span className="text-m text-gray-700">{selectedShare.valid_upto}</span>
                </div>
                <div className="mt-2">
                  <span className="text-m font-semibold text-gray-700">{t("contentSharePage.modal.sharedBy")}</span>{" "}
                  <span className="text-m text-gray-700">{selectedShare.shared_by || "-"}</span>
                  <span className="ml-12 text-m font-semibold text-gray-700">
                    {t("contentSharePage.modal.sendTo")}
                  </span>{" "}
                  <span className="text-m text-gray-700">{selectedShare.share_type}</span>
                </div>
                <div className="mt-2">
                  <span className="text-m font-semibold text-gray-700">{t("contentSharePage.modal.description")}</span>{" "}
                  <span className="text-m text-gray-700">{selectedShare.description}</span>
                </div>

                {selectedShare.contents.length > 0 && (
                  <div className="mt-4">
                    <span className="font-medium">{t("contentSharePage.modal.attachments")}</span>
                    <div className="mt-4 max-h-64 overflow-y-auto space-y-3 pr-2">
                      {selectedShare.contents.map((content: any) => (
                        <div
                          key={content.id}
                          className="border border-gray-300 rounded-md p-3 flex items-center gap-3 hover:bg-gray-50"
                        >
                          {content.thumbnail_url && (
                            <img
                              src={content.thumbnail_url}
                              alt={content.thumbnail_filename}
                              className="w-10 h-10 object-cover rounded"
                            />
                          )}

                          <div className="flex items-center gap-3 flex-1">
                            {content.video_url && (
                              <div className="flex items-center gap-2">
                                <a
                                  href={content.video_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#4E99AD] hover:underline truncate"
                                >
                                  {youtubeTitles[content.video_url] || "Loading..."}
                                </a>
                                <button
                                  onClick={() => handleDownload(content)}
                                  className="p-1 text-gray-400 hover:text-gray-600"
                                  title={t("contentSharePage.table.actionTitles.delete")}
                                >
                                  <CgSoftwareDownload size={18} color="black" />
                                </button>
                              </div>
                            )}

                            {content.video_file_url && (
                              <div className="flex items-center gap-2">
                                <a
                                  href={content.video_file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#4E99AD]"
                                >
                                  {content.video_file_filename}
                                </a>
                                <button
                                  onClick={() => handleDownload(content)}
                                  className="p-1 text-gray-400 hover:text-gray-600"
                                  title={t("contentSharePage.table.actionTitles.delete")}
                                >
                                  <CgSoftwareDownload size={18} color="black" />
                                </button>
                              </div>
                            )}

                            {content.attachment_url && (
                              <div className="flex items-center gap-2 flex-1">
                                <FaFilePdf size={22} className="text-red-500" />
                                <a
                                  href={content.attachment_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#4E99AD]"
                                >
                                  {content.attachment_filename}
                                </a>
                                <button
                                  onClick={() => handleDownload(content)}
                                  className="p-1 text-gray-400 hover:text-gray-600"
                                  title={t("contentSharePage.table.actionTitles.delete")}
                                >
                                  <CgSoftwareDownload size={18} color="black" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="min-w-[300px] flex flex-col gap-2">
                <h3 className="text-lg font-semibold">{t("contentSharePage.modal.sharedGroups")}</h3>
                <div className="flex flex-col overflow-y-auto max-h-64">
                  {selectedShare.share_type === "group" && selectedShare.group_roles.length > 0 && (
                    <div className="space-y-1 flex flex-col gap-1">
                      {selectedShare.group_roles.map((role: string, index: number) => (
                        <span key={index} className="border-b border-gray-200 hover:bg-gray-200 px-2">
                          {role.charAt(0).toUpperCase() + role.slice(1)}
                        </span>
                      ))}
                    </div>
                  )}

                  {selectedShare.share_type === "class" && selectedShare.class_sections.length > 0 && (
                    <div className="space-y-1 flex flex-col gap-1">
                      {selectedShare.class_sections.map((section: any, index: number) => (
                        <span key={index} className="border-b border-gray-200 hover:bg-gray-200 px-2">
                          {section.class_name} ({section.section_name})
                        </span>
                      ))}
                    </div>
                  )}

                  {selectedShare.share_type === "individual" && selectedShare.individual_recipients.length > 0 && (
                    <div className="space-y-1 flex flex-col gap-1">
                      {selectedShare.individual_recipients.map((recipients: any, index: number) => (
                        <span key={index} className="border-b border-gray-200 hover:bg-gray-200 px-2">
                          {recipients.user_name}{" "}
                          {recipients.recipient_reference ? ` (${recipients.recipient_reference})` : ""} (
                          {recipients.role})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="col-span-3 flex justify-end px-6 pb-4">
              <button onClick={closeModal} className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300">
                {t("contentSharePage.modal.closeButton")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
