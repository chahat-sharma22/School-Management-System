"use client";

import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { fetchGeneralSettings, updateGeneralSettings } from "@/lib/api/system-settings/general-settings";
import { IoSettingsOutline } from "react-icons/io5";
import { PlaylistAddOutlined } from "@mui/icons-material";
import { useTranslation } from "react-i18next";

export default function GeneralSettingPage() {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    school_name: "",
    school_code: "",
    address: "",
    phone: "",
    email: "",
    start_day_of_week: "",
    currency_format: "",
    date_format: ""
  });

  const [originalData, setOriginalData] = useState({});
  const [settingsId, setSettingsId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [isEdited, setIsEdited] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  const dateFormats = [
    { label: "dd-mm-yyyy", value: "dd-mm-yyyy" },
    { label: "dd-mmm-yyyy", value: "dd-mmm-yyyy" },
    { label: "dd/mm/yyyy", value: "dd/mm/yyyy" },
    { label: "dd.mm.yyyy", value: "dd.mm.yyyy" },
    { label: "mm-dd-yyyy", value: "mm-dd-yyyy" },
    { label: "mm/dd/yyyy", value: "mm/dd/yyyy" },
    { label: "mm.dd.yyyy", value: "mm.dd.yyyy" },
    { label: "yyyy/mm/dd", value: "yyyy/mm/dd" }
  ];

  const formatSamples = [
    "12345678.00",
    "12,345,678.00",
    "1,23,45,678.00",
    "12.345.678.00",
    "12.345.678,00",
    "12 345 678.00"
  ];

  const formatToLocaleMap: Record<string, string> = {
    "12345678.00": "en-CH",
    "12,345,678.00": "en-US",
    "1,23,45,678.00": "en-IN",
    "12.345.678.00": "de-DE",
    "12.345.678,00": "fr-FR",
    "12 345 678.00": "sv-SE"
  };

  const getFormatFromLocale = (locale: string): string => {
    const entry = Object.entries(formatToLocaleMap).find(([, loc]) => loc === locale);
    return entry ? entry[0] : "";
  };

  const getLocaleFromFormat = (format: string): string => {
    return formatToLocaleMap[format] || "en-US";
  };

  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true);
      try {
        const response = await fetchGeneralSettings();
        if (response && Array.isArray(response) && response.length > 0) {
          const data = response[0];
          setFormData({
            school_name: data.school_name || "",
            school_code: data.school_code || "",
            address: data.address || "",
            phone: data.phone || "",
            email: data.email || "",
            start_day_of_week: data.start_day_of_week || "",
            currency_format: getFormatFromLocale(data.currency_format || ""),
            date_format: data.date_format || ""
          });
          setOriginalData({
            school_name: data.school_name || "",
            school_code: data.school_code || "",
            address: data.address || "",
            phone: data.phone || "",
            email: data.email || "",
            start_day_of_week: data.start_day_of_week || "",
            currency_format: getFormatFromLocale(data.currency_format || ""),
            date_format: data.date_format || ""
          });
          setSettingsId(data.id);
        } else {
          toast.custom((tItem) => (
            <Toast
              type="error"
              message={t("generalSettings.toast.loadError")}
              onClose={() => toast.dismiss(tItem.id)}
            />
          ));
        }
      } catch (error) {
        console.error("Error fetching settings:", error);
        toast.custom((tItem) => (
          <Toast type="error" message={t("generalSettings.toast.fetchError")} onClose={() => toast.dismiss(tItem.id)} />
        ));
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [t]);

  const handleChange = (key: string, value: string) => {
    const updatedForm = { ...formData, [key]: value };
    setFormData(updatedForm);

    const isFormEdited = Object.keys(updatedForm).some(
      (field) => updatedForm[field as keyof typeof updatedForm] !== (originalData as any)[field]
    );
    setIsEdited(isFormEdited);
  };

  const handleSave = async () => {
    if (!settingsId) {
      toast.custom((tItem) => (
        <Toast type="error" message={t("generalSettings.toast.idError")} onClose={() => toast.dismiss(tItem.id)} />
      ));
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        ...formData,
        currency_format: getLocaleFromFormat(formData.currency_format)
      };
      if (
        payload.email === "" ||
        payload.school_name === "" ||
        payload.school_code === "" ||
        payload.address === "" ||
        payload.phone === ""
      ) {
        toast.custom((tItem) => (
          <Toast type="error" message={t("generalSettings.toast.required")} onClose={() => toast.dismiss(tItem.id)} />
        ));
        return;
      }

      const response = await updateGeneralSettings(settingsId, payload);
      if (response?.result || response?.code === 200) {
        toast.custom((tItem) => (
          <Toast type="success" message={t("generalSettings.toast.success")} onClose={() => toast.dismiss(tItem.id)} />
        ));
        setOriginalData(formData);
        setIsEdited(false);
      } else {
        toast.custom((tItem) => (
          <Toast type="error" message={t("generalSettings.toast.fail")} onClose={() => toast.dismiss(tItem.id)} />
        ));
      }
    } catch (error) {
      console.error("Error updating settings:", error);
      toast.custom((tItem) => (
        <Toast type="error" message={t("generalSettings.toast.unknown")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-2xl w-full">
      <div className="flex items-center mb-4">
        <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
          <IoSettingsOutline size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
            {t("generalSettings.title")}
          </h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
            {t("generalSettings.subtitle")}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("generalSettings.labels.schoolName")} <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.school_name}
              onChange={(e) => handleChange("school_name", e.target.value)}
              placeholder={t("generalSettings.placeholders.schoolName")}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("generalSettings.labels.schoolCode")}
              <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.school_code}
              onChange={(e) => handleChange("school_code", e.target.value)}
              placeholder={t("generalSettings.placeholders.schoolCode")}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("generalSettings.labels.address")} <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.address}
              onChange={(e) => handleChange("address", e.target.value)}
              placeholder={t("generalSettings.placeholders.address")}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("generalSettings.labels.phone")}
              <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
              placeholder={t("generalSettings.placeholders.phone")}
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t("generalSettings.labels.email")}
            <span className="text-red-500">*</span>
          </label>
          <Input
            value={formData.email}
            onChange={(e) => handleChange("email", e.target.value)}
            placeholder={t("generalSettings.placeholders.email")}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("generalSettings.labels.dateFormat")}
            </label>
            <select
              value={formData.date_format}
              onChange={(e) => handleChange("date_format", e.target.value)}
              className="w-full border border-gray-300 rounded-md p-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
            >
              <option value="" disabled>
                {t("generalSettings.select.date")}
              </option>
              {dateFormats.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("generalSettings.labels.currencyFormat")}
            </label>
            <select
              value={formData.currency_format}
              onChange={(e) => handleChange("currency_format", e.target.value)}
              className="w-full border border-gray-300 rounded-md p-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
            >
              <option value="" disabled>
                {t("generalSettings.select.currency")}
              </option>
              {formatSamples.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("generalSettings.labels.startDay")}
            </label>
            <select
              value={formData.start_day_of_week}
              onChange={(e) => handleChange("start_day_of_week", e.target.value)}
              className="w-full border border-gray-300 rounded-md p-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
            >
              <option value="" disabled>
                {t("generalSettings.select.day")}
              </option>
              {daysOfWeek.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="pt-4 flex justify-end">
          <Button
            text={isSaving ? t("generalSettings.button.saving") : t("generalSettings.button.save")}
            onClick={handleSave}
            disabled={!isEdited || loading || isSaving}
            className={`px-6 cursor-pointer text-white ${
              isEdited ? "!bg-[#4E99AD]" : "!bg-gray-400 cursor-not-allowed"
            }`}
          />
        </div>
      </div>
    </section>
  );
}
