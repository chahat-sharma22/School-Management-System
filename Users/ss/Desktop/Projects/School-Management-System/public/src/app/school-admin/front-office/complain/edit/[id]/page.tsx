"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { MessageSquare, Upload } from "lucide-react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { ComplaintType, Source, getComplaintTypes, getSources, getComplaintById, updateComplaint } from "@/lib/api/front-office/complain";
import { fileToBase64, showErrorToast } from "@/lib/utils";
import toast from "react-hot-toast";
import { useParams, useRouter } from "next/navigation";
import Toast from "@/components/ui/Toast";
import Spinner from "@/components/ui/Spinner"

function formatDateForInput(value: any) {
  if (!value) return new Date().toISOString().split('T')[0];
  
  // If it's already a YYYY-MM-DD string, return as is
  if (typeof value === 'string') {
    if (value.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return value;
    }
    // Try to parse other string formats
    try {
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        return d.toISOString().split('T')[0];
      }
    } catch {}
  }
  
  // Handle Tryton date object format
  if (typeof value === 'object' && value.year && value.month && value.day) {
    const m = String(value.month).padStart(2, '0');
    const d = String(value.day).padStart(2, '0');
    return `${value.year}-${m}-${d}`;
  }
  
  // Handle other date formats
  try {
    const d = new Date(value);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }
  } catch {}
  
  // Fallback to today's date
  return new Date().toISOString().split('T')[0];
}

export default function EditComplaintPage() {
  const { t: t$ } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [complaintTypes, setComplaintTypes] = useState<ComplaintType[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [formData, setFormData] = useState({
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
    document_upload_filename: ""
  });
  const [existingAttachmentFilename, setExistingAttachmentFilename] = useState<string>("");
  const [existingAttachmentUrl, setExistingAttachmentUrl] = useState<string>("");
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      try {
        setPageLoading(true);
        const types = await getComplaintTypes();
        setComplaintTypes(Array.isArray(types) ? types : types?.result || []);
        const src = await getSources();
        setSources(Array.isArray(src) ? src : src?.result || []);

        if (id) {
          const comp = await getComplaintById(Number(id));
          console.log('Loaded complaint:', comp);
          if (comp) {
            setFormData({
              complaint_type: comp.complaint_type?.toString() || "",
              source: comp.source?.toString() || "",
              complain_by: comp.complain_by || "",
              phone: comp.phone || "",
              date: formatDateForInput(comp.date),
              description: comp.description || "",
              action_taken: comp.action_taken || "",
              assigned: comp.assigned || "",
              note: comp.note || "",
              document_upload: "",
              document_upload_filename: "",
            });
            setExistingAttachmentFilename(comp.attachment_filename || comp.document_upload_filename || "");
            setExistingAttachmentUrl(comp.attachment_url || "");
          } else {
            console.error('No complaint data received');
            toast.custom((t: any) => (
              <Toast
                type="error"
                message={t$("frontOffice.complaint.errors.loadFailed")}
                onClose={() => toast.dismiss(t.id)}
              />
            )); 
          }
        }
      } catch (e: any) {
        console.error('Error loading complaint:', e);
      } finally {
        setPageLoading(false);
      }
    })();
  }, [id]);

  const handleSave = async () => {
    if (!formData.complain_by.trim()) {
      showErrorToast(t$("common.validationError"), t$("frontOffice.complaint.fields.complainBy") + " " + t$("common.isRequired.singular"));
      return;
    }
    if (!formData.complaint_type || !formData.source) {
      showErrorToast(t$("common.validationError"), t$("frontOffice.complaint.errors.typeSourceRequired"));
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
      await updateComplaint(Number(id), payload);
      toast.custom((t: any) => (
        <Toast
          type="success"
          message={t$("frontOffice.complaint.messages.updated")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      router.push("/school-admin/front-office/complain");
    } catch (e: any) {
      showErrorToast(t$("frontOffice.complaint.errors.updateFailed"), e?.message);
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
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true); 
    else if (e.type === 'dragleave') setDragActive(false); 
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
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.complaint.edit.title")}</h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.complaint.edit.subtitle")}</div>
        </div>
      </div>

      {pageLoading ? (
        <div className="flex justify-center items-center min-h-[400px] text-gray-400 text-lg font-medium">
          <Spinner size={40} color="#4E99AD" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.complaintType")} *</label>
              <select 
                value={formData.complaint_type} 
                onChange={(e) => setFormData({ ...formData, complaint_type: e.target.value })} 
                className="w-full h-9 rounded-md border border-gray-300 px-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-[#4E99AD] focus:border-transparent"
              >
                <option value="">{t$("common.select")}</option>
                {complaintTypes.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.source")} *</label>
              <select 
                value={formData.source} 
                onChange={(e) => setFormData({ ...formData, source: e.target.value })} 
                className="w-full h-9 rounded-md border border-gray-300 px-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-[#4E99AD] focus:border-transparent"
              >
                <option value="">{t$("common.select")}</option>
                {sources.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.complainBy")} *</label>
              <Input 
                value={formData.complain_by} 
                onChange={(e) => setFormData({ ...formData, complain_by: e.target.value })} 
                placeholder={t$("frontOffice.complaint.placeholders.name")} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.phone")}</label>
              <Input 
                value={formData.phone} 
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })} 
                placeholder={t$("frontOffice.complaint.placeholders.phone")} 
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.date")}</label>
            <Input 
              type="date" 
              value={formData.date} 
              onChange={(e) => setFormData({ ...formData, date: e.target.value })} 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.description")}</label>
            <textarea 
              value={formData.description} 
              onChange={(e) => setFormData({ ...formData, description: e.target.value })} 
              className="w-full h-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#4E99AD] focus:border-transparent resize-none text-sm" 
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.actionTaken")}</label>
              <Input 
                value={formData.action_taken} 
                onChange={(e) => setFormData({ ...formData, action_taken: e.target.value })} 
                placeholder={t$("frontOffice.complaint.placeholders.actionTaken")} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.assigned")}</label>
              <Input 
                value={formData.assigned} 
                onChange={(e) => setFormData({ ...formData, assigned: e.target.value })} 
                placeholder={t$("frontOffice.complaint.placeholders.assigned")} 
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.note")}</label>
            <textarea 
              value={formData.note} 
              onChange={(e) => setFormData({ ...formData, note: e.target.value })} 
              className="w-full h-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#4E99AD] focus:border-transparent resize-none text-sm" 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.attachDocument")}</label>
            <div 
              className={`border-2 border-dashed rounded-lg p-6 text-center ${dragActive ? 'border-[#4E99AD] bg-[#4E99AD]/10' : 'border-gray-300'}`} 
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
              <label 
                htmlFor="file-upload" 
                className="cursor-pointer text-[#4E99AD] hover:text-[#4E99AD] hover:opacity-80"
              >
                {t$("frontOffice.complaint.file.browse")}
              </label>
              {formData.document_upload_filename && (
                <p className="text-sm text-green-600 mt-2">{t$("frontOffice.complaint.file.selectedFile", { name: formData.document_upload_filename })}</p>
              )}
              {!formData.document_upload_filename && !formData.document_upload && (existingAttachmentFilename || existingAttachmentUrl) && (
                existingAttachmentUrl ? (
                  <p className="text-sm text-gray-700 mt-2">
                    {t$("frontOffice.complaint.file.existing")}: <a href={existingAttachmentUrl} target="_blank" rel="noopener noreferrer" className="text-[#4E99AD] hover:underline hover:opacity-80">{existingAttachmentFilename || t$("frontOffice.complaint.file.downloadAttachment")}</a>
                  </p>
                ) : (
                  <p className="text-sm text-gray-700 mt-2">{t$("frontOffice.complaint.file.existing")}: {existingAttachmentFilename}</p>
                )
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button 
              text={t$("frontOffice.complaint.edit.update")}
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
      )}
    </section>
  );
}