"use client";

import { useState, useEffect } from "react";
import { X, ArrowLeft, User, Calendar, UserCheck, Download } from "lucide-react";
import { useRouter } from "next/navigation";
import { trytonApiCall } from "@/lib/utils";
import { EmailOutlined } from "@mui/icons-material";
import DeleteConfirmationModal from "@/components/ui/ConfirmModal";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast"; // <-- Added for consistent UX

interface DateObject {
  __class__: string;
  year: number;
  month: number;
  day: number;
}

interface Notice {
  id: number;
  title: string;
  message: string;
  notice_date: DateObject;
  publish_on: DateObject;
  priority: string;
  status: string;
  send_email: boolean;
  send_sms: boolean;
  send_to_students: boolean;
  send_to_admin: boolean;
  send_to_librarian: boolean;
  send_to_parents: boolean;
  send_to_accountant: boolean;
  send_to_teachers: boolean;
  send_to_receptionist: boolean;
  send_to_super_admin: boolean;
  attachment_url: string | null;
  attachment_filename: string | null;
  created_by?: { name: string; id: number };
}

const NoticeBoardList = () => {
  const { t } = useTranslation();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [noticeToDelete, setNoticeToDelete] = useState<number | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const router = useRouter();
  const actions = getModuleActions("Communicate", "Notice Board");

  useEffect(() => {
    const role = localStorage.getItem("productRole");
    setUserRole(role);
    loadNotices();
  }, []);

  const shouldShowPostButton = () => {
    return userRole?.toLowerCase() !== "parent" && userRole?.toLowerCase() !== "student";
  };

  const loadNotices = async () => {
    setLoading(true);
    try {
      const result = await trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.communication.notice.board.search_read",
        params: [
          [],
          0,
          null,
          null,
          [
            "id",
            "title",
            "message",
            "notice_date",
            "publish_on",
            "priority",
            "status",
            "send_email",
            "send_to_students",
            "send_to_admin",
            "send_to_librarian",
            "send_to_parents",
            "send_to_accountant",
            "send_to_teachers",
            "send_to_receptionist",
            "send_to_super_admin",
            "attachment_url",
            "attachment_filename",
            "created_by.name",
          ],
          {},
        ],
      });

      const list = Array.isArray(result)
        ? result.map((item: any) => ({
            ...item,
            created_by: item["created_by."] || { name: "Unknown", id: null },
          }))
        : [];

      const sortedList = list.sort((a, b) => {
        const dateA = new Date(a.publish_on.year, a.publish_on.month - 1, a.publish_on.day);
        const dateB = new Date(b.publish_on.year, b.publish_on.month - 1, b.publish_on.day);
        return dateB.getTime() - dateA.getTime();
      });

      setNotices(sortedList);
    } catch (err: any) {
      console.error("Failed to fetch notices:", err);
      toast.error(t("noticeBoard.alerts.loadFailed"));
      setNotices([]);
    } finally {
      setLoading(false);
    }
  };

  // SECURE DOWNLOAD — Same as DocumentsTable
  const handleDownload = async (attachmentUrl: string | null, filename: string) => {
    if (!attachmentUrl) {
      toast.error(t("noticeBoard.alerts.attachmentUnavailable"));
      return;
    }

    const fileName = filename || `notice-${Date.now()}.pdf`;

    try {
      const apiUrl = `/api/complaints/download?url=${encodeURIComponent(
        attachmentUrl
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
        <div className="flex items-center gap-3 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg shadow-lg">
          <span>{t("noticeBoard.alerts.downloadSuccess")}</span>
          <button onClick={() => toast.dismiss(tItem.id)} className="ml-4 text-green-600 hover:text-green-800">
            ×
          </button>
        </div>
      ));
    } catch (err: any) {
      console.error("Download failed:", err);
      toast.custom((tItem) => (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg shadow-lg">
          <span>{t("noticeBoard.alerts.downloadFailed")}</span>
          <button onClick={() => toast.dismiss(tItem.id)} className="ml-4 text-red-600 hover:text-red-800">
            ×
          </button>
        </div>
      ));
    }
  };

  const openPanel = (notice: Notice) => {
    setSelectedNotice(notice);
    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 50);
  };

  const closePanel = () => {
    setIsAnimating(true);
    setTimeout(() => {
      setSelectedNotice(null);
      setIsAnimating(false);
    }, 300);
  };

  const handleEdit = (noticeId: number) => {
    router.push(`/school-admin/communicate/notice-board/post-notice?id=${noticeId}`);
  };

  const handleDelete = (noticeId: number) => {
    setNoticeToDelete(noticeId);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (noticeToDelete) {
      setLoading(true);
      try {
        await trytonApiCall({
          jsonrpc: "2.0",
          method: "model.school.communication.notice.board.delete",
          params: [[noticeToDelete], {}],
          id: 14,
        });
        setNotices((prev) => prev.filter((notice) => notice.id !== noticeToDelete));
        if (selectedNotice?.id === noticeToDelete) {
          closePanel();
        }
        toast.success(t("noticeBoard.alerts.deleteSuccess"));
      } catch (err: any) {
        console.error("Failed to delete notice:", err);
        toast.error(t("noticeBoard.alerts.deleteFailed"));
      } finally {
        setLoading(false);
      }
    }
    setIsDeleteModalOpen(false);
    setNoticeToDelete(null);
  };

  const handlePostNew = () => {
    router.push("/school-admin/communicate/notice-board/post-notice");
  };

  const getMessageToRoles = (notice: Notice) => {
    const roles = [];
    if (notice.send_to_teachers) roles.push({ name: t("noticeBoard.roles.teacher"), icon: UserCheck });
    if (notice.send_to_librarian) roles.push({ name: t("noticeBoard.roles.librarian"), icon: UserCheck });
    if (notice.send_to_super_admin) roles.push({ name: t("noticeBoard.roles.superAdmin"), icon: UserCheck });
    if (notice.send_to_students) roles.push({ name: t("noticeBoard.roles.student"), icon: UserCheck });
    if (notice.send_to_parents) roles.push({ name: t("noticeBoard.roles.parent"), icon: UserCheck });
    if (notice.send_to_admin) roles.push({ name: t("noticeBoard.roles.admin"), icon: UserCheck });
    if (notice.send_to_accountant) roles.push({ name: t("noticeBoard.roles.accountant"), icon: UserCheck });
    if (notice.send_to_receptionist) roles.push({ name: t("noticeBoard.roles.receptionist"), icon: UserCheck });
    return roles.length > 0 ? roles : [{ name: t("noticeBoard.roles.none"), icon: UserCheck }];
  };

  const formatDate = (dateObj: DateObject) => {
    return `${String(dateObj.month).padStart(2, "0")}/${String(dateObj.day).padStart(2, "0")}/${dateObj.year}`;
  };

  if (loading && notices.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-xl font-semibold text-gray-900">{t("noticeBoard.title")}</h1>
          {shouldShowPostButton() && actions?.includes("ADD") && (
            <button
              className="px-4 py-2 bg-[#4E99AD] hover:bg-[#4E99AD] text-white rounded-lg text-sm font-medium"
              onClick={handlePostNew}
            >
              + {t("noticeBoard.buttons.postNew")}
            </button>
          )}
        </div>
        <div className="flex flex-col items-center justify-center gap-3 py-10">
          <div className="w-8 h-8 border-3 border-[#4E99AD] border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm text-slate-600">{t("noticeBoard.loading")}</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 px-6 py-3">
        <div className="flex justify-between items-center mb-2">
          <h1 className="text-xl font-normal text-gray-900">{t("noticeBoard.title")}</h1>
          {shouldShowPostButton() && actions?.includes("ADD") && (
            <button
              onClick={handlePostNew}
              className="px-4 py-2 bg-[#4E99AD] hover:bg-[#4E99AD] text-white rounded-lg text-sm font-medium"
            >
              + {t("noticeBoard.buttons.postNew")}
            </button>
          )}
        </div>

        {notices.length === 0 ? (
          <div className="text-center py-8 text-gray-500">{t("noticeBoard.noNotices")}</div>
        ) : (
          <div className="space-y-0 divide-y divide-gray-200">
            {notices.map((notice) => (
              <div
                key={notice.id}
                className="relative flex items-center py-3 hover:bg-gray-50 cursor-pointer group"
                onClick={() => openPanel(notice)}
              >
                <EmailOutlined sx={{ fontSize: 22, color: "#4E99AD" }} />
                <span className="text-sm font-medium text-[#4E99AD] truncate flex-1 ml-2">{notice.title}</span>
                <div className="absolute right-2 opacity-0 group-hover:opacity-100 flex items-center space-x-1">
                  {actions?.includes("EDIT") && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEdit(notice.id);
                      }}
                      title={t("noticeBoard.tooltips.edit")}
                    >
                      <RiEdit2Fill className="text-gray-400 hover:text-lime-600 h-6 w-6" />
                    </button>
                  )}
                  {actions?.includes("DELETE") && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(notice.id);
                      }}
                      title={t("noticeBoard.tooltips.delete")}
                    >
                      <RiDeleteBin5Fill className="text-gray-400 hover:text-red-700 h-6 w-6" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detail Side Panel */}
      {selectedNotice && (
        <>
          <div
            className={`fixed inset-0 bg-black/30 z-40 transition-opacity duration-300 ${
              isAnimating ? "opacity-0" : "opacity-100"
            }`}
            onClick={closePanel}
          />
          <div
            className={`fixed top-0 right-0 h-full w-130 bg-white shadow-xl z-50 transform transition-all duration-300 ease-out ${
              isAnimating ? "translate-x-full" : "translate-x-0"
            }`}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
              <div className="flex items-center space-x-3 flex-1 min-w-0">
                <button onClick={closePanel} className="p-1 hover:bg-gray-200 rounded-lg">
                  <ArrowLeft className="h-5 w-5 text-gray-600" />
                </button>
                <h2 className="text-lg font-semibold text-gray-900 truncate">{selectedNotice.title}</h2>
              </div>
              <button onClick={closePanel} className="p-1 hover:bg-gray-200">
                <X className="h-5 w-5 text-gray-600" />
              </button>
            </div>

            <div className="overflow-y-auto h-full pb-20 p-6">
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-900 mb-2">{t("noticeBoard.labels.message")}</h3>
                <p className="text-sm text-gray-700 leading-relaxed text-justify">
                  {selectedNotice.message?.replace(/<[^>]*>/g, "") || ""}
                </p>
              </div>

              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">{t("noticeBoard.labels.details")}</h3>
                <div className="space-y-2">
                  <div className="flex items-center text-sm">
                    <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-gray-600">{t("noticeBoard.labels.publishDate")}:</span>
                    <span className="text-gray-900 ml-2">{formatDate(selectedNotice.publish_on)}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-gray-600">{t("noticeBoard.labels.noticeDate")}:</span>
                    <span className="text-gray-900 ml-2">{formatDate(selectedNotice.notice_date)}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <User className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-gray-600">{t("noticeBoard.labels.createdBy")}:</span>
                    <span className="text-gray-900 ml-2">
                      {selectedNotice.created_by?.name || "Unknown"} ({selectedNotice.created_by?.id || "N/A"})
                    </span>
                  </div>
                  {selectedNotice.attachment_filename && (
                    <div className="flex items-center text-sm">
                      <Download className="h-4 w-4 text-gray-400 mr-2" />
                      <button
                        onClick={() =>
                          handleDownload(
                            selectedNotice.attachment_url,
                            selectedNotice.attachment_filename || `notice-${selectedNotice.id}.pdf`
                          )
                        }
                        className="text-[#4E99AD] hover:text-[#4E99AD] underline text-sm font-medium"
                      >
                        {t("noticeBoard.labels.downloadAttachment")}: {selectedNotice.attachment_filename}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">{t("noticeBoard.labels.messageTo")}</h3>
                <div className="flex flex-wrap gap-2">
                  {getMessageToRoles(selectedNotice).map((role, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-[#4E99AD] rounded-lg text-xs font-medium border border-blue-200"
                    >
                      <role.icon className="h-3 w-3" />
                      {role.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("noticeBoard.deleteModal.title")}
        message={t("noticeBoard.deleteModal.message")}
        confirmLabel={t("noticeBoard.deleteModal.confirm")}
        cancelLabel={t("noticeBoard.deleteModal.cancel")}
        type="delete"
      />
    </>
  );
};

export default NoticeBoardList;