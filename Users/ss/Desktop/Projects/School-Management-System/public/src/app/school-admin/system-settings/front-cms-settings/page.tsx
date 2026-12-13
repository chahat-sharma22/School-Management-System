"use client";

import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import FormInput from "@/shared/core/FormInput";
import { Input } from "@/components/ui/Input";
import {
  fetchFrontCmsSettings,
  createFrontCmsSettings,
  updateFrontCmsSettings
} from "@/lib/api/system-settings/front-cms-settings";
import { useTranslation } from "react-i18next";

type CmsData = {
  front_cms_enabled: boolean;
  sidebar_enabled: boolean;
  language_rtl_enabled: boolean;
  sidebar_news: boolean;
  sidebar_complain: boolean;
  language: string;
  footer_text: string;
  cookie_consent: string;
  google_analytics: string;
  youtube_url: string;
  google_plus_url: string;
  linkedin_url: string;
  instagram_url: string;
  pinterest_url: string;
  logo_url: string | null;
  logo_upload_filename?: string;
  favicon_url: string | null;
  favicon_upload_filename?: string;
};

const defaultCmsData = (): CmsData => ({
  front_cms_enabled: false,
  sidebar_enabled: false,
  language_rtl_enabled: false,
  sidebar_news: false,
  sidebar_complain: false,
  language: "English",
  footer_text: "",
  cookie_consent: "",
  google_analytics: "",
  youtube_url: "",
  google_plus_url: "",
  linkedin_url: "",
  instagram_url: "",
  pinterest_url: "",
  logo_url: null,
  logo_upload_filename: "",
  favicon_url: null,
  favicon_upload_filename: ""
});

const Toggle = ({ checked, onChange }: { checked: boolean; onChange: (val: boolean) => void }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={`w-12 h-6 rounded-full relative transition-colors duration-300 ${
      checked ? "bg-[#4E99AD]" : "bg-gray-300"
    }`}
  >
    <span
      className={`absolute left-1 top-1 w-4 h-4 rounded-full bg-white transition-transform duration-300 ${
        checked ? "translate-x-6" : ""
      }`}
    />
  </button>
);

export default function FrontCmsSettings() {
  const { t } = useTranslation();
  const [data, setData] = useState<CmsData>(defaultCmsData());
  const [originalData, setOriginalData] = useState<CmsData>(defaultCmsData());
  const [recordId, setRecordId] = useState<number | null>(null);
  const [isCreateMode, setIsCreateMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isChanged, setIsChanged] = useState(false);
  const [uploads, setUploads] = useState<{
    logo_upload?: string | null;
    favicon_upload?: string | null;
  }>({});

  useEffect(() => {
    fetchSettings();
  }, [t]);

  useEffect(() => {
    const changed =
      JSON.stringify(data) !== JSON.stringify(originalData) ||
      uploads.logo_upload !== undefined ||
      uploads.favicon_upload !== undefined;
    setIsChanged(changed);
  }, [data, originalData, uploads]);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const res = await fetchFrontCmsSettings();
      const result = Array.isArray(res) ? res : [];

      if (result.length === 0) {
        setIsCreateMode(true);
        setData(defaultCmsData());
        setOriginalData(defaultCmsData());
      } else {
        const rec = result[0];
        const mapped: CmsData = {
          front_cms_enabled: !!rec.front_cms_enabled,
          sidebar_enabled: !!rec.sidebar_enabled,
          language_rtl_enabled: !!rec.language_rtl_enabled,
          sidebar_news: !!rec.sidebar_news,
          sidebar_complain: !!rec.sidebar_complain,
          language: rec.language || "English",
          footer_text: rec.footer_text || "",
          cookie_consent: rec.cookie_consent || "",
          google_analytics: rec.google_analytics || "",
          youtube_url: rec.youtube_url || "",
          google_plus_url: rec.google_plus_url || "",
          linkedin_url: rec.linkedin_url || "",
          instagram_url: rec.instagram_url || "",
          pinterest_url: rec.pinterest_url || "",
          logo_url: rec.logo_url || null,
          logo_upload_filename: rec.logo_upload_filename || "",
          favicon_url: rec.favicon_url || null,
          favicon_upload_filename: rec.favicon_upload_filename || ""
        };
        setData(mapped);
        setOriginalData(mapped);
        setRecordId(rec.id ?? null);
        setIsCreateMode(false);
      }
    } catch {
      toast.custom((tItem) => (
        <Toast type="error" message={t("frontCmsSettings.toast.fetchError")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (key: keyof CmsData, value: any) => {
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, keyPrefix: "logo" | "favicon") => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setUploads((p) => ({ ...p, [`${keyPrefix}_upload`]: base64 }));
      setData((p) => ({
        ...p,
        [`${keyPrefix}_upload_filename`]: file.name,
        [`${keyPrefix}_url`]: base64
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveFile = (keyPrefix: "logo" | "favicon") => {
    setUploads((p) => ({ ...p, [`${keyPrefix}_upload`]: null }));
    setData((p) => ({
      ...p,
      [`${keyPrefix}_url`]: null,
      [`${keyPrefix}_upload_filename`]: ""
    }));
  };

  const buildCreatePayload = () => ({
    ...data,
    logo_upload: uploads.logo_upload ?? null,
    favicon_upload: uploads.favicon_upload ?? null
  });

  const buildUpdatePayload = () => {
    const diff: Partial<CmsData> & {
      logo_upload?: string | null;
      favicon_upload?: string | null;
    } = {};
    for (const k in data) {
      if ((data as any)[k] !== (originalData as any)[k]) diff[k as keyof CmsData] = (data as any)[k];
    }
    if ("logo_upload" in uploads) diff.logo_upload = uploads.logo_upload;
    if ("favicon_upload" in uploads) diff.favicon_upload = uploads.favicon_upload;
    return diff;
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      if (isCreateMode) {
        const payload = buildCreatePayload();
        await createFrontCmsSettings(payload);
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={t("frontCmsSettings.toast.createSuccess")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      } else {
        const diff = buildUpdatePayload();
        await updateFrontCmsSettings(recordId!, diff);
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={t("frontCmsSettings.toast.updateSuccess")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
      await fetchSettings();
    } catch {
      // toast.custom((tItem) => (
      //   <Toast type="error" message={t("frontCmsSettings.toast.saveError")} onClose={() => toast.dismiss(tItem.id)} />
      // ));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 bg-white rounded-md shadow-md max-w-6xl mx-auto">
      <h2 className="text-xl font-semibold mb-6">{t("frontCmsSettings.title")}</h2>

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-6 space-y-5">
          <div className="space-y-3">
            {[
              { key: "front_cms_enabled", label: "frontCms" },
              { key: "sidebar_enabled", label: "sidebar" },
              { key: "language_rtl_enabled", label: "rtl" },
              { key: "sidebar_news", label: "news" },
              { key: "sidebar_complain", label: "complain" }
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between-10">
                <label className="text-gray-800 text-sm font-medium w-45">
                  {t(`frontCmsSettings.toggles.${item.label}`)}
                </label>
                <Toggle
                  checked={(data as any)[item.key]}
                  onChange={(v) => handleChange(item.key as keyof CmsData, v)}
                />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <label className="text-gray-800 text-sm font-medium w-1/3">{t("frontCmsSettings.fields.language")}</label>
            <div className="w-2/3">
              <FormInput
                type="select"
                value={data.language}
                onChange={(val) => handleChange("language", val)}
                options={[
                  { value: "English", label: t("frontCmsSettings.languages.en") },
                  { value: "French", label: t("frontCmsSettings.languages.fr") }
                ]}
              />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <label className="text-gray-800 text-sm font-medium w-1/3">{t("frontCmsSettings.fields.footerText")}</label>
            <div className="w-2/3">
              <FormInput value={data.footer_text} onChange={(val) => handleChange("footer_text", val)} />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <label className="text-gray-800 text-sm font-medium w-1/3">
              {t("frontCmsSettings.fields.cookieConsent")}
            </label>
            <div className="w-2/3">
              <FormInput
                type="textarea"
                value={data.cookie_consent}
                onChange={(val) => handleChange("cookie_consent", val)}
              />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <label className="text-gray-800 text-sm font-medium w-1/3">
              {t("frontCmsSettings.fields.googleAnalytics")}
            </label>
            <div className="w-2/3">
              <FormInput
                type="textarea"
                value={data.google_analytics}
                onChange={(val) => handleChange("google_analytics", val)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="text-gray-800 text-sm font-medium w-1/3">{t("frontCmsSettings.fields.logo")}</label>
            <div className="w-2/3">
              {data.logo_url ? (
                <div className="relative inline-block">
                  <img src={data.logo_url} alt="logo" className="h-20 w-20 object-contain" />
                  <button
                    onClick={() => handleRemoveFile("logo")}
                    className="absolute -top-1 -right-2 text-red-600 p-1"
                    title={t("frontCmsSettings.remove")}
                  >
                    X
                  </button>
                </div>
              ) : (
                <Input type="file" accept="image/*" onChange={(e) => handleFileChange(e, "logo")} />
              )}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <label className="text-gray-800 text-sm font-medium w-1/3">{t("frontCmsSettings.fields.favicon")}</label>
            <div className="w-2/3">
              {data.favicon_url ? (
                <div className="relative inline-block">
                  <img src={data.favicon_url} alt="favicon" className="h-20 w-20 object-contain" />
                  <button
                    onClick={() => handleRemoveFile("favicon")}
                    className="absolute -top-1 -right-2 text-red-600 p-1"
                    title={t("frontCmsSettings.remove")}
                  >
                    X
                  </button>
                </div>
              ) : (
                <Input type="file" accept="image/*" onChange={(e) => handleFileChange(e, "favicon")} />
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 pt-4">
            <button
              onClick={handleSave}
              disabled={isLoading || (!isCreateMode && !isChanged)}
              className={`px-5 py-2 rounded text-white ${
                isLoading || (!isCreateMode && !isChanged)
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-[#4E99AD] hover:bg-[#4E99AD]"
              }`}
            >
              {isCreateMode ? t("frontCmsSettings.button.save") : t("frontCmsSettings.button.update")}
            </button>
          </div>
        </div>
        <div className="col-span-5 space-y-5 ml-16">
          {[
            { label: "WhatsApp URL", key: "whatsapp_url", placeholder: "https://wa.me/..." },
            { label: "Facebook URL", key: "facebook_url", placeholder: "https://facebook.com/..." },
            { label: "Twitter URL", key: "twitter_url", placeholder: "https://twitter.com/..." },
            { label: "YouTube URL", key: "youtube_url", placeholder: "https://youtube.com/..." },
            { label: "Google Plus URL", key: "google_plus_url", placeholder: "https://plus.google.com/..." },
            { label: "LinkedIn URL", key: "linkedin_url", placeholder: "https://www.linkedin.com/in/..." },
            { label: "Instagram URL", key: "instagram_url", placeholder: "https://www.instagram.com/..." },
            { label: "Pinterest URL", key: "pinterest_url", placeholder: "https://www.pinterest.com/..." }
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between">
              <label className="text-gray-800 text-sm font-medium w-1/3">
                {t(`frontCmsSettings.social.${item.label}`)}
              </label>
              <div className="w-3/4 ml-6">
                <FormInput
                  placeholder={t(`frontCmsSettings.placeholders.${item.placeholder}`)}
                  value={(data as any)[item.key]}
                  onChange={(val) => handleChange(item.key as keyof CmsData, val)}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
