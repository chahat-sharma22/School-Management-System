"use client";

import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { showErrorToast } from "@/lib/utils";
import { createPostalReceive } from "@/lib/api/front-office/postal-receive";
import Toast from "@/components/ui/Toast";
import { Upload } from "lucide-react";

export default function AddPostalReceivePage() {
  const { t: t$ } = useTranslation();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    reference_no: "",
    from_title: "",
    address: "",
    note: "",
    to_title: "",
    date: new Date().toISOString().split("T")[0],
    document_upload: "",
    document_upload_filename: "",
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setFormData(prev => ({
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
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.from_title.trim()) {
      showErrorToast(t$("common.validationError"), t$("frontOffice.postalReceive.fields.fromTitle") + " " + t$("common.isRequired.singular"));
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
        date: formData.date,
      };

      if (selectedFile) {
        submitData.document_upload = await convertFileToBase64(selectedFile);
        submitData.document_upload_filename = formData.document_upload_filename;
      }

      await createPostalReceive(submitData);
      toast.custom((t: any) => (
        <Toast
          type="info"
          message={t$("frontOffice.postalReceive.messages.created")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      router.push("/school-admin/front-office/postal-receive");
    } catch (error: any) {
      console.error("Error creating postal receive:", error);
      showErrorToast(t$("frontOffice.postalReceive.errors.createFailed"), error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-2xl w-full">
      <div className="flex items-center mb-4">
        <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
          <Upload size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.postalReceive.add.title")}</h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.postalReceive.add.subtitle")}</div>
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
            <Input
              type="date"
              value={formData.date}
              onChange={(e) => handleInputChange("date", e.target.value)}
            />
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#4E99AD] focus:border-transparent text-sm"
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
            Attach Document
          </label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <input
              type="file"
              onChange={handleFileChange}
              className="hidden"
              id="file-upload"
              accept="*/*"
            />
            <label htmlFor="file-upload" className="cursor-pointer">
              <div className="flex flex-col items-center">
                <svg className="w-8 h-8 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="text-sm text-gray-600">
                  {selectedFile ? selectedFile.name : t$("frontOffice.postalReceive.file.dragDropHint")}
                </p>
              </div>
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button
            text={t$("common.save")}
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