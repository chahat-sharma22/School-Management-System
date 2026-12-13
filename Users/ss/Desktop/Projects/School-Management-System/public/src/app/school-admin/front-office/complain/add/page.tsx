"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { MessageSquare, Upload } from "lucide-react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import FormInput from "@/shared/core/FormInput";
import { FormField } from "@/components/forms/FormField";
import { ComplaintType, Source, createComplaint, getComplaintTypes, getSources } from "@/lib/api/front-office/complain";
import { fileToBase64, showErrorToast } from "@/lib/utils";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import Toast from "@/components/ui/Toast";

// Define explicit interface for formData
interface FormData {
  complaint_type: string;
  source: string;
  complain_by: string;
  phone: string;
  date: string;
  description: string;
  action_taken: string;
  assigned: string;
  note: string;
  document_upload: string;
  document_upload_filename: string;
}

export default function AddComplaintPage() {
  const { t: t$ } = useTranslation();
  const [complaintTypes, setComplaintTypes] = useState<ComplaintType[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [formData, setFormData] = useState<FormData>({
    complaint_type: "",
    source: "",
    complain_by: "",
    phone: "",
    date: new Date().toISOString().split('T')[0],
    description: "",
    action_taken: "",
    assigned: "",
    note: "",
    document_upload: "",
    document_upload_filename: "",
  });
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      try {
        const types = await getComplaintTypes();
        setComplaintTypes(Array.isArray(types) ? types : types?.result || []);
        const src = await getSources();
        setSources(Array.isArray(src) ? src : src?.result || []);
      } catch (e) {}
    })();
  }, []);

  const handleSave = async () => {
    if (!formData.complaint_type) {
      showErrorToast(t$("common.validationError"), t$("frontOffice.complaint.fields.complaintType") + " " + t$("common.isRequired.plural"));
      return;
    }
    if (!formData.source) {
      showErrorToast(t$("common.validationError"), t$("frontOffice.complaint.fields.source") + " " + t$("common.isRequired.plural"));
    }
    if (!formData.complain_by.trim()) {
      showErrorToast(t$("common.validationError"), t$("frontOffice.complaint.fields.complainBy") + " " + t$("common.isRequired.singular"));
      return;
    }

    setLoading(true);
    try {
      const payload: any = {
        complaint_type: parseInt(formData.complaint_type),
        source: parseInt(formData.source),
        complain_by: formData.complain_by,
        phone: formData.phone,
        date: formData.date,
        description: formData.description,
        action_taken: formData.action_taken,
        assigned: formData.assigned,
        note: formData.note,
      };
      if (formData.document_upload) {
        payload.document_upload = formData.document_upload;
        payload.document_upload_filename = formData.document_upload_filename;
      }
      await createComplaint(payload);
      toast.custom((t: any) => (
        <Toast
          type="info"
          message={t$("frontOffice.complaint.messages.created")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      router.push("/school-admin/front-office/complain");
    } catch (e: any) {
      showErrorToast(t$("frontOffice.complaint.errors.saveFailed"), e?.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    try {
      const base64 = await fileToBase64(file);
      setFormData({ ...formData, document_upload: base64, document_upload_filename: file.name });
      toast.custom((t: any) => (
        <Toast
          type="success"
          message={t$("frontOffice.complaint.file.selected")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } catch (e) {
      showErrorToast(t$("frontOffice.complaint.file.uploadFailed"));
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
  };

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-2xl w-full">
      <div className="flex items-center mb-4">
        <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
          <MessageSquare size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.complaint.add.title")}</h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.complaint.add.subtitle")}</div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label={t$("frontOffice.complaint.fields.complaintType")} required>
            <FormInput
              type="select"
              value={String(formData.complaint_type || "")}
              onChange={(val) => setFormData({ ...formData, complaint_type: String(val) })}
              placeholder={t$("common.select")}
              options={complaintTypes.map((t) => ({
                value: String(t.id),
                label: t.name,
              }))}
            />
          </FormField>
          <FormField label={t$("frontOffice.complaint.fields.source")} required>
            <FormInput
              type="select"
              value={formData.source || ""}
              onChange={(val) => setFormData({ ...formData, source: String(val) })}
              placeholder={t$("common.select")}
              options={sources.map((s) => ({
                value: String(s.id),
                label: s.name,
              }))}
            />
          </FormField>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label={t$("frontOffice.complaint.fields.complainBy")} required>
            <Input
              value={formData.complain_by}
              onChange={(e) => setFormData({ ...formData, complain_by: e.target.value })}
              placeholder={t$("frontOffice.complaint.placeholders.name")}
            />
          </FormField>
          <FormField label={t$("frontOffice.complaint.fields.phone")}>
            <Input
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder={t$("frontOffice.complaint.placeholders.phone")}
            />
          </FormField>
        </div>
        <FormField label={t$("frontOffice.complaint.fields.date")}>
          <Input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          />
        </FormField>
        <FormField label={t$("frontOffice.complaint.fields.description")}>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full h-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#4E99AD] focus:border-transparent resize-none text-sm"
          />
        </FormField>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label={t$("frontOffice.complaint.fields.actionTaken")}>
            <Input
              value={formData.action_taken}
              onChange={(e) => setFormData({ ...formData, action_taken: e.target.value })}
              placeholder={t$("frontOffice.complaint.placeholders.actionTaken")}
            />
          </FormField>
          <FormField label={t$("frontOffice.complaint.fields.assigned")}>
            <Input
              value={formData.assigned}
              onChange={(e) => setFormData({ ...formData, assigned: e.target.value })}
              placeholder={t$("frontOffice.complaint.placeholders.assigned")}
            />
          </FormField>
        </div>
        <FormField label={t$("frontOffice.complaint.fields.note")}>
          <textarea
            value={formData.note}
            onChange={(e) => setFormData({ ...formData, note: e.target.value })}
            className="w-full h-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#4E99AD] focus:border-transparent resize-none text-sm"
          />
        </FormField>
        <FormField label={t$("frontOffice.complaint.fields.attachDocument")}>
          <div
            className={`border-2 border-dashed rounded-lg p-6 text-center ${
              dragActive ? 'border-[#4E99AD] bg-[#4E99AD]/10' : 'border-gray-300'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <p className="text-sm text-gray-600 mb-2">{t$("frontOffice.complaint.file.dragDropHint")}</p>
            <input
              type="file"
              className="hidden"
              id="file-upload"
              onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
            />
            <label htmlFor="file-upload" className="cursor-pointer text-[#4E99AD] hover:text-[#4E99AD] hover:opacity-80">
              {t$("frontOffice.complaint.file.browse")}
            </label>
            {formData.document_upload_filename && (
              <p className="text-sm text-green-600 mt-2">{t$("frontOffice.complaint.file.selectedFile", { name: formData.document_upload_filename })}</p>
            )}
          </div>
        </FormField>
        <div className="flex justify-end gap-3 pt-4">
          <Button
            text={t$("common.save")}
            onClick={handleSave}
            loading={loading}
            className="px-6 cursor-pointer !bg-[#4E99AD] text-white"
          />
          <Button
            text={t$("common.cancel")}
            variant="outlined"
            onClick={() => router.push('/school-admin/front-office/complain')}
            disabled={loading}
            className="px-6 cursor-pointer bg-gray-300 text-gray-700"
          />
        </div>
      </div>
    </section>
  );
}