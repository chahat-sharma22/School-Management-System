"use client";

import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useRouter, useParams } from "next/navigation";
import { MessageSquare } from "lucide-react";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { toast } from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { getPostalReceiveById } from "@/lib/api/front-office/postal-receive";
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

export default function ViewPostalReceivePage() {
  const { t: t$ } = useTranslation();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  
  const [pageLoading, setPageLoading] = useState(true);
  const [formData, setFormData] = useState({
    reference_no: "",
    from_title: "",
    address: "",
    note: "",
    to_title: "",
    date: "",
    document_upload_filename: "",
    attachment_url: "",
  });

  useEffect(() => {
    if (id) {
      loadPostalReceive();
    }
  }, [id]);

  const loadPostalReceive = async () => {
    try {
      setPageLoading(true);
      const data = await getPostalReceiveById(Number(id));
      if (data) {
        setFormData({
          reference_no: data.reference_no || "",
          from_title: data.from_title || "",
          address: data.address || "",
          note: data.note || "",
          to_title: data.to_title || "",
          date: formatDateForInput(data.date) || "",
          document_upload_filename: data.attachment_filename || data.document_upload_filename || "",
          attachment_url: data.attachment_url || "",
        });
      } else {
        toast.custom((t) => (
          <Toast
            type="error"
            message={t$("common.error")}
            subText={t$("frontOffice.postalReceive.errors.notFound")}
            onClose={() => toast.dismiss(t.id)}
          />
        ));
        router.push("/school-admin/front-office/postal-receive");
      }
    } catch (error: any) {
      console.error("Error loading postal receive:", error);
      toast.custom((t) => (
        <Toast
          type="error"
          message={t$("frontOffice.postalReceive.errors.loadFailed")}
          subText={error.message || t$("common.unexpectedError")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      router.push("/school-admin/front-office/postal-receive");
    } finally {
      setPageLoading(false);
    }
  };

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-2xl w-full">
      <div className="flex items-center mb-4">
        <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
          <MessageSquare size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.postalReceive.view.title")}</h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.postalReceive.view.subtitle")}</div>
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
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.postalReceive.fields.fromTitle")}</label>
              <Input
                value={formData.from_title}
                disabled
                className="bg-gray-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.postalReceive.fields.referenceNo")}</label>
              <Input
                value={formData.reference_no}
                disabled
                className="bg-gray-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.postalReceive.fields.toTitle")}</label>
              <Input
                value={formData.to_title}
                disabled
                className="bg-gray-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.postalReceive.fields.date")}</label>
              <Input
                type="date"
                value={formData.date}
                disabled
                className="bg-gray-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.postalReceive.fields.address")}</label>
            <textarea
              value={formData.address}
              disabled
              className="w-full h-20 px-3 py-2 border border-gray-200 rounded-md bg-gray-50 resize-none text-gray-400 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.postalReceive.fields.note")}</label>
            <textarea
              value={formData.note}
              disabled
              className="w-full h-20 px-3 py-2 border border-gray-200 rounded-md bg-gray-50 resize-none text-gray-400 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.postalReceive.fields.attachedDocument")}</label>
            {formData.attachment_url || formData.document_upload_filename ? (
              formData.attachment_url ? (
                <p className="text-sm text-gray-700">
                  {t$("frontOffice.postalReceive.file.existing")}: <a href={formData.attachment_url} target="_blank" rel="noopener noreferrer" className="text-[#4E99AD] hover:underline hover:opacity-80">
                    {formData.document_upload_filename || t$("frontOffice.postalReceive.file.downloadAttachment")}
                  </a>
                </p>
              ) : (
                <p className="text-sm text-gray-700">{t$("frontOffice.postalReceive.file.existing")}: {formData.document_upload_filename}</p>
              )
            ) : (
              <div className="text-sm text-gray-400">{t$("frontOffice.postalReceive.file.noAttachment")}</div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              text={t$("common.back")}
              variant="outlined"
              onClick={() => router.push("/school-admin/front-office/postal-receive")}
              className="px-6 cursor-pointer !bg-[#4E99AD] text-white"
            />
          </div>
        </div>
      )}
    </section>
  );
}