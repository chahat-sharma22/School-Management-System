"use client";

import React, { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { User } from "lucide-react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import toast from "react-hot-toast";
import { useParams, useRouter } from "next/navigation";
import Toast from "@/components/ui/Toast";
import Confirmation from "@/components/ui/ConfirmModal";
import {
  getAdmissionEnquiryById,
  getAdmissionEnquiryFollowUps,
  createAdmissionEnquiryFollowUp,
  deleteAdmissionEnquiryFollowUp,
  AdmissionEnquiryFollowUp,
} from "@/lib/api/front-office/admission-enquiry";
import { FaPhone, FaRegClock } from "react-icons/fa";
import { RiDeleteBin5Fill } from "react-icons/ri";

// Vertical Timeline Component Interface
interface TimelineItem {
  id: string;
  date: string;
  title: string;
  content: string[];
  onDelete?: () => void;
}

interface VerticalTimelineProps {
  items: TimelineItem[];
  className?: string;
}

function VerticalTimeline({ items, className = "" }: VerticalTimelineProps) {
  return (
    <div className={`relative ${className}`}>
      {items.map((item, index) => (
        <div key={item.id} className="relative mb-4 last:mb-0">
          <div className="flex">
            {/* Left side: Date badge and timeline dot on vertical line */}
            <div className="relative flex flex-col items-center mr-4">
              {/* Date Badge */}
              <div className="bg-[#4E99AD] text-white text-xs font-medium px-2 py-1 rounded mb-2 whitespace-nowrap">
                {item.date}
              </div>

              {/* Timeline Dot */}
              <div className="w-8 h-8 bg-[#4E99AD] rounded-full flex items-center justify-center flex-shrink-0 z-10">
                <FaPhone className="text-white w-4 h-4 rotate-90" />
              </div>

              {/* Vertical Line extending down */}
              {index < items.length && (
                <div
                  className="w-0.5 bg-[#4E99AD] flex-1 mt-2"
                  style={{ minHeight: "60px" }}
                />
              )}
            </div>

            {/* Content Card */}
            <div className="flex-1 bg-gray-100 rounded-lg p-4 relative mt-8">
              {/* Header with Title and Delete Button */}
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[#4E99AD] font-medium text-sm">{item.title}</h3>
                {item.onDelete && (
                  <button
                    onClick={item.onDelete}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                    aria-label="Delete item"
                  >
                    <RiDeleteBin5Fill
                      size={22}
                      className="text-gray-400 hover:text-red-700 cursor-pointer"
                    />
                  </button>
                )}
              </div>

              {/* Content */}
              <div className="space-y-1">
                {item.content.map((line, lineIndex) => (
                  <p key={lineIndex} className="text-gray-700 text-sm">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      ))}

      <div className="flex">
        <div className="flex flex-col items-center ml-8">
          <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
            <FaRegClock className="text-gray-600 w-4 h-4" />
          </div>
        </div>
      </div>
    </div>
  );
}

const TruncatedText: React.FC<{
  value: string;
  maxWidth: string;
  className?: string;
}> = ({ value, maxWidth, className = "" }) => {
  const [isTruncated, setIsTruncated] = useState(false);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkTruncation = () => {
      if (textRef.current) {
        setIsTruncated(textRef.current.scrollWidth > textRef.current.offsetWidth);
      }
    };
    checkTruncation();
    window.addEventListener("resize", checkTruncation);
    return () => window.removeEventListener("resize", checkTruncation);
  }, [value]);

  return (
    <div className={`relative group ${maxWidth}`}>
      <div
        ref={textRef}
        className={`text-[13.5px] text-gray-600 truncate ${className}`}
      >
        {value}
      </div>
      {isTruncated && (
        <div className="absolute hidden group-hover:block bg-gray-800 text-white text-xs rounded p-2 z-10 max-w-[300px] break-words shadow-lg top-full left-0 mt-1">
          {value}
        </div>
      )}
    </div>
  );
};

// ⬇️ Removed export here
const formatDateToDDMMYYYY = (
  dateStr: string | { year: number; month: number; day: number } | undefined
): string => {
  if (!dateStr) return "N/A";
  let date: Date;
  if (typeof dateStr === "object" && dateStr.year && dateStr.month && dateStr.day) {
    date = new Date(dateStr.year, dateStr.month - 1, dateStr.day);
  } else if (typeof dateStr === "string") {
    date = new Date(dateStr);
  } else {
    return "N/A";
  }
  if (isNaN(date.getTime())) return "N/A";
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

// ⬇️ Only default export is the page
export default function FollowUpAdmissionEnquiryPage() {
  const { t: t$ } = useTranslation();
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    source: "",
    class_enquiry: "",
    email: "",
    address: "",
    reference: "",
    assigned_staff: "",
    date: "",
    last_follow_up_date: "",
    next_follow_up_date: "",
    number_of_child: "",
    note: "",
    created_by: "",
    follow_up_date: "",
    response: "",
    status: "active" as "active" | "passive" | "dead" | "won" | "lost",
  });

  const [summaryData, setSummaryData] = useState({
    next_follow_up_date: "",
    note: "",
  });

  const [followUpRecords, setFollowUpRecords] = useState<AdmissionEnquiryFollowUp[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedFollowUpId, setSelectedFollowUpId] = useState<number | null>(null);
  const router = useRouter();
  const { id } = useParams();
  const enquiryId = parseInt(id as string, 10);

  // Function to fetch and update enquiry and follow-up data
  const fetchData = async () => {
    try {
      // Fetch enquiry info
      const enquiryData = await getAdmissionEnquiryById(enquiryId);
      if (enquiryData) {
        const today = new Date().toISOString().split("T")[0];
        setFormData({
          name: enquiryData.name || "",
          phone: enquiryData.phone || "",
          source: enquiryData["source."]?.name || "",
          class_enquiry: enquiryData["class_enquiry."]?.name || "",
          email: enquiryData.email || "",
          address: enquiryData.address || "",
          reference: enquiryData["reference."]?.name || "",
          assigned_staff: enquiryData["assigned_staff."]
            ? `${enquiryData["assigned_staff."].first_name} ${
                enquiryData["assigned_staff."].last_name || ""
              }`.trim()
            : "",
          date: enquiryData.date
            ? typeof enquiryData.date === "object"
              ? `${enquiryData.date.year}-${String(enquiryData.date.month).padStart(
                  2,
                  "0"
                )}-${String(enquiryData.date.day).padStart(2, "0")}`
              : enquiryData.date.split("T")[0]
            : "",
          last_follow_up_date: enquiryData.last_follow_up_date
            ? typeof enquiryData.last_follow_up_date === "object"
              ? `${enquiryData.last_follow_up_date.year}-${String(
                  enquiryData.last_follow_up_date.month
                ).padStart(2, "0")}-${String(
                  enquiryData.last_follow_up_date.day
                ).padStart(2, "0")}`
              : enquiryData.last_follow_up_date.split("T")[0]
            : "",
          next_follow_up_date: "",
          number_of_child: enquiryData.number_of_child
            ? String(enquiryData.number_of_child)
            : "",
          note: "",
          created_by: enquiryData.created_by || "",
          follow_up_date: today,
          response: "",
          status: enquiryData.status || "active",
        });
        setSummaryData({
          next_follow_up_date: enquiryData.next_follow_up_date
            ? typeof enquiryData.next_follow_up_date === "object"
              ? `${enquiryData.next_follow_up_date.year}-${String(
                  enquiryData.next_follow_up_date.month
                ).padStart(2, "0")}-${String(
                  enquiryData.next_follow_up_date.day
                ).padStart(2, "0")}`
              : enquiryData.next_follow_up_date.split("T")[0]
            : "",
          note: enquiryData.note || "",
        });
      }

      // Fetch follow-up timeline records
      const followUps = await getAdmissionEnquiryFollowUps(enquiryId);
      setFollowUpRecords(followUps);
    } catch (e) {
      console.error("Error fetching data:", e);
    }
  };

  useEffect(() => {
    fetchData();
  }, [enquiryId]);

  const handleSave = async () => {
    const missingFields: string[] = [];
    if (!formData.follow_up_date) {
      missingFields.push(t$("frontOffice.admissionEnquiry.fields.followUpDate"));
    }
    if (!formData.next_follow_up_date) {
      missingFields.push(t$("frontOffice.admissionEnquiry.fields.nextFollowUpDate"));
    }
    if (!formData.response) {
      missingFields.push(t$("frontOffice.admissionEnquiry.fields.response"));
    }

    if (missingFields.length > 0) {
      const subText =
        missingFields.length === 1
          ? `${missingFields[0]} is required`
          : `${missingFields.slice(0, -1).join(", ")} and ${
              missingFields.slice(-1)[0]
            } are required`;
      toast.custom((t) => (
        <Toast
          type="error"
          message={t$("common.validationError")}
          subText={subText}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      return;
    }

    setLoading(true);
    try {
      const payload: Omit<AdmissionEnquiryFollowUp, "id"> = {
        enquiry: enquiryId,
        follow_up_date: formData.follow_up_date,
        next_follow_up_date: formData.next_follow_up_date,
        response: formData.response,
        note: formData.note || undefined,
        status_after_followup: formData.status,
        active: true,
      };
      await createAdmissionEnquiryFollowUp(payload);

      // Update summary data
      setSummaryData({
        next_follow_up_date: formData.next_follow_up_date,
        note: formData.note,
      });

      // Refresh enquiry and follow-up data
      await fetchData();

      // Reset form fields
      const today = new Date().toISOString().split("T")[0];
      setFormData((prev) => ({
        ...prev,
        follow_up_date: today,
        next_follow_up_date: "",
        response: "",
        note: "",
      }));

      toast.custom((t) => (
        <Toast
          type="info"
          message={t$("frontOffice.admissionEnquiry.messages.followUpCreated")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } catch (e: any) {
      console.error("API Error:", JSON.stringify(e, null, 2));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFollowUp = async () => {
    if (!selectedFollowUpId) return;
    setLoading(true);
    try {
      await deleteAdmissionEnquiryFollowUp(selectedFollowUpId);
      await fetchData();
      toast.custom((t) => (
        <Toast
          type="info"
          message={t$("frontOffice.admissionEnquiry.messages.followUpDeleted")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } catch (e: any) {
      console.error("Delete follow-up error:", JSON.stringify(e, null, 2));
      toast.custom((t) => (
        <Toast
          type="error"
          message={t$("frontOffice.admissionEnquiry.messages.deleteFailed")}
          subText={e?.message || t$("common.unexpectedError")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setLoading(false);
      setShowDeleteConfirm(false);
      setSelectedFollowUpId(null);
    }
  };

  const formatFollowUpDate = (dateObj: any) => {
    return formatDateToDDMMYYYY(dateObj);
  };

  // Map followUpRecords to TimelineItem format
  const timelineItems: TimelineItem[] = followUpRecords.map((f) => ({
    id: f.id!.toString(),
    date: formatFollowUpDate(f.follow_up_date),
    title: `${f.followed_by || "Unknown"}`,
    content: [`${f.response || ""}`, `${f.note || ""}`],
    onDelete: () => {
      setSelectedFollowUpId(f.id!);
      setShowDeleteConfirm(true);
    },
  }));

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-2xl w-full min-h-screen flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <User size={28} />
          </div>
          <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.admissionEnquiry.followUp.title")}</h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.admissionEnquiry.followUp.subtitle")}</div>
          </div>
        </div>
        <Button
          text={t$("common.back")}
          variant="outlined"
          onClick={() => router.push("/school-admin/front-office/admission-enquiry")}
          disabled={loading}
          className="px-6 h-10 cursor-pointer !bg-[#4E99AD] text-white"
        />
      </div>

      {/* Form Inputs Section (Single Row) */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-800">{t$("frontOffice.admissionEnquiry.followUp.addTitle")}</h3>
        <div className="flex flex-col lg:flex-row flex-wrap gap-4 lg:gap-6">
          <div className="flex-0 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.followUpDate")} <span className="text-red-500">*</span></label>
            <Input
              type="date"
              value={formData.follow_up_date}
              onChange={(e) => setFormData({ ...formData, follow_up_date: e.target.value })}
              className="w-full h-10"
            />
          </div>
          <div className="flex-0 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.nextFollowUpDate")} <span className="text-red-500">*</span></label>
            <Input
              type="date"
              value={formData.next_follow_up_date}
              onChange={(e) => setFormData({ ...formData, next_follow_up_date: e.target.value })}
              className="w-full h-10"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.response")} <span className="text-red-500">*</span></label>
            <textarea
              value={formData.response}
              onChange={(e) => setFormData({ ...formData, response: e.target.value })}
              className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#4E99AD] resize-none text-sm"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.note")}</label>
            <textarea
              value={formData.note}
              onChange={(e) => setFormData({ ...formData, note: e.target.value })}
              className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#4E99AD] resize-none text-sm"
            />
          </div>
          <div className="flex items-end pb-2">
            <Button
              text={t$("common.save")}
              onClick={handleSave}
              loading={loading}
              className="px-6 h-10 cursor-pointer !bg-[#4E99AD] text-white"
            />
          </div>
        </div>
      </div>

      {/* Timeline and Summary Sections */}
      <div className="grid grid-cols-2 lg:grid-cols-[1fr,300px] gap-6">
        {/* Follow Up Timeline Section (Left) */}
        <div className="space-y-4 min-w-0">
          <h3 className="text-lg font-semibold text-gray-800 sticky top-0 bg-white z-10 py-2">{t$("frontOffice.admissionEnquiry.followUp.timeline", { name: formData.name })}</h3>
          {timelineItems.length === 0 ? (
            <div className="flex">
            <div className="flex flex-col items-center ml-8">
              <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
              <FaRegClock className="text-gray-600 w-4 h-4" />
              </div>
            </div>
          </div>
          ) : (
            <VerticalTimeline items={timelineItems} className="mt-4 max-h-[500px] overflow-y-auto" />
          )}
        </div>

        {/* Enquiry Summary Section (Right) */}
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 shadow-sm h-fit min-h-[400px]">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">{t$("frontOffice.admissionEnquiry.followUp.summary")}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t$("frontOffice.admissionEnquiry.fields.assigned")}</label>
              <Input value={formData.assigned_staff} disabled className="bg-gray-100 w-full text-[13.5px]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.status")} <span className="text-red-500">*</span></label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full h-9 rounded-md border border-gray-300 px-3 py-1 text-[13.5px] focus:outline-none focus:ring-1 focus:ring-[#4E99AD] focus:border-transparent bg-white"
              >
                <option value="active">{t$("frontOffice.admissionEnquiry.status.active")}</option>
                <option value="passive">{t$("frontOffice.admissionEnquiry.status.passive")}</option>
                <option value="dead">{t$("frontOffice.admissionEnquiry.status.dead")}</option>
                <option value="won">{t$("frontOffice.admissionEnquiry.status.won")}</option>
                <option value="lost">{t$("frontOffice.admissionEnquiry.status.lost")}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t$("frontOffice.admissionEnquiry.fields.phone")}</label>
              <Input value={formData.phone} disabled className="bg-gray-100 w-full text-[13.5px]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t$("frontOffice.admissionEnquiry.fields.reference")}</label>
              <Input value={formData.reference} disabled className="bg-gray-100 w-full text-[13.5px]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t$("frontOffice.admissionEnquiry.fields.source")}</label>
              <Input value={formData.source} disabled className="bg-gray-100 w-full text-[13.5px]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t$("frontOffice.admissionEnquiry.fields.email")}</label>
              <Input value={formData.email} disabled className="bg-gray-100 w-full text-[13.5px]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t$("frontOffice.admissionEnquiry.fields.address")}</label>
              <Input value={formData.address} disabled className="bg-gray-100 w-full text-[13.5px]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t$("frontOffice.admissionEnquiry.fields.class")}</label>
              <Input value={formData.class_enquiry} disabled className="bg-gray-100 w-full text-[13.5px]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t$("frontOffice.admissionEnquiry.fields.numberOfChild")}</label>
              <Input value={formData.number_of_child} disabled className="bg-gray-100 w-full text-[13.5px]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t$("frontOffice.admissionEnquiry.fields.enquiryDate")}</label>
              <Input value={formatDateToDDMMYYYY(formData.date)} disabled className="bg-gray-100 w-full text-[13.5px]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t$("frontOffice.admissionEnquiry.fields.lastFollowUpDate")}</label>
              <Input value={formatDateToDDMMYYYY(formData.last_follow_up_date)} disabled className="bg-gray-100 w-full text-[13.5px]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t$("frontOffice.admissionEnquiry.fields.nextFollowUpDate")}</label>
              <Input value={formatDateToDDMMYYYY(summaryData.next_follow_up_date)} disabled className="bg-gray-100 w-full text-[13.5px]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t$("frontOffice.admissionEnquiry.fields.note")}</label>
              <Input value={summaryData.note} disabled className="bg-gray-100 w-full text-[13.5px]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">{t$("frontOffice.admissionEnquiry.fields.createdBy")}</label>
              <Input value={formData.created_by} disabled className="bg-gray-100 w-full text-[13.5px]" />
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal for Delete */}
      <Confirmation
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setSelectedFollowUpId(null);
        }}
        onConfirm={handleDeleteFollowUp}
        title={t$("frontOffice.admissionEnquiry.followUp.deleteTitle")}
        message={t$("frontOffice.admissionEnquiry.followUp.deleteMessage")}
        confirmLabel={t$("common.confirmDelete")}
        cancelLabel={t$("common.cancel")}
        type="delete"
      />
    </section>
  );
}