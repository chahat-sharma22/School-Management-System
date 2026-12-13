"use client";

import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import FormInput from "@/shared/core/FormInput";
import { fetchThermalPrintSettings, updateThermalPrintSettings } from "@/lib/api/system-settings/thermal-print";
import { useTranslation } from "react-i18next";

type ThermalPrintData = {
  thermal_print_enabled: boolean;
  school_name: string;
  address: string;
  footer_text: string;
};

const defaultData = (): ThermalPrintData => ({
  thermal_print_enabled: false,
  school_name: "",
  address: "",
  footer_text: ""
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

export default function ThermalPrintSettings() {
  const { t } = useTranslation();
  const [data, setData] = useState<ThermalPrintData>(defaultData());
  const [originalData, setOriginalData] = useState<ThermalPrintData>(defaultData());
  const [recordId, setRecordId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isChanged, setIsChanged] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, [t]);

  useEffect(() => {
    const changed = JSON.stringify(data) !== JSON.stringify(originalData);
    setIsChanged(changed);
  }, [data, originalData]);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const response = await fetchThermalPrintSettings();
      const result = Array.isArray(response) ? response : [];

      if (result.length > 0) {
        const rec = result[0];
        const mapped: ThermalPrintData = {
          thermal_print_enabled: !!rec.thermal_print_enabled,
          school_name: rec.school_name || "",
          address: rec.address || "",
          footer_text: rec.footer_text || ""
        };
        setData(mapped);
        setOriginalData(mapped);
        setRecordId(rec.id ?? null);
      }
    } catch (error) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("thermalPrintSettings.toast.fetchError")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (key: keyof ThermalPrintData, value: any) => {
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const buildUpdatePayload = () => {
    const diff: Partial<ThermalPrintData> = {};
    for (const key in data) {
      if ((data as any)[key] !== (originalData as any)[key]) {
        diff[key as keyof ThermalPrintData] = (data as any)[key];
      }
    }
    return diff;
  };

  const handleSave = async () => {
    if (!recordId) return;
    const diff = buildUpdatePayload();
    if (Object.keys(diff).length === 0) return;

    if (data.school_name.trim() === "") {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("thermalPrintSettings.toast.required")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      return;
    }

    setIsLoading(true);
    try {
      await updateThermalPrintSettings(recordId, diff);

      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("thermalPrintSettings.toast.updateSuccess")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));

      await fetchSettings();
    } catch (error) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("thermalPrintSettings.toast.updateError")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 bg-white rounded-md shadow-md max-w-6xl mx-auto">
      <h2 className="text-xl font-semibold mb-6 text-gray-800">{t("thermalPrintSettings.title")}</h2>

      <div className="space-y-6">
        <div className="flex items-center gap-46">
          <label className="text-gray-800 text-sm font-medium">
            {t("thermalPrintSettings.thermalPrint")}
            <span className="text-red-600">*</span>
          </label>
          <Toggle checked={data.thermal_print_enabled} onChange={(v) => handleChange("thermal_print_enabled", v)} />
        </div>

        {/* School Name */}
        <div className="flex items-center gap-2">
          <label className="text-gray-800 text-sm font-medium w-1/4">
            {t("thermalPrintSettings.schoolName")}
            <span className="text-red-600">*</span>
          </label>
          <div className="w-1/2">
            <FormInput value={data.school_name} onChange={(val) => handleChange("school_name", val)} />
          </div>
        </div>

        {/* Address */}
        <div className="flex items-center gap-2">
          <label className="text-gray-800 text-sm font-medium w-1/4">{t("thermalPrintSettings.address")}</label>
          <div className="w-1/2">
            <FormInput type="textarea" value={data.address} onChange={(val) => handleChange("address", val)} />
          </div>
        </div>

        {/* Footer Text */}
        <div className="flex items-center gap-2">
          <label className="text-gray-800 text-sm font-medium w-1/4">{t("thermalPrintSettings.footerText")}</label>
          <div className="w-1/2">
            <FormInput type="textarea" value={data.footer_text} onChange={(val) => handleChange("footer_text", val)} />
          </div>
        </div>

        {/* Save / Update Button */}
        <div className="pt-6 flex justify-end">
          <button
            onClick={handleSave}
            disabled={isLoading || !isChanged}
            className={`px-6 py-2 rounded text-white ${
              isLoading || !isChanged ? "bg-gray-400 cursor-not-allowed" : "bg-[#4E99AD] hover:bg-[#4E99AD]"
            }`}
          >
            {isLoading ? t("thermalPrintSettings.button.saving") : t("thermalPrintSettings.button.update")}
          </button>
        </div>
      </div>
    </div>
  );
}
