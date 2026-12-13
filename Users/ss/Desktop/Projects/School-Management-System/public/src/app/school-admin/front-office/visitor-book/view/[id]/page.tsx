"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { User } from "lucide-react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { getVisitorBookById } from "@/lib/api/front-office/visitor-book";
import { useParams, useRouter } from "next/navigation";
import Spinner from "@/components/ui/Spinner"

export default function ViewVisitorBookPage() {
  const { t: t$ } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [formData, setFormData] = useState({
    purpose: "",
    meeting_with: "",
    visitor_name: "",
    phone: "",
    id_card: "",
    number_of_person: "",
    date: "",
    in_time: "",
    out_time: "",
    note: "",
    document_upload_filename: "",
    attachment_url: "",
    class_name: "",
    section_name: "",
    student_name: "",
    staff_name: "",
  });
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    async function loadVisitor() {
      setPageLoading(true);
      setError(null);
      try {
        if (id) {
          const visitor = await getVisitorBookById(Number(id));
          if (visitor) {
            setFormData({
              purpose: typeof visitor.purpose === "string" ? visitor.purpose : visitor.purpose?.name || "",
              meeting_with: visitor.meeting_with || "",
              visitor_name: visitor.visitor_name || "",
              phone: visitor.phone || "",
              id_card: visitor.id_card || "",
              number_of_person: visitor.number_of_person?.toString() || "",
              date: visitor.date || "",
              in_time: visitor.in_time || "",
              out_time: visitor.out_time || "",
              note: visitor.note || "",
              document_upload_filename: visitor.document_upload_filename || "",
              attachment_url: visitor.attachment_url || "",
              class_name: visitor.student_class_name || "",
              section_name: visitor.student_section_name || "",
              student_name: `${visitor.student_first_name || ""} ${visitor.student_last_name || ""}`.trim(),
              staff_name: `${visitor.staff_first_name || ""} ${visitor.staff_last_name || ""}`.trim(),
            });
          } else {
            setError("No visitor record found for the given ID.");
          }
        }
      } catch {
        setError("Failed to load visitor data. Please try again later.");
      } finally {
        setPageLoading(false);
      }
    }
    loadVisitor();
  }, [id]);

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-2xl w-full">
      <div className="flex items-center mb-4">
        <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
          <User size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.visitorBook.view.title")}</h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.visitorBook.view.subtitle")}</div>
        </div>
      </div>

      {pageLoading ? (
        <div className="flex justify-center items-center min-h-[400px] text-gray-400 text-lg font-medium">
          <Spinner size={40} color="#4E99AD" />
        </div>
      ) : error ? (
        <div className="flex justify-center items-center min-h-[400px] text-red-500 text-lg font-medium">
          {error}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.purpose")}</label>
              <Input value={formData.purpose} disabled className="bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.meetingWith")}</label>
              <Input
                value={formData.meeting_with === "student" ? t$("frontOffice.visitorBook.meetingTypes.student") : formData.meeting_with === "staff" ? t$("frontOffice.visitorBook.meetingTypes.staff") : ""}
                disabled
                className="bg-gray-50"
              />
            </div>
          </div>

          {formData.meeting_with === "student" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.class")}</label>
                <Input value={formData.class_name} disabled className="bg-gray-50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.section")}</label>
                <Input value={formData.section_name} disabled className="bg-gray-50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.student")}</label>
                <Input value={formData.student_name} disabled className="bg-gray-50" />
              </div>
            </div>
          )}

          {formData.meeting_with === "staff" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.staff")}</label>
              <Input value={formData.staff_name} disabled className="bg-gray-50" />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.visitorName")}</label>
              <Input value={formData.visitor_name} disabled className="bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.phone")}</label>
              <Input value={formData.phone} disabled className="bg-gray-50" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.idCard")}</label>
              <Input value={formData.id_card} disabled className="bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.numberOfPersons")}</label>
              <Input value={formData.number_of_person} disabled className="bg-gray-50" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.date")}</label>
              <Input type="date" value={formData.date} disabled className="bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.inTime")}</label>
              <Input type="time" value={formData.in_time} disabled className="bg-gray-50" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.outTime")}</label>
            <Input type="time" value={formData.out_time} disabled className="bg-gray-50" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.note")}</label>
            <textarea
              value={formData.note}
              disabled
              className="w-full h-20 px-3 py-2 border border-gray-200 rounded-md bg-gray-50 resize-none text-sm text-gray-400 bg-gray-50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.attachedDocument")}</label>
            {formData.document_upload_filename || formData.attachment_url ? (
              formData.attachment_url ? (
                <p className="text-sm text-gray-700">
                  {t$("frontOffice.visitorBook.file.existing")}: <a href={formData.attachment_url} target="_blank" rel="noopener noreferrer" className="text-[#4E99AD] hover:underline hover:opacity-80">
                    {formData.document_upload_filename || t$("frontOffice.visitorBook.file.downloadAttachment")}
                  </a>
                </p>
              ) : (
                <p className="text-sm text-gray-700">{t$("frontOffice.visitorBook.file.existing")}: {formData.document_upload_filename}</p>
              )
            ) : (
              <div className="text-sm text-gray-400">{t$("frontOffice.visitorBook.file.noAttachment")}</div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              text={t$("common.back")}
              variant="outlined"
              onClick={() => router.push("/school-admin/front-office/visitor-book")}
              className="px-6 cursor-pointer !bg-[#4E99AD] text-white"
            />
          </div>
        </div>
      )}
    </section>
  );
}
