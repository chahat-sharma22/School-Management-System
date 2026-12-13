"use client";
import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { trytonApiCall } from "@/lib/utils";
import { useTranslation } from "react-i18next";

interface Settings {
  studentComment: boolean;
  parentComment: boolean;
}

export default function SettingForm() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<Settings>({
    studentComment: true,
    parentComment: true
  });

  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [settingId, setSettingId] = useState<number | null>(null);

  // Fetch existing settings on mount
  useEffect(() => {
    const fetchSettings = async () => {
      setFetchLoading(true);
      try {
        const payload = {
          id: 301,
          method: "model.school.behaviour.records.setting.search_read",
          params: [[], 0, null, null, ["id", "student_comment_enabled", "parent_comment_enabled"], {}],
          jsonrpc: "2.0"
        };

        const response = await trytonApiCall(payload);

        if (Array.isArray(response) && response.length > 0) {
          const data = response[0];
          setSettingId(data.id ?? null);
          setSettings({
            studentComment: data.student_comment_enabled ?? true,
            parentComment: data.parent_comment_enabled ?? true
          });
        }
      } catch (error) {
        console.error("Failed to fetch settings:", error);
        // Keep default values on error
      } finally {
        setFetchLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleCheckboxChange = (field: keyof Settings) => {
    setSettings((prev) => ({
      ...prev,
      [field]: !prev[field] // Now TypeScript knows field is a valid key
    }));
  };

  const handleSave = async () => {
    setLoading(true);

    if (!settingId) {
      toast.custom((t) => <Toast type="error" message="Setting ID not found. Please refresh the page." onClose={() => toast.dismiss(t.id)} />);
      return;
    }

    const payload = {
      id: 301,
      method: "model.school.behaviour.records.setting.write",
      params: [
        [settingId],
        {
          student_comment_enabled: settings.studentComment,
          parent_comment_enabled: settings.parentComment
        }
      ,{}],
      jsonrpc: "2.0"
    };

    try {
      const response = await trytonApiCall(payload);

      // Write API returns null or true on success, array on error
      if (response === null || response === true || (Array.isArray(response) && response.length > 0)) {
        toast.custom((tItem) => (
          <Toast type="success" message={t("behaviourRecords.settings.toast.saveSuccess")} onClose={() => toast.dismiss(tItem.id)} />
        ));
      } else {
        toast.custom((toastId) => (
          <Toast
            type="error"
            message={t("behaviourRecords.settings.toast.saveFailed")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      }
    } catch (error) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("behaviourRecords.settings.toast.saveFailedNetwork")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) {
    return (
      <div className="bg-gray-50 p-6 min-h-screen">
        <div className="bg-white p-4">
          <h1 className="text-xl font-semibold text-gray-800 mb-6">Setting</h1>
          <div className="text-center py-8 text-gray-400">Loading settings...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 p-6 min-h-screen">
      <div className="bg-white p-4">
        <h1 className="text-xl font-semibold text-gray-800 mb-6">{t("behaviourRecords.settings.pageTitle")}</h1>

        {/* Comment Option Section */}
        <div className="mb-8">
          <div className="flex items-center space-x-50 ml-0">
            <label className="flex items-center space-x-2 cursor-pointer">
              {t("behaviourRecords.settings.commentOption")}
            </label>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                id="studentComment"
                checked={settings.studentComment}
                onChange={() => handleCheckboxChange("studentComment")}
                className="h-4 w-4 text-[#4E99AD] bg-gray-100 border-gray-300 rounded focus:ring-[#4E99AD] focus:ring-2"
              />
              <span className="text-gray-700 text-sm select-none">
                {t("behaviourRecords.settings.studentComment")}
              </span>
            </label>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                id="parentComment"
                checked={settings.parentComment}
                onChange={() => handleCheckboxChange("parentComment")}
                className="h-4 w-4 text-[#4E99AD] bg-gray-100 border-gray-300 rounded focus:ring-[#4E99AD] focus:ring-2"
              />
              <span className="text-gray-700 text-sm select-none">
                {t("behaviourRecords.settings.parentComment")}
              </span>
            </label>
          </div>
        </div>

        {/* Save Button and Version */}
        <div className="flex justify-between items-center">
          <Button
            type="button"
            text={loading ? t("behaviourRecords.settings.saving") : t("behaviourRecords.settings.save")}
            onClick={handleSave}
            disabled={loading}
          />
        </div>
      </div>
    </div>
  );
}
