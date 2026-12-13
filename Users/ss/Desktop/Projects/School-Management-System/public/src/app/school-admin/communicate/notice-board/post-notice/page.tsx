"use client";
import React, { useState, useEffect } from "react";
import PresentationEditor from "@/components/ui/Editor";
import Stack from "@/components/ui/Stack";
import { Input } from "@/components/ui/Input";
import { Checkbox } from "@mui/material";
import Button from "@/components/ui/Button";
import { FormField } from "@/components/forms/FormField";
import toast from "react-hot-toast";
import { trytonApiCall } from "@/lib/utils";
import { useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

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
}

const NoticeBoard: React.FC = () => {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  const [noticeDate, setNoticeDate] = useState("");
  const [publishOn, setPublishOn] = useState("");
  const [message, setMessage] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [existingAttachment, setExistingAttachment] = useState<{
    attachment_url: string | null;
    attachment_filename: string | null;
  }>({ attachment_url: null, attachment_filename: null });
  const [loading, setLoading] = useState(false);
  const [recipients, setRecipients] = useState({
    student: false,
    parent: false,
    admin: true,
    teacher: false,
    accountant: false,
    librarian: false,
    receptionist: false,
    superAdmin: false
  });
  const [methods, setMethods] = useState({
    email: false,
    sms: false
  });
  const [isEditMode, setIsEditMode] = useState(false);
  const [noticeId, setNoticeId] = useState<number | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  const formatDateForInput = (dateObj: DateObject) => {
    return `${dateObj.year}-${String(dateObj.month).padStart(2, "0")}-${String(dateObj.day).padStart(2, "0")}`;
  };

  useEffect(() => {
    const id = searchParams.get("id");
    if (id) {
      setIsEditMode(true);
      setNoticeId(parseInt(id));
      fetchNotice(parseInt(id));
    }
  }, [searchParams]);

  const fetchNotice = async (id: number) => {
    setLoading(true);
    try {
      const result = await trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.communication.notice.board.search_read",
        params: [
          [["id", "=", id]],
          0,
          1,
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
            "attachment_filename"
          ],
          {}
        ]
      });
      if (Array.isArray(result) && result.length > 0) {
        const notice: Notice = result[0];
        setTitle(notice.title);
        setMessage(notice.message);
        setNoticeDate(formatDateForInput(notice.notice_date));
        setPublishOn(formatDateForInput(notice.publish_on));
        setRecipients({
          student: notice.send_to_students || false,
          parent: notice.send_to_parents || false,
          admin: notice.send_to_admin || false,
          teacher: notice.send_to_teachers || false,
          accountant: notice.send_to_accountant || false,
          librarian: notice.send_to_librarian || false,
          receptionist: notice.send_to_receptionist || false,
          superAdmin: notice.send_to_super_admin || false
        });
        setMethods({
          email: notice.send_email || false,
          sms: notice.send_sms || false
        });
        setExistingAttachment({
          attachment_url: notice.attachment_url,
          attachment_filename: notice.attachment_filename
        });
      } else {
        toast.error(t("noticeBoard.toast.notFound"));
        router.push("/school-admin/communicate/notice-board");
      }
    } catch (err: any) {
      toast.error(t("noticeBoard.toast.fetchError", { msg: err?.message || "" }));
      router.push("/school-admin/communicate/notice-board");
    } finally {
      setLoading(false);
    }
  };

  const handleAttachmentChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setAttachment(event.target.files[0]);
    }
  };

  const handleRemove = () => {
    if (attachment) {
      setAttachment(null);
    } else if (existingAttachment.attachment_filename) {
      setExistingAttachment({ attachment_url: null, attachment_filename: null });
    }
  };

  const handleRecipientChange = (id: string) => {
    setRecipients((prev) => ({
      ...prev,
      [id]: !prev[id as keyof typeof prev]
    }));
  };

  const handleMethodChange = (id: string) => {
    setMethods((prev) => ({
      ...prev,
      [id]: !prev[id as keyof typeof prev]
    }));
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        const base64 = result.split(",")[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async () => {
    if (!title || !message || !noticeDate || !publishOn) {
      toast.error(t("noticeBoard.toast.required"));
      return;
    }

    setLoading(true);
    try {
      let payload;
      if (isEditMode) {
        const writeData: any = {
          title,
          message,
          notice_date: noticeDate,
          publish_on: publishOn,
          priority: "normal",
          status: "published",
          target_all_classes: true,
          send_to_students: recipients.student,
          send_to_parents: recipients.parent,
          send_to_admin: recipients.admin,
          send_to_teachers: recipients.teacher,
          send_to_accountant: recipients.accountant,
          send_to_librarian: recipients.librarian,
          send_to_receptionist: recipients.receptionist,
          send_to_super_admin: recipients.superAdmin,
          send_email: methods.email
        };

        if (attachment) {
          writeData.document_upload = await fileToBase64(attachment);
          writeData.document_filename = attachment.name;
        }

        payload = {
          jsonrpc: "2.0",
          method: "model.school.communication.notice.board.write",
          params: [[noticeId], writeData, {}],
          id: 11
        };
      } else {
        const createRecord: any = {
          title,
          message,
          notice_date: noticeDate,
          publish_on: publishOn,
          send_to_students: recipients.student,
          send_to_parents: recipients.parent,
          send_to_admin: recipients.admin,
          send_to_teachers: recipients.teacher,
          send_to_accountant: recipients.accountant,
          send_to_librarian: recipients.librarian,
          send_to_receptionist: recipients.receptionist,
          send_to_super_admin: recipients.superAdmin,
          send_email: methods.email
        };

        if (attachment) {
          createRecord.document_upload = await fileToBase64(attachment);
          createRecord.document_filename = attachment.name;
        }

        payload = {
          jsonrpc: "2.0",
          method: "model.school.communication.notice.board.create",
          params: [[createRecord], {}]
        };
      }

      await trytonApiCall(payload);
      toast.success(isEditMode ? t("noticeBoard.toast.updateSuccess") : t("noticeBoard.toast.createSuccess"));
      router.push("/school-admin/communicate/notice-board");
    } catch (err: any) {
      // toast.error(`Failed to ${isEditMode ? "update" : "create"} notice: ${err?.message || ""}`);
    } finally {
      setLoading(false);
    }
  };

  const currentAttachmentName = attachment ? attachment.name : existingAttachment.attachment_filename;

  return (
    <Stack gap={4} className="bg-white border border-gray-100 rounded-sm shadow-sm mx-auto py-2 px-2 sm:px-4 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-gray-900">
          {isEditMode ? t("noticeBoard.title.edit") : t("noticeBoard.title")}
        </h2>
      </div>
      {loading && <div className="text-center py-8 text-gray-500">{t("noticeBoard.loading")}</div>}
      {!loading && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          className="space-y-4"
        >
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 space-y-4">
              <div className="">
                <FormField label={t("noticeBoard.labels.title")} required>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={t("noticeBoard.labels.title")}
                    required
                    className="w-full"
                  />
                </FormField>
                <div className="flex flex-col sm:flex-row gap-4">
                  <FormField label={t("noticeBoard.labels.noticeDate")} required className="flex-1">
                    <Input
                      type="date"
                      value={noticeDate}
                      onChange={(e) => setNoticeDate(e.target.value)}
                      required
                      className="w-full"
                    />
                  </FormField>
                  <FormField label={t("noticeBoard.labels.publishOn")} required className="flex-1">
                    <Input
                      type="date"
                      value={publishOn}
                      onChange={(e) => setPublishOn(e.target.value)}
                      required
                      className="w-full"
                    />
                  </FormField>
                </div>
              </div>
              <FormField label={t("noticeBoard.labels.attachment")}>
                <div className="w-full">
                  <div className="relative flex flex-col items-center justify-center w-full px-6 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-[#4E99AD] bg-gray-50">
                    <input
                      type="file"
                      onChange={handleAttachmentChange}
                      disabled={loading}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="text-center">
                      <p className="mt-1 text-sm text-gray-600">
                        <span className="font-medium text-[#4E99AD]">{t("noticeBoard.labels.uploadPrompt")}</span>
                      </p>
                      <p className="text-xs text-gray-500">{t("noticeBoard.labels.fileType")}</p>
                    </div>
                  </div>
                  {currentAttachmentName && (
                    <div className="flex items-center justify-between mt-2 p-2 border rounded bg-gray-100">
                      <span className="text-sm text-gray-700 truncate flex-1 min-w-0">{currentAttachmentName}</span>
                      <button
                        type="button"
                        onClick={handleRemove}
                        className="ml-2 text-red-500 hover:text-red-700 whitespace-nowrap"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </FormField>
              <FormField label={t("noticeBoard.labels.message")} required>
                <PresentationEditor
                  value={message}
                  onChange={setMessage}
                  placeholder={t("noticeBoard.labels.messagePlaceholder")}
                  height={200}
                  disabled={loading}
                />
              </FormField>
            </div>
            <div className="w-full lg:w-80 space-y-4">
              <div className="w-full lg:w-80 space-y-4">
                <div className="space-y-4 bg-gray-100 rounded-sm shadow-sm p-2 sm:p-4">
                  <div className="flex-1">
                    <h3 className="text-sm font-medium mb-2">{t("noticeBoard.sidebar.messageTo")}</h3>
                    <div className="text-sm">
                      {[
                        { id: "student", label: "Student" },
                        { id: "parent", label: "Parent" },
                        { id: "admin", label: "Admin" },
                        { id: "teacher", label: "Teacher" },
                        { id: "accountant", label: "Accountant" },
                        { id: "librarian", label: "Librarian" },
                        { id: "receptionist", label: "Receptionist" },
                        { id: "superAdmin", label: "Super Admin" }
                      ].map(({ id, label }) => (
                        <div key={id} className="flex items-center">
                          <Checkbox
                            id={id}
                            checked={recipients[id as keyof typeof recipients]}
                            onChange={() => handleRecipientChange(id)}
                            size="small"
                            disabled={loading}
                          />
                          <label htmlFor={id} className="ml-2 text-sm cursor-pointer">
                            {label}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-medium mb-2">{t("noticeBoard.sidebar.sendBy")}</h3>
                    <div className="space-y-2 text-sm">
                      {[
                        { id: "email", label: "Email" }
                        // { id: "sms", label: "SMS" },
                      ].map(({ id, label }) => (
                        <div key={id} className="flex items-center py-1">
                          <Checkbox
                            id={id}
                            checked={methods[id as keyof typeof methods]}
                            onChange={() => handleMethodChange(id)}
                            size="small"
                            disabled={loading}
                          />
                          <label htmlFor={id} className="ml-2 text-sm cursor-pointer">
                            {label}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="flex justify-end pt-4 border-t border-gray-200">
            <Button
              type="submit"
              className="w-full sm:w-auto px-4 py-2 text-sm bg-[#4E99AD] hover:bg-[#4E99AD] cursor-pointer"
              disabled={loading}
            >
              {t("noticeBoard.buttons.send")}
            </Button>
          </div>
        </form>
      )}
    </Stack>
  );
};

export default NoticeBoard;
