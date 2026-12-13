"use client";

import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { Pencil } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { MdNotificationsActive } from "react-icons/md";
import { fetchNotificationSettings, updateNotificationSettings } from "@/lib/api/system-settings/notification-setting";
import { useTranslation } from "react-i18next";

type NotificationData = Record<string, any>;

export default function NotificationSetting() {
  const { t } = useTranslation();
  const [data, setData] = useState<NotificationData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [editedData, setEditedData] = useState<NotificationData>({});
  const [showSave, setShowSave] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalEvent, setModalEvent] = useState<string | null>(null);
  const [modalHeading, setModalHeading] = useState("");
  const [modalTemplate, setModalTemplate] = useState("");
  const [modalVariables, setModalVariables] = useState<string[]>([]);

  const EVENTS = [
    { keyPrefix: "exam_result", label: "Exam Result", recipients: ["student", "guardian"] },
    { keyPrefix: "behaviour_incident", label: "Behaviour Incident", recipients: ["student", "guardian"] },
    { keyPrefix: "email_pdf_marksheet", label: "Email PDF Marksheet", recipients: ["student", "guardian"] },
    { keyPrefix: "student_apply_leave", label: "Student Apply Leave", recipients: ["guardian", "staff"] },
    { keyPrefix: "staff_login", label: "Staff Login", recipients: ["staff"] },
    { keyPrefix: "student_login", label: "Student Login", recipients: ["student", "guardian"] },
    { keyPrefix: "student_admission", label: "Student Admission", recipients: ["student", "guardian"] },
    { keyPrefix: "fee_submission", label: "Fee Submission", recipients: ["student", "guardian"] },
    { keyPrefix: "student_absent", label: "Student Absent", recipients: ["student", "guardian"] },
    { keyPrefix: "homework", label: "Homework", recipients: ["student", "guardian"] },
    { keyPrefix: "fees_reminder", label: "Fees Reminder", recipients: ["student", "guardian"] },
    { keyPrefix: "forgot_password", label: "Forgot Password", recipients: ["student", "guardian", "staff"] },
    { keyPrefix: "student_present", label: "Student Present", recipients: ["student", "guardian"] },
    { keyPrefix: "homework_evaluation", label: "Homework Evaluation", recipients: ["student", "guardian"] },
    { keyPrefix: "staff_present", label: "Staff Present", recipients: ["staff"] },
    { keyPrefix: "staff_absent", label: "Staff Absent", recipients: ["staff"] }
  ];

  useEffect(() => {
    loadNotificationData();
  }, [t]);

  const loadNotificationData = async () => {
    try {
      setIsLoading(true);
      const tenantId = parseInt(localStorage.getItem("tenantIDs") || "0", 10);
      const res = await fetchNotificationSettings(tenantId);
      const result = res?.[0];

      if (!result) {
        toast.custom((tItem) => (
          <Toast type="error" message={t("notificationSetting.toast.noData")} onClose={() => toast.dismiss(tItem.id)} />
        ));
        return;
      }

      setData(result);
      setEditedData(result);
    } catch (err) {
      console.error(err);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("notificationSetting.toast.fetchError")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckboxChange = (key: string, value: boolean) => {
    setEditedData((prev) => ({ ...prev, [key]: value }));
    setShowSave(true);
  };

  const handleSave = async () => {
    try {
      const id = data?.id;
      const updates: Record<string, any> = {};

      Object.keys(editedData).forEach((key) => {
        if (editedData[key] !== data?.[key]) updates[key] = editedData[key];
      });

      if (Object.keys(updates).length === 0) return;

      await updateNotificationSettings(id, updates);

      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("notificationSetting.toast.updateSuccess")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setData(editedData);
      setShowSave(false);
    } catch (err) {
      console.error(err);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("notificationSetting.toast.updateError")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  const openModal = (eventKey: string) => {
    setModalEvent(eventKey);
    setModalHeading(editedData?.[`${eventKey}_heading`] || "");
    setModalTemplate(editedData?.[`${eventKey}_template`] || "");

    const variablesRaw = editedData?.[`${eventKey}_template_variables`] || "";
    const variables =
      typeof variablesRaw === "string"
        ? variablesRaw
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean)
        : Array.isArray(variablesRaw)
          ? variablesRaw
          : [];

    setModalVariables(variables);
    setModalOpen(true);
  };

  const handleModalSave = async () => {
    try {
      const id = data?.id;
      const updates = {
        [`${modalEvent}_heading`]: modalHeading,
        [`${modalEvent}_template`]: modalTemplate
      };

      await updateNotificationSettings(id, updates);

      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("notificationSetting.toast.templateSuccess")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));

      setEditedData((prev) => ({ ...prev, ...updates }));
      setData((prev) => ({ ...prev, ...updates }));
      setModalOpen(false);
    } catch (err) {
      console.error(err);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("notificationSetting.toast.templateError")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 bg-white rounded-md shadow-md">
        <h2 className="text-lg font-semibold mb-6">{t("notificationSetting.title")}</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-gray-200 text-sm">
            <thead className="bg-gray-100 text-gray-700">
              <tr>
                <th className="border border-gray-200 p-2 text-left w-1/5">{t("notificationSetting.table.event")}</th>
                <th className="border border-gray-200 p-2 text-center w-1/6">
                  {t("notificationSetting.table.destination")}
                </th>
                <th className="border border-gray-200 p-2 text-center w-1/6">
                  {t("notificationSetting.table.recipient")}
                </th>
                <th className="border border-gray-200 p-2 text-left w-2/5">
                  {t("notificationSetting.table.sampleMessage")}
                </th>
              </tr>
            </thead>
            <tbody>
              {EVENTS.map((event) => {
                const emailKey = `${event.keyPrefix}_email`;
                const mobileKey = `${event.keyPrefix}_mobile_app`;
                const templateKey = `${event.keyPrefix}_template`;

                return (
                  <tr key={event.keyPrefix} className="border-b hover:bg-gray-50">
                    <td className="border border-gray-200 p-2 font-medium text-gray-800">{event.label}</td>
                    <td className="border border-gray-200 p-2 text-center">
                      <label className="inline-flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={!!editedData[emailKey]}
                          onChange={(e) => handleCheckboxChange(emailKey, e.target.checked)}
                          className="accent-[#4E99AD]"
                        />
                        <span>{t("notificationSetting.destinations.email")}</span>
                      </label>
                      <br />
                      <label className="inline-flex items-center space-x-2 mt-1">
                        <input
                          type="checkbox"
                          checked={!!editedData[mobileKey]}
                          onChange={(e) => handleCheckboxChange(mobileKey, e.target.checked)}
                          className="accent-[#4E99AD]"
                        />
                        <span>{t("notificationSetting.destinations.mobileApp")}</span>
                      </label>
                    </td>

                    <td className="border border-gray-200 p-2 text-center">
                      <div className="flex flex-col items-start pl-4">
                        {event.recipients.map((r) => (
                          <label key={r} className="inline-flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={!!editedData[`${event.keyPrefix}_${r}`]}
                              onChange={(e) => handleCheckboxChange(`${event.keyPrefix}_${r}`, e.target.checked)}
                              className="accent-[#4E99AD]"
                            />
                            <span className="capitalize">{t(`notificationSetting.recipients.${r}`)}</span>
                          </label>
                        ))}
                      </div>
                    </td>

                    <td className="border border-gray-200 p-2 text-gray-700">
                      <div className="flex items-start justify-between">
                        <p className="text-sm leading-snug break-words">{editedData[templateKey]}</p>
                        <button
                          type="button"
                          className="ml-3 text-gray-500 hover:text-[#4E99AD]"
                          title={t("notificationSetting.editTooltip")}
                          onClick={() => openModal(event.keyPrefix)}
                        >
                          <Pencil size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (!data) return <div className="p-6 text-gray-600">{t("notificationSetting.noData")}</div>;

  return (
    <div className="p-6 bg-white rounded-md shadow-md">
      <h2 className="text-lg font-semibold mb-6">{t("notificationSetting.title")}</h2>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-gray-200 text-sm">
          <thead className="bg-gray-100 text-gray-700">
            <tr>
              <th className="border border-gray-200 p-2 text-left w-1/5">{t("notificationSetting.table.event")}</th>
              <th className="border border-gray-200 p-2 text-center w-1/6">
                {t("notificationSetting.table.destination")}
              </th>
              <th className="border border-gray-200 p-2 text-center w-1/6">
                {t("notificationSetting.table.recipient")}
              </th>
              <th className="border border-gray-200 p-2 text-left w-2/5">
                {t("notificationSetting.table.sampleMessage")}
              </th>
            </tr>
          </thead>
          <tbody>
            {EVENTS.map((event) => {
              const emailKey = `${event.keyPrefix}_email`;
              const mobileKey = `${event.keyPrefix}_mobile_app`;
              const templateKey = `${event.keyPrefix}_template`;

              return (
                <tr key={event.keyPrefix} className="border-b hover:bg-gray-50">
                  <td className="border border-gray-200 p-2 font-medium text-gray-800">{event.label}</td>
                  <td className="border border-gray-200 p-2 text-center">
                    <label className="inline-flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={!!editedData[emailKey]}
                        onChange={(e) => handleCheckboxChange(emailKey, e.target.checked)}
                        className="accent-[#4E99AD]"
                      />
                      <span>{t("notificationSetting.destinations.email")}</span>
                    </label>
                    <br />
                    <label className="inline-flex items-center space-x-2 mt-1">
                      <input
                        type="checkbox"
                        checked={!!editedData[mobileKey]}
                        onChange={(e) => handleCheckboxChange(mobileKey, e.target.checked)}
                        className="accent-[#4E99AD]"
                      />
                      <span>{t("notificationSetting.destinations.mobileApp")}</span>
                    </label>
                  </td>

                  <td className="border border-gray-200 p-2 text-center">
                    <div className="flex flex-col items-start pl-4">
                      {event.recipients.map((r) => (
                        <label key={r} className="inline-flex items-center space-x-2">
                          <input
                            type="checkbox"
                            checked={!!editedData[`${event.keyPrefix}_${r}`]}
                            onChange={(e) => handleCheckboxChange(`${event.keyPrefix}_${r}`, e.target.checked)}
                            className="accent-[#4E99AD]"
                          />
                          <span className="capitalize">{t(`notificationSetting.recipients.${r}`)}</span>
                        </label>
                      ))}
                    </div>
                  </td>

                  <td className="border border-gray-200 p-2 text-gray-700">
                    <div className="flex items-start justify-between">
                      <p className="text-sm leading-snug break-words">{editedData[templateKey]}</p>
                      <button
                        type="button"
                        className="ml-3 text-gray-500 hover:text-[#4E99AD]"
                        title={t("notificationSetting.editTooltip")}
                        onClick={() => openModal(event.keyPrefix)}
                      >
                        <Pencil size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Update Button */}
      <div className="flex justify-end mt-6">
        <button
          onClick={handleSave}
          disabled={!showSave}
          className={`px-5 py-2 rounded-md text-sm shadow transition ${
            showSave ? "bg-[#4E99AD] text-white hover:bg-[#4E99AD]" : "bg-gray-300 text-gray-600 cursor-not-allowed"
          }`}
        >
          {t("notificationSetting.button.update")}
        </button>
      </div>

      {/* Modal */}
      {modalOpen && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={`${t("notificationSetting.modal.titlePrefix")} ${modalEvent?.replaceAll("_", " ")} ${t("notificationSetting.modal.titleSuffix")}`}
          subTitle={t("notificationSetting.modal.subTitle")}
          size="lg"
          icon={<MdNotificationsActive size={26} />}
        >
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-700">{t("notificationSetting.modal.subject")}</label>
              <input
                type="text"
                className="w-full border rounded px-3 py-2 mt-1"
                value={modalHeading}
                onChange={(e) => setModalHeading(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">{t("notificationSetting.modal.message")}</label>
              <textarea
                className="w-full border rounded px-3 py-2 mt-1 h-32"
                value={modalTemplate}
                onChange={(e) => setModalTemplate(e.target.value)}
              />
            </div>

            {modalVariables.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">{t("notificationSetting.modal.variables")}</h4>
                <div className="flex flex-wrap gap-2 text-sm text-gray-700">
                  {modalVariables.map((v) => (
                    <code key={v}>{v}</code>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-4">
              <button onClick={handleModalSave} className="bg-[#4E99AD] text-white px-4 py-2 rounded hover:bg-[#4E99AD]">
                {t("notificationSetting.modal.save")}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
