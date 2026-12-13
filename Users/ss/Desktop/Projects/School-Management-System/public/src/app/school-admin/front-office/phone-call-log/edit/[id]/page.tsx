"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Phone } from "lucide-react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { getPhoneCallLogById, updatePhoneCallLog } from "@/lib/api/front-office/phone-call-log";
import { showErrorToast } from "@/lib/utils";
import toast from "react-hot-toast";
import { useParams, useRouter } from "next/navigation";
import Toast from "@/components/ui/Toast";
import Spinner from "@/components/ui/Spinner"

function formatDateForInput(value: any) {
  if (!value) return new Date().toISOString().split('T')[0];
  
  if (typeof value === 'string') {
    if (value.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return value;
    }
    try {
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        return d.toISOString().split('T')[0];
      }
    } catch {}
  }
  
  if (typeof value === 'object' && value.year && value.month && value.day) {
    const m = String(value.month).padStart(2, '0');
    const d = String(value.day).padStart(2, '0');
    return `${value.year}-${m}-${d}`;
  }
  
  try {
    const d = new Date(value);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }
  } catch {}
  
  return new Date().toISOString().split('T')[0];
}

export default function EditPhoneCallLogPage() {
  const { t: t$ } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    date: new Date().toISOString().split('T')[0],
    description: "",
    next_follow_up_date: "",
    call_duration: "",
    note: "",
    call_type: "",
  });
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      try {
        setPageLoading(true);
        if (id) {
          const log = await getPhoneCallLogById(Number(id));
          if (log) {
            setFormData({
              name: log.name || "",
              phone: log.phone || "",
              date: formatDateForInput(log.date),
              description: log.description || "",
              next_follow_up_date: formatDateForInput(log.next_follow_up_date),
              call_duration: log.call_duration || "",
              note: log.note || "",
              call_type: log.call_type || "",
            });
          } else {
            toast.custom((t: any) => (
              <Toast
                type="error"
                message={t$("frontOffice.phoneCallLog.errors.loadFailed")}
                onClose={() => toast.dismiss(t.id)}
              />
            ));
          }
        }
      } catch (e: any) {
        console.error('Error loading phone call log:', e);
        showErrorToast(t$("frontOffice.phoneCallLog.errors.loadFailed"), e?.message);
      } finally {
        setPageLoading(false);
      }
    })();
  }, [id]);

  const handleSave = async () => {
    if (!formData.phone.trim()) {
      showErrorToast(t$("common.validationError"), t$("frontOffice.phoneCallLog.fields.phone") + " " + t$("common.isRequired.singular"));
      return;
    }
    if (!formData.date) {
      showErrorToast(t$("common.validationError"), t$("frontOffice.phoneCallLog.fields.date") + " " + t$("common.isRequired.singular"));
      return;
    }
    if (!formData.call_type) {
      showErrorToast(t$("common.validationError"), t$("frontOffice.phoneCallLog.fields.callType") + " " + t$("common.isRequired.singular"));
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: formData.name,
        phone: formData.phone,
        date: formData.date,
        description: formData.description,
        next_follow_up_date: formData.next_follow_up_date,
        call_duration: formData.call_duration,
        note: formData.note,
        call_type: formData.call_type,
      };
      await updatePhoneCallLog(Number(id), payload);
      toast.custom((t: any) => (
        <Toast
          type="success"
          message={t$("frontOffice.phoneCallLog.messages.updated")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      router.push("/school-admin/front-office/phone-call-log");
    } catch (e: any) {
      showErrorToast(t$("frontOffice.phoneCallLog.errors.updateFailed"), e?.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-2xl w-full">
      <div className="flex items-center mb-4">
        <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
          <Phone size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.phoneCallLog.edit.title")}</h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.phoneCallLog.edit.subtitle")}</div>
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
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.name")}</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder={t$("frontOffice.phoneCallLog.placeholders.name")}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.phone")} <span className="text-red-600">*</span></label>
              <Input
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder={t$("frontOffice.phoneCallLog.placeholders.phone")}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.date")} <span className="text-red-600">*</span></label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.nextFollowUpDate")}</label>
              <Input
                type="date"
                value={formData.next_follow_up_date}
                onChange={(e) => setFormData({ ...formData, next_follow_up_date: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.description")}</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full h-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#4E99AD] focus:border-transparent resize-none text-sm"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.callDuration")}</label>
              <Input
                value={formData.call_duration}
                onChange={(e) => setFormData({ ...formData, call_duration: e.target.value })}
                placeholder=""
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.callType")} <span className="text-red-600">*</span></label>
              <div className="flex items-center gap-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="call_type"
                    value="incoming"
                    checked={formData.call_type === "incoming"}
                    onChange={(e) => setFormData({ ...formData, call_type: e.target.value })}
                    className="mr-2"
                    required
                  />
                  {t$("frontOffice.phoneCallLog.callType.incoming")}
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="call_type"
                    value="outgoing"
                    checked={formData.call_type === "outgoing"}
                    onChange={(e) => setFormData({ ...formData, call_type: e.target.value })}
                    className="mr-2"
                    required
                  />
                  {t$("frontOffice.phoneCallLog.callType.outgoing")}
                </label>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.note")}</label>
            <textarea
              value={formData.note}
              onChange={(e) => setFormData({ ...formData, note: e.target.value })}
              className="w-full h-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#4E99AD] focus:border-transparent resize-none text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button
              text={t$("frontOffice.phoneCallLog.edit.update")}
              onClick={handleSave}
              loading={loading}
              className="px-6 cursor-pointer !bg-[#4E99AD] text-white"
            />
            <Button
              text={t$("common.cancel")}
              variant="outlined"
              onClick={() => router.push('/school-admin/front-office/phone-call-log')}
              disabled={loading}
              className="px-6 cursor-pointer bg-gray-300 text-gray-700"
            />
          </div>
        </div>
      )}
    </section>
  );
}