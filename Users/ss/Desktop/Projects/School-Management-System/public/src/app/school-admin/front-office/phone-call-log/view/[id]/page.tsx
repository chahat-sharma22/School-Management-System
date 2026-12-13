"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Phone } from "lucide-react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { getPhoneCallLogById } from "@/lib/api/front-office/phone-call-log";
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

export default function ViewPhoneCallLogPage() {
  const { t: t$ } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    date: "",
    description: "",
    next_follow_up_date: "",
    call_duration: "",
    note: "",
    call_type: "",
  });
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
          }
        }
      } catch (e: any) {
        console.error('Error loading phone call log:', e);
      } finally {
        setPageLoading(false);
      }
    })();
  }, [id]);

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-2xl w-full">
      <div className="flex items-center mb-4">
        <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
          <Phone size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.phoneCallLog.view.title")}</h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.phoneCallLog.view.subtitle")}</div>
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
              <Input value={formData.name} disabled className="bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.phone")}</label>
              <Input value={formData.phone} disabled className="bg-gray-50" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.date")}</label>
              <Input type="date" value={formData.date} disabled className="bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.nextFollowUpDate")}</label>
              <Input type="date" value={formData.next_follow_up_date} disabled className="bg-gray-50" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.description")}</label>
            <textarea
              value={formData.description}
              disabled
              className="w-full h-20 px-3 py-2 border border-gray-200 rounded-md bg-gray-50 text-sm text-gray-400"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.callDuration")}</label>
              <Input value={formData.call_duration} disabled className="bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.callType")}</label>
              <div className="text-sm text-gray-400 capitalize">{formData.call_type || t$("frontOffice.phoneCallLog.callType.none")}</div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.phoneCallLog.fields.note")}</label>
            <textarea
              value={formData.note}
              disabled
              className="w-full h-20 px-3 py-2 border border-gray-200 rounded-md bg-gray-50 resize-none text-sm text-gray-400"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button
              text={t$("common.back")}
              variant="outlined"
              onClick={() => router.push('/school-admin/front-office/phone-call-log')}
              className="px-6 cursor-pointer bg-gray-300 text-gray-700"
            />
          </div>
        </div>
      )}
    </section>
  );
}