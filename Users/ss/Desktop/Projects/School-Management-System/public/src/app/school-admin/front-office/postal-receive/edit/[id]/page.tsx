"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { toast } from "react-hot-toast";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { showErrorToast } from "@/lib/utils";
import { getPostalReceiveById, updatePostalReceive } from "@/lib/api/front-office/postal-receive";
import Toast from "@/components/ui/Toast";
import { Upload } from "lucide-react";
import Spinner from "@/components/ui/Spinner";
import { useTranslation } from "react-i18next";

export default function EditPostalReceivePage() {
  const { t: t$ } = useTranslation();
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);

  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [formData, setFormData] = useState({
    reference_no: "",
    from_title: "",
    address: "",
    note: "",
    to_title: "",
    date: "",
    document_upload: "",
    document_upload_filename: ""
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [postalData, setPostalData] = useState<any>(null);

  useEffect(() => {
    if (id) {
      loadPostalReceive();
    }
  }, [id]);

  const loadPostalReceive = async () => {
    try {
      setPageLoading(true);
      const data = await getPostalReceiveById(id);
      if (data) {
        setPostalData(data);
        setFormData({
          reference_no: data.reference_no || "",
          from_title: data.from_title || "",
          address: data.address || "",
          note: data.note || "",
          to_title: data.to_title || "",
          date: formatDateForInput(data.date) || "",
          document_upload: data.document_upload || "",
          document_upload_filename: data.document_upload_filename || ""
        });
      } else {
        showErrorToast("Error", "Postal receive not found");
        router.push("/school-admin/front-office/postal-receive");
      }
    } catch (error: any) {
      console.error("Error loading postal receive:", error);
      showErrorToast("Error loading postal receive", error.message);
      router.push("/school-admin/front-office/postal-receive");
    } finally {
      setPageLoading(false);
    }
  };

  const formatDateForInput = (value: any) => {
    if (!value) return new Date().toISOString().split("T")[0];

    if (typeof value === "string") {
      if (value.match(/^\d{4}-\d{2}-\d{2}$/)) {
        return value;
      }
      try {
        const d = new Date(value);
        if (!isNaN(d.getTime())) {
          return d.toISOString().split("T")[0];
        }
      } catch {}
    }

    if (typeof value === "object" && value.year && value.month && value.day) {
      const m = String(value.month).padStart(2, "0");
      const d = String(value.day).padStart(2, "0");
      return `${value.year}-${m}-${d}`;
    }

    try {
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        return d.toISOString().split("T")[0];
      }
    } catch {}

    return new Date().toISOString().split("T")[0];
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setFormData((prev) => ({
        ...prev,
        document_upload_filename: file.name
      }));
    }
  };

  const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(",")[1];
        resolve(base64);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.from_title.trim()) {
      showErrorToast("Validation Error", "From Title is required");
      return;
    }

    try {
      setLoading(true);

      const submitData: any = {
        reference_no: formData.reference_no,
        from_title: formData.from_title,
        address: formData.address,
        note: formData.note,
        to_title: formData.to_title,
        date: formData.date
      };

      if (selectedFile) {
        submitData.document_upload = await convertFileToBase64(selectedFile);
        submitData.document_upload_filename = formData.document_upload_filename;
      }

      await updatePostalReceive(id, submitData);
      toast.custom((t: any) => (
        <Toast type="success" message="Postal receive updated successfully" onClose={() => toast.dismiss(t.id)} />
      ));
      router.push("/school-admin/front-office/postal-receive");
    } catch (error: any) {
      console.error("Error updating postal receive:", error);
      showErrorToast("Error updating postal receive", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  if (pageLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">
            <Spinner size={40} color="#4E99AD" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-2xl w-full">
      <div className="flex items-center mb-4">
        <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
          <Upload size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
            {t$("frontOffice.postalReceive.edit.title")}
          </h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
            {t$("frontOffice.postalReceive.edit.subtitle")}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t$("frontOffice.postalReceive.fields.fromTitle")} <span className="text-red-500">*</span>
            </label>
            <Input
              value={formData.from_title}
              onChange={(e) => handleInputChange("from_title", e.target.value)}
              placeholder={t$("frontOffice.postalReceive.placeholders.fromTitle")}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t$("frontOffice.postalReceive.fields.referenceNo")}
            </label>
            <Input
              value={formData.reference_no}
              onChange={(e) => handleInputChange("reference_no", e.target.value)}
              placeholder={t$("frontOffice.postalReceive.placeholders.referenceNo")}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t$("frontOffice.postalReceive.fields.toTitle")}
            </label>
            <Input
              value={formData.to_title}
              onChange={(e) => handleInputChange("to_title", e.target.value)}
              placeholder={t$("frontOffice.postalReceive.placeholders.toTitle")}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t$("frontOffice.postalReceive.fields.date")}
            </label>
            <Input type="date" value={formData.date} onChange={(e) => handleInputChange("date", e.target.value)} />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t$("frontOffice.postalReceive.fields.address")}
          </label>
          <textarea
            value={formData.address}
            onChange={(e) => handleInputChange("address", e.target.value)}
            placeholder={t$("frontOffice.postalReceive.placeholders.address")}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#4E99AD] text-sm focus:border-transparent"
            rows={3}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t$("frontOffice.postalReceive.fields.note")}
          </label>
          <textarea
            value={formData.note}
            onChange={(e) => handleInputChange("note", e.target.value)}
            placeholder={t$("frontOffice.postalReceive.placeholders.note")}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#4E99AD] focus:border-transparent text-sm"
            rows={3}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t$("frontOffice.postalReceive.fields.attachDocument")}
          </label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <input type="file" onChange={handleFileChange} className="hidden" id="file-upload" accept="*/*" />
            <label htmlFor="file-upload" className="cursor-pointer">
              <div className="flex flex-col items-center">
                <svg className="w-8 h-8 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <p className="text-sm text-gray-600">
                  {selectedFile ? selectedFile.name : t$("frontOffice.postalReceive.file.dragDropHint")}
                </p>
              </div>
            </label>
          </div>
          {postalData?.attachment_url ? (
            <p className="text-sm text-gray-600 mt-2">
              {t$("frontOffice.postalReceive.file.existing")}:{" "}
              <a
                href={postalData.attachment_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#4E99AD] hover:underline hover:opacity-80"
              >
                {postalData.attachment_filename ||
                  postalData.document_upload_filename ||
                  t$("frontOffice.postalReceive.file.download")}
              </a>
            </p>
          ) : postalData?.attachment_filename || postalData?.document_upload_filename ? (
            <p className="text-sm text-gray-600 mt-2">
              {t$("frontOffice.postalReceive.file.existing")}:{" "}
              {postalData.attachment_filename || postalData.document_upload_filename}
            </p>
          ) : null}
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button
            text={t$("frontOffice.postalReceive.edit.update")}
            onClick={handleSubmit}
            loading={loading}
            disabled={loading}
            className="px-6 cursor-pointer !bg-[#4E99AD] text-white"
          />
          <Button
            text={t$("common.cancel")}
            variant="outlined"
            onClick={() => router.push("/school-admin/front-office/postal-receive")}
            disabled={loading}
            className="px-6 cursor-pointer bg-gray-300 text-gray-700"
          />
        </div>
      </div>
    </section>
  );
}
