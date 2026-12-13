"use client";

import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import PresentationEditor from "@/components/ui/Editor";
import {
  fetchHeaderFooterDataApi,
  createHeaderFooterDataApi,
  updateHeaderFooterDataApi
} from "@/lib/api/system-settings/print-header-footer";
import { useTranslation } from "react-i18next";

export default function PrintHeaderFooter() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<"fees" | "payslip" | "general">("fees");
  const [visibleTabs, setVisibleTabs] = useState<string[]>(["fees", "payslip", "general"]);
  const [data, setData] = useState<any>({});
  const [originalData, setOriginalData] = useState<any>({});
  const [recordId, setRecordId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fileNames, setFileNames] = useState<any>({});
  const [isChanged, setIsChanged] = useState(false);
  const [isCreateMode, setIsCreateMode] = useState(false);

  useEffect(() => {
    fetchHeaderFooterData();
  }, [t]);

  useEffect(() => {
    const tabs: ("fees" | "payslip" | "general")[] = ["fees", "payslip", "general"];
    const anyChanged = tabs.some((tab) => {
      const t = getTabFields(tab);
      return data[t.headerUrl] !== originalData[t.headerUrl] || data[t.footerContent] !== originalData[t.footerContent];
    });
    setIsChanged(anyChanged);
  }, [data]);

  const getTabFields = (tab: "fees" | "payslip" | "general") => {
    return {
      fees: {
        headerUrl: "fees_receipt_header_url",
        footerContent: "fees_receipt_footer_content",
        filename: "fees_receipt_header_filename"
      },
      payslip: {
        headerUrl: "payslip_header_url",
        footerContent: "payslip_footer_content",
        filename: "payslip_header_filename"
      },
      general: {
        headerUrl: "general_purpose_header_url",
        footerContent: "general_purpose_footer_content",
        filename: "general_purpose_header_filename"
      }
    }[tab];
  };

  const fetchHeaderFooterData = async () => {
    try {
      setIsLoading(true);
      const response = await fetchHeaderFooterDataApi();
      const result = response || [];

      if (result.length > 0) {
        const existing = result[0];
        setRecordId(existing.id);
        setIsCreateMode(false);

        const formattedData = {
          fees_receipt_header_url: existing.fees_receipt_header_url || null,
          fees_receipt_footer_content: existing.fees_receipt_footer_content || "",
          payslip_header_url: existing.payslip_header_url || null,
          payslip_footer_content: existing.payslip_footer_content || "",
          general_purpose_header_url: existing.general_purpose_header_url || null,
          general_purpose_footer_content: existing.general_purpose_footer_content || ""
        };

        setData(formattedData);
        setOriginalData(formattedData);

        setFileNames({
          fees_receipt_header_filename: existing.fees_receipt_header_filename || "",
          payslip_header_filename: existing.payslip_header_filename || "",
          general_purpose_header_filename: existing.generalenia_purpose_header_filename || ""
        });

        const tabs: string[] = [];
        if (formattedData.fees_receipt_header_url || formattedData.fees_receipt_footer_content) tabs.push("fees");
        if (formattedData.payslip_header_url || formattedData.payslip_footer_content) tabs.push("payslip");
        if (formattedData.general_purpose_header_url || formattedData.general_purpose_footer_content)
          tabs.push("general");

        setVisibleTabs(tabs);
        if (tabs.length > 0) setActiveTab(tabs[0] as any);
      } else {
        setIsCreateMode(true);
        setRecordId(null);
        setVisibleTabs(["fees", "payslip", "general"]);
        setData({
          fees_receipt_header_url: null,
          fees_receipt_footer_content: "",
          payslip_header_url: null,
          payslip_footer_content: "",
          general_purpose_header_url: null,
          general_purpose_footer_content: ""
        });
      }
    } catch (err) {
      console.error(err);
      toast.custom((tItem) => (
        <Toast type="error" message={t("printHeaderFooter.toast.fetchError")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, field: string, filenameField: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (upload) => {
      const base64 = upload.target?.result as string;
      setData((prev: any) => ({ ...prev, [field]: base64 }));
      setFileNames((prev: any) => ({ ...prev, [filenameField]: file.name }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = (field: string, filenameField: string) => {
    setData((prev: any) => ({ ...prev, [field]: null }));
    setFileNames((prev: any) => ({ ...prev, [filenameField]: "" }));
  };

  const handleFooterChange = (value: string, field: string) => {
    setData((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    const tabs: ("fees" | "payslip" | "general")[] = ["fees", "payslip", "general"];
    const payload: any = {};

    for (const tab of tabs) {
      const tabFields = getTabFields(tab);
      const uploadKey = tabFields.headerUrl.replace("_url", "_upload");
      const filenameKey = tabFields.headerUrl.replace("_url", "_filename");

      const headerChanged = data[tabFields.headerUrl] !== originalData[tabFields.headerUrl];
      const footerChanged = data[tabFields.footerContent] !== originalData[tabFields.footerContent];
      const hasHeader = data[tabFields.headerUrl] !== null && data[tabFields.headerUrl] !== undefined;
      const hasFooter = !!data[tabFields.footerContent]?.trim();

      if (isCreateMode) {
        if (hasHeader) {
          payload[uploadKey] = data[tabFields.headerUrl];
          payload[filenameKey] = fileNames[filenameKey];
        } else {
          payload[uploadKey] = null;
          payload[filenameKey] = "";
        }

        if (hasFooter) {
          payload[tabFields.footerContent] = data[tabFields.footerContent];
        }
      } else {
        if (headerChanged) {
          if (hasHeader) {
            payload[uploadKey] = data[tabFields.headerUrl];
            payload[filenameKey] = fileNames[filenameKey];
          } else {
            payload[uploadKey] = null;
            payload[filenameKey] = "";
          }
        }

        if (footerChanged) {
          payload[tabFields.footerContent] = data[tabFields.footerContent];
        }
      }
    }

    if (isCreateMode) {
      const requiredUploads = ["fees_receipt_header_upload", "payslip_header_upload", "general_purpose_header_upload"];
      const missing = requiredUploads.filter((key) => !payload[key]);
      if (missing.length > 0) {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("printHeaderFooter.toast.uploadRequired")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
        return;
      }
    }

    if (Object.keys(payload).length === 0) {
      toast.custom((tItem) => (
        <Toast type="error" message={t("printHeaderFooter.toast.noChanges")} onClose={() => toast.dismiss(tItem.id)} />
      ));
      return;
    }

    setIsLoading(true);
    try {
      if (
        !isCreateMode &&
        (payload.general_purpose_header_upload === null ||
          payload.fees_receipt_header_upload === null ||
          payload.payslip_header_upload === null)
      ) {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("printHeaderFooter.toast.uploadRequired")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
        return;
      }

      if (isCreateMode) {
        await createHeaderFooterDataApi(payload);
      } else {
        await updateHeaderFooterDataApi(recordId!, payload);
      }

      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t(`printHeaderFooter.toast.${isCreateMode ? "saveSuccess" : "updateSuccess"}`)}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));

      fetchHeaderFooterData();
    } catch (err) {
      console.error(err);
      toast.custom((tItem) => (
        <Toast type="error" message={t("printHeaderFooter.toast.saveError")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setIsLoading(false);
      setIsChanged(false);
    }
  };

  const renderTabContent = () => {
    const tabConfig = getTabFields(activeTab);

    return (
      <div className="mt-6">
        <div className="mb-6">
          <label className="font-medium block mb-2">
            {t("printHeaderFooter.header.label")}
            <span className="text-red-600">{t("printHeaderFooter.header.required")}</span>
          </label>
          <div className="border-2 border-dashed border-gray-300 rounded-md p-4 text-center bg-gray-50">
            {data[tabConfig.headerUrl] ? (
              <div className="relative">
                <img
                  src={data[tabConfig.headerUrl]}
                  alt="Header Preview"
                  className="mx-auto w-full h-32 object-cover rounded-md"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveImage(tabConfig.headerUrl, tabConfig.filename)}
                  className="absolute top-2 right-2 bg-red-600 text-white text-xs px-2 py-1 rounded"
                >
                  {t("printHeaderFooter.button.remove")}
                </button>
                <p className="text-sm text-gray-600 mt-2">{fileNames[tabConfig.filename]}</p>
              </div>
            ) : (
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileUpload(e, tabConfig.headerUrl, tabConfig.filename)}
                className="mx-auto block"
              />
            )}
          </div>
        </div>
        <div className="mb-6">
          <label className="font-medium block mb-2">{t("printHeaderFooter.footer.label")}</label>
          <PresentationEditor
            key={activeTab}
            value={data[tabConfig.footerContent] || ""}
            onChange={(value) => handleFooterChange(value, tabConfig.footerContent)}
            placeholder={t("printHeaderFooter.placeholder")}
            height={200}
          />
        </div>
        <button
          onClick={handleSave}
          disabled={isLoading || (!isCreateMode && !isChanged)}
          className={`px-5 py-2 rounded-md text-white ${
            isLoading || (!isCreateMode && !isChanged)
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-[#4E99AD] hover:bg-[#4E99AD]"
          }`}
        >
          {isCreateMode ? t("printHeaderFooter.button.save") : t("printHeaderFooter.button.update")}
        </button>
      </div>
    );
  };

  return (
    <div className="p-6 bg-white rounded-md shadow-md">
      <div className="flex justify-between items-center mb-4 pb-2">
        <h2 className="text-lg font-semibold">{t("printHeaderFooter.title")}</h2>
        <div className="flex space-x-4">
          {visibleTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`px-3 py-1 border-b-2 transition-all ${
                activeTab === tab
                  ? "border-[#4E99AD] text-[#4E99AD] font-medium"
                  : "border-transparent text-gray-600 hover:text-[#4E99AD]"
              }`}
            >
              {t(`printHeaderFooter.tabs.${tab}`)}
            </button>
          ))}
        </div>
      </div>

      {renderTabContent()}
    </div>
  );
}
