"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { User, Upload } from "lucide-react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import {
  getVisitorBookById,
  updateVisitorBook,
  getPurposes,
  type Purpose,
  type Class,
  type Section,
  type Student,
  type Staff,
} from "@/lib/api/front-office/visitor-book";
import { listStaffWithRole } from "@/lib/api/human-resource/staff-directory";
import { fetchClasses, fetchSections } from "@/lib/api/academics/classes";
import { listStudents } from "@/lib/api/student-info/student-details";
import { fileToBase64, showErrorToast } from "@/lib/utils";
import toast from "react-hot-toast";
import { useParams, useRouter } from "next/navigation";
import Toast from "@/components/ui/Toast";
import Spinner from "@/components/ui/Spinner"

interface ClassResponse {
  id: number;
  name: string;
  sections: number[];
}

interface SectionResponse {
  id: number;
  name: string;
}

interface SectionApiResponse {
  "sections.": SectionResponse[];
}

interface StudentResponse {
  id: number;
  first_name?: string;
  last_name?: string;
}

interface ListStudentsResponse {
  result?: StudentResponse[];
}

export default function EditVisitorBookPage() {
  const { t: t$ } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [purposes, setPurposes] = useState<Purpose[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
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
    document_upload: "",
    document_upload_filename: "",
    attachment_url: "",
    class_: "",
    section: "",
    student: "",
    staff: "",
  });
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Fetch all necessary data on mount
  useEffect(() => {
    (async () => {
      try {
        setPageLoading(true);
        setError(null);

        const [visitor, purposeData, classData, staffData] = await Promise.all([
          getVisitorBookById(Number(id)),
          getPurposes(),
          fetchClasses(),
          listStaffWithRole(),
        ]);

        if (!visitor) {
          setError(t$("frontOffice.visitorBook.errors.notFound"));
          setPageLoading(false);
          return;
        }

        // Set form data
        const newFormData = {
          purpose: String(visitor.purpose?.id || (typeof visitor.purpose === "string" ? purposeData.find((p: Purpose) => p.name === visitor.purpose)?.id || "" : "")),
          meeting_with: visitor.meeting_with || "",
          visitor_name: visitor.visitor_name || "",
          phone: visitor.phone || "",
          id_card: visitor.id_card || "",
          number_of_person: visitor.number_of_person?.toString() || "",
          date: visitor.date || "",
          in_time: visitor.in_time || "",
          out_time: visitor.out_time || "",
          note: visitor.note || "",
          document_upload: "",
          document_upload_filename: visitor.document_upload_filename || "",
          attachment_url: visitor.attachment_url || "",
          class_: visitor["student."]?.["class_."]?.id ? String(visitor["student."]["class_."].id) : "",
          section: visitor["student."]?.["section."]?.id ? String(visitor["student."]["section."].id) : "",
          student: visitor["student."]?.id ? String(visitor["student."].id) : "",
          staff: visitor["staff."]?.id ? String(visitor["staff."].id) : "",
        };
        setFormData(newFormData);

        // Set purposes
        setPurposes(Array.isArray(purposeData) ? purposeData : purposeData?.result || []);

        // Set classes
        setClasses(
          (Array.isArray(classData) ? classData : classData?.result || []).map((c: ClassResponse) => ({
            id: c.id,
            name: c.name,
            sections: Array.isArray(c.sections) ? c.sections : [],
          }))
        );

        // Set staff
        setStaff(
          (Array.isArray(staffData) ? staffData : staffData?.result || []).map((s: any) => ({
            id: s.id,
            name: `${s.first_name} ${s.last_name}`.trim(),
          }))
        );

        // Fetch sections and students if meeting_with is student
        if (newFormData.meeting_with === "student" && newFormData.class_) {
          const classSections: SectionApiResponse[] = await fetchSections([parseInt(newFormData.class_)]);
          const sectionList = classSections.flatMap((cs) =>
            Array.isArray(cs["sections."])
              ? cs["sections."].map((section) => ({
                  id: section.id,
                  name: section.name || "Unknown",
                }))
              : []
          );
          setSections(Array.from(new Map(sectionList.map((s) => [s.id, s])).values()));

          if (newFormData.section) {
            const studentRes: ListStudentsResponse = await listStudents({
              domain: [
                ["status", "=", "active"],
                ["class_sections.class_", "=", parseInt(newFormData.class_)],
                ["class_sections.section", "=", parseInt(newFormData.section)],
              ],
              page: 1,
            });
            setStudents(
              (Array.isArray(studentRes) ? studentRes : studentRes.result || []).map((s: StudentResponse) => ({
                id: s.id,
                name: `${s.first_name || ""} ${s.last_name || ""}`.trim() || "Unknown",
              }))
            );
          }
        }
      } catch (e) {
        setError(t$("frontOffice.visitorBook.errors.loadFailed"));
      } finally {
        setPageLoading(false);
      }
    })();
  }, [id]);

  // Fetch sections and students when class_ or section changes
  useEffect(() => {
    if (formData.meeting_with !== "student") {
      setSections([]);
      setStudents([]);
      setFormData((prev) => ({ ...prev, class_: "", section: "", student: "" }));
      return;
    }

    (async () => {
      try {
        if (formData.class_) {
          const classSections: SectionApiResponse[] = await fetchSections([parseInt(formData.class_)]);
          const sectionList = classSections.flatMap((cs) =>
            Array.isArray(cs["sections."])
              ? cs["sections."].map((section) => ({
                  id: section.id,
                  name: section.name || "Unknown",
                }))
              : []
          );
          setSections(Array.from(new Map(sectionList.map((s) => [s.id, s])).values()));
        } else {
          setSections([]);
          setFormData((prev) => ({ ...prev, section: "", student: "" }));
        }

        if (formData.section) {
          const studentRes: ListStudentsResponse = await listStudents({
            domain: [
              ["status", "=", "active"],
              ["class_sections.class_", "=", parseInt(formData.class_)],
              ["class_sections.section", "=", parseInt(formData.section)],
            ],
            page: 1,
          });
          setStudents(
            (Array.isArray(studentRes) ? studentRes : studentRes.result || []).map((s: StudentResponse) => ({
              id: s.id,
              name: `${s.first_name || ""} ${s.last_name || ""}`.trim() || "Unknown",
            }))
          );
        } else {
          setStudents([]);
          setFormData((prev) => ({ ...prev, student: "" }));
        }
      } catch (e) {
        console.error("Failed to fetch sections/students:", e);
      }
    })();
  }, [formData.meeting_with, formData.class_, formData.section]);

  const handleSave = async () => {
    if (!formData.visitor_name.trim()) return showErrorToast(t$("common.validationError"), t$("frontOffice.visitorBook.fields.visitorName") + " " + t$("common.isRequired.singular"));
    if (!formData.purpose) return showErrorToast(t$("common.validationError"), t$("frontOffice.visitorBook.fields.purpose") + " " + t$("common.isRequired.singular"));
    if (!formData.meeting_with) return showErrorToast(t$("common.validationError"), t$("frontOffice.visitorBook.fields.meetingWith") + " " + t$("common.isRequired.singular"));
    if (!formData.date) return showErrorToast(t$("common.validationError"), t$("frontOffice.visitorBook.fields.date") + " " + t$("common.isRequired.singular"));
    if (formData.meeting_with === "student") {
      if (!formData.class_) return showErrorToast(t$("common.validationError"), t$("frontOffice.visitorBook.fields.class") + " " + t$("common.isRequired.singular"));
      if (!formData.section) return showErrorToast(t$("common.validationError"), t$("frontOffice.visitorBook.fields.section") + " " + t$("common.isRequired.singular"));
      if (!formData.student) return showErrorToast(t$("common.validationError"), t$("frontOffice.visitorBook.fields.student") + " " + t$("common.isRequired.singular"));
    }
    if (formData.meeting_with === "staff" && !formData.staff) return showErrorToast(t$("common.validationError"), t$("frontOffice.visitorBook.fields.staff") + " " + t$("common.isRequired.singular"));

    setLoading(true);
    try {
      const payload: any = {
        purpose: parseInt(formData.purpose),
        meeting_with: formData.meeting_with as "student" | "staff",
        visitor_name: formData.visitor_name,
        phone: formData.phone || null,
        id_card: formData.id_card || null,
        number_of_person: formData.number_of_person ? parseInt(formData.number_of_person) : null,
        date: formData.date,
        in_time: formData.in_time || null,
        out_time: formData.out_time || null,
        note: formData.note || null,
        ...(formData.document_upload && {
          document_upload: formData.document_upload,
          document_upload_filename: formData.document_upload_filename,
        }),
        ...(formData.meeting_with === "student" && {
          class_: parseInt(formData.class_),
          section: parseInt(formData.section),
          student: parseInt(formData.student),
          staff: null,
        }),
        ...(formData.meeting_with === "staff" && {
          staff: parseInt(formData.staff),
          class_: null,
          section: null,
          student: null,
        }),
      };

      await updateVisitorBook(Number(id), payload);
      toast.custom((t: any) => (
        <Toast type="success" message={t$("frontOffice.visitorBook.messages.updated")} onClose={() => toast.dismiss(t.id)} />
      ));
      router.push("/school-admin/front-office/visitor-book");
    } catch (e: any) {
      showErrorToast(t$("frontOffice.visitorBook.errors.updateFailed"), e?.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    try {
      const base64 = await fileToBase64(file);
      setFormData({ ...formData, document_upload: base64, document_upload_filename: file.name });
      toast.custom((t: any) => (
        <Toast type="success" message="File selected" onClose={() => toast.dismiss(t.id)} />
      ));
    } catch (e) {
      showErrorToast("File upload failed");
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
  };

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-2xl w-full">
      <div className="flex items-center mb-4">
        <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
          <User size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.visitorBook.edit.title")}</h2>
          <p className="text:[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.visitorBook.edit.subtitle")}</p>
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
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.purpose")} <span className="text-red-500">*</span></label>
              <select
                value={formData.purpose}
                onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                className="w-full h-9 rounded-md border border-gray-300 px-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-[#4E99AD]"
              >
                <option value="">{t$("common.select")}</option>
                {purposes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name.length > 20 ? p.name.slice(0, 20) + "…" : p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.meetingWith")} <span className="text-red-500">*</span></label>
              <select
                value={formData.meeting_with}
                onChange={(e) => setFormData({ ...formData, meeting_with: e.target.value, class_: "", section: "", student: "", staff: "" })}
                className="w-full h-9 rounded-md border border-gray-300 px-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-[#4E99AD]"
              >
                <option value="">{t$("common.select")}</option>
                <option value="student">{t$("frontOffice.visitorBook.meetingTypes.student")}</option>
                <option value="staff">{t$("frontOffice.visitorBook.meetingTypes.staff")}</option>
              </select>
            </div>
          </div>
          {formData.meeting_with === "student" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.class")} <span className="text-red-500">*</span></label>
                <select
                  value={formData.class_}
                  onChange={(e) => setFormData({ ...formData, class_: e.target.value, section: "", student: "" })}
                  className="w-full h-9 rounded-md border border-gray-300 px-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-[#4E99AD]"
                >
                  <option value="">{t$("common.select")}</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.section")} <span className="text-red-500">*</span></label>
                <select
                  value={formData.section}
                  onChange={(e) => setFormData({ ...formData, section: e.target.value, student: "" })}
                  className="w-full h-9 rounded-md border border-gray-300 px-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-[#4E99AD]"
                  disabled={!formData.class_}
                >
                  <option value="">{t$("common.select")}</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.student")} <span className="text-red-500">*</span></label>
                <select
                  value={formData.student}
                  onChange={(e) => setFormData({ ...formData, student: e.target.value })}
                  className="w-full h-9 rounded-md border border-gray-300 px-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-[#4E99AD]"
                  disabled={!formData.section}
                >
                  <option value="">{t$("common.select")}</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
          {formData.meeting_with === "staff" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.staff")} <span className="text-red-500">*</span></label>
              <select
                value={formData.staff}
                onChange={(e) => setFormData({ ...formData, staff: e.target.value })}
                className="w-full h-9 rounded-md border border-gray-300 px-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-[#4E99AD]"
              >
                <option value="">{t$("common.select")}</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.visitorName")} <span className="text-red-500">*</span></label>
              <Input
                value={formData.visitor_name}
                onChange={(e) => setFormData({ ...formData, visitor_name: e.target.value })}
                placeholder={t$("frontOffice.visitorBook.placeholders.visitorName")}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.phone")}</label>
              <Input
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder={t$("frontOffice.visitorBook.placeholders.phone")}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.idCard")}</label>
              <Input
                value={formData.id_card}
                onChange={(e) => setFormData({ ...formData, id_card: e.target.value })}
                placeholder={t$("frontOffice.visitorBook.placeholders.idCard")}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.numberOfPersons")}</label>
              <Input
                type="number"
                value={formData.number_of_person}
                onChange={(e) => setFormData({ ...formData, number_of_person: e.target.value })}
                placeholder={t$("frontOffice.visitorBook.placeholders.numberOfPersons")}
                min="1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.date")} <span className="text-red-500">*</span></label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.inTime")}</label>
              <Input
                type="time"
                value={formData.in_time}
                onChange={(e) => setFormData({ ...formData, in_time: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.outTime")}</label>
              <Input
                type="time"
                value={formData.out_time}
                onChange={(e) => setFormData({ ...formData, out_time: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.note")}</label>
            <textarea
              value={formData.note}
              onChange={(e) => setFormData({ ...formData, note: e.target.value })}
              className="w-full h-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#4E99AD] resize-none text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.visitorBook.fields.attachedDocument")}</label>
            {/* {formData.document_upload_filename || formData.attachment_url ? (
              <p className="text-sm text-gray-700 mb-2">
                {t$("frontOffice.visitorBook.file.existing")}: <a href={formData.attachment_url} target="_blank" rel="noopener noreferrer" className="text-[#4E99AD] hover:underline hover:opacity-80">
                  {formData.document_upload_filename || t$("frontOffice.visitorBook.file.downloadAttachment")}
                </a>
              </p>
            ) : (
              <p className="text-sm text-gray-400 mb-2">{t$("frontOffice.visitorBook.file.noAttachment")}</p>
            )} */}
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center ${dragActive ? "border-[#4E99AD] bg-[#4E99AD]/10" : "border-gray-300"}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-sm text-gray-600 mb-2">{t$("frontOffice.visitorBook.file.dragDropHint")}</p>
              <input
                type="file"
                className="hidden"
                id="file-upload"
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
              />
              <label htmlFor="file-upload" className="cursor-pointer text-[#4E99AD] hover:text-[#4E99AD] hover:opacity-80">
                {t$("frontOffice.visitorBook.file.browse")}
              </label>
              {formData.document_upload_filename && (
                <p className="text-sm text-green-600 mt-2">{t$("frontOffice.visitorBook.file.selectedFile", { name: formData.document_upload_filename })}</p>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button text={t$("frontOffice.visitorBook.edit.update")} onClick={handleSave} loading={loading} className="px-6 cursor-pointer !bg-[#4E99AD] text-white" />
            <Button
              text={t$("common.cancel")}
              variant="outlined"
              onClick={() => router.push("/school-admin/front-office/visitor-book")}
              disabled={loading}
              className="px-6 cursor-pointer bg-gray-300 text-gray-700"
            />
          </div>
        </div>
      )}
    </section>
  );
}