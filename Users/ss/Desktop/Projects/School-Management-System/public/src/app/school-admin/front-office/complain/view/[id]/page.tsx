"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { MessageSquare } from "lucide-react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { ComplaintType, Source, getComplaintTypes, getSources, getComplaintById } from "@/lib/api/front-office/complain";
import { useParams, useRouter } from "next/navigation";
import Spinner from "@/components/ui/Spinner"

function formatDateForInput(value: any) {
  if (!value) return "";
  if (typeof value === 'string' && value.match(/^\d{4}-\d{2}-\d{2}$/)) return value;
  if (typeof value === 'object' && value.year && value.month && value.day) {
    const m = String(value.month).padStart(2, '0');
    const d = String(value.day).padStart(2, '0');
    return `${value.year}-${m}-${d}`;
  }
  try {
    const d = new Date(value);
    return isNaN(d.getTime()) ? "" : d.toISOString().split('T')[0];
  } catch {
    return "";
  }
}

export default function ViewComplaintPage() {
  const { t: t$ } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [complaintTypes, setComplaintTypes] = useState<ComplaintType[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [formData, setFormData] = useState({
    complaint_type: "",
    source: "",
    complain_by: "",
    phone: "",
    date: "",
    description: "",
    action_taken: "",
    assigned: "",
    note: "",
    document_upload_filename: "",
    attachment_url: "", // Added attachment_url to state
  });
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
              document_upload_filename: comp.attachment_filename || comp.document_upload_filename || "",
              attachment_url: comp.attachment_url || "", // Set attachment_url
            });
          }
        }
      } finally {
        setPageLoading(false);
      }
    })();
  }, [id]);

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-2xl w-full">
      <div className="flex items-center mb-4">
        <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
          <MessageSquare size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.complaint.view.title")}</h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.complaint.view.subtitle")}</div>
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
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.complaintType")}</label>
              <select
                value={formData.complaint_type}
                disabled
                className="w-full h-9 rounded-md border bg-gray-50 border-gray-200 px-3 py-1 text-sm text-gray-400"
              >
                <option value="">{t$("common.select")}</option>
                {complaintTypes.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.source")}</label>
              <select
                value={formData.source}
                disabled
                className="w-full h-9 rounded-md border bg-gray-50 border-gray-200 px-3 py-1 text-sm text-gray-400"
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
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.complainBy")}</label>
              <Input value={formData.complain_by} disabled className="bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.phone")}</label>
              <Input value={formData.phone} disabled className="bg-gray-50" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.date")}</label>
            <Input type="date" value={formData.date} disabled className="bg-gray-50" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.description")}</label>
            <textarea
              value={formData.description}
              disabled
              className="w-full h-20 px-3 py-2 border border-gray-200 rounded-md bg-gray-50 resize-none text-sm text-gray-400"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.actionTaken")}</label>
              <Input value={formData.action_taken} disabled className="bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.assigned")}</label>
              <Input value={formData.assigned} disabled className="bg-gray-50" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.note")}</label>
            <textarea
              value={formData.note}
              disabled
              className="w-full h-20 px-3 py-2 border border-gray-200 rounded-md bg-gray-50 resize-none text-gray-400 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.complaint.fields.attachedDocument")}</label>
            {formData.document_upload_filename || formData.attachment_url ? (
              formData.attachment_url ? (
                <p className="text-sm text-gray-700">
                  {t$("frontOffice.complaint.file.existing")}: <a href={formData.attachment_url} target="_blank" rel="noopener noreferrer" className="text-[#4E99AD] hover:underline hover:opacity-80">
                    {formData.document_upload_filename || t$("frontOffice.complaint.file.downloadAttachment")}
                  </a>
                </p>
              ) : (
                <p className="text-sm text-gray-700">{t$("frontOffice.complaint.file.existing")}: {formData.document_upload_filename}</p>
              )
            ) : (
              <div className="text-sm text-gray-400">{t$("frontOffice.complaint.file.noAttachment")}</div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              text={t$("common.back")}
              variant="outlined"
              onClick={() => router.push('/school-admin/front-office/complain')}
              className="px-6 cursor-pointer bg-gray-300 text-gray-700"
            />
          </div>
        </div>
      )}
    </section>
  );
}