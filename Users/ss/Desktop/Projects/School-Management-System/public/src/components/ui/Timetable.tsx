"use client";
import React, { useState, useEffect } from "react";
import Toast from "./Toast";
import { toast } from "react-hot-toast";
import { usePathname } from "next/navigation";
import LessonPlanDialog from "@/shared/components/school-admin/student/lessonPlanDialog/page";
import { LessonPlanEntry } from "@/shared/services/student/lesson-plan/page";
import {
  FaBook,
  FaClock,
  FaUser,
  FaDoorClosed,
} from "react-icons/fa";
import { Menu } from "lucide-react";
export interface TimetableItem {
  subject: string;
  code?: string;
  timeFrom: string;
  timeTo: string;
  teacher?: string;
  room_no?: string;
  interval?: number;
  raw?: LessonPlanEntry;
}
export interface TimetableProps {
  timetable: Record<string, TimetableItem[]>;
  title?: string;
  itemLabel?: string;
  className?: string;
  viewMode?: "card" | "grid";
  onViewModeChange?: (mode: "card" | "grid") => void;
}
interface LessonPlanData {
  id: number;
  class: string;
  time_to: string;
  time_from: string;
  subject: string;
  date: string;
  lesson: string;
  topic: string;
  subTopic: string;
  generalObjectives?: string;
  teachingMethod?: string;
  previousKnowledge?: string;
  comprehensiveQuestions?: string;
  presentation?: string;
}
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
// ---------- Card Item ----------
const TimetableCard = ({ item }: { item: TimetableItem }) => (
  <div className="bg-[#4E99AD]/10 border border-[#4E99AD]/20 rounded-md p-3 mb-2 transition-all h-[150px] flex flex-col justify-between">
    <div>
      <div className="flex items-center mb-1 text-gray-800 font-semibold text-sm">
        <FaBook className="mr-2 text-[#4E99AD]" />
        <span>
          {item.subject}{" "}
          {item.code && (
            <span className="text-gray-500 text-xs ml-1">({item.code})</span>
          )}
        </span>
      </div>
      <div className="flex items-center text-gray-700 text-sm mb-1">
        <FaClock className="mr-2 text-[#4E99AD]" />
        <span>
          {item.timeFrom} - {item.timeTo}
        </span>
      </div>
      <div className="flex items-center text-gray-700 text-sm mb-1">
        <FaUser className="mr-2 text-[#4E99AD]" />
        <span>{item.teacher}</span>
      </div>
    </div>
    {item.room_no && (
      <div className="flex items-center text-gray-700 text-sm mt-auto">
        <FaDoorClosed className="mr-2 text-[#4E99AD]" />
        <span>Room No.: {item.room_no}</span>
      </div>
    )}
  </div>
);
// ---------- Card View ----------
const TimetableCardView = ({
  timetable,
}: {
  timetable: Record<string, TimetableItem[]>;
}) => (
  <div className="overflow-x-auto">
    <div className="grid grid-cols-7 gap-16 min-w-[1750px] px-2">
      {DAYS.map((day) => {
        const items = timetable[day] || [];
        return (
          <div
            key={day}
            className="bg-white border border-gray-200 shadow-sm min-w-[250px]"
          >
            <div className="p-3 border-b bg-gray-100 text-gray-800 font-semibold text-sm text-center">
              {day}
            </div>
            <div className="p-2 overflow-y-auto max-h-[80vh]">
              {items.length > 0 ? (
                items.map((item, index) => (
                  <TimetableCard key={index} item={item} />
                ))
              ) : (
                <div
                  className={`text-center text-xs italic py-4 ${
                    day === "Sunday" ? "text-red-500" : "text-gray-400"
                  }`}
                >
                  {day === "Sunday" ? "Not Scheduled" : "No Classes"}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  </div>
);
// ---------- Helpers ----------
function getTimeSlots(timetable: Record<string, TimetableItem[]>) {
  const slots = new Set<string>();
  Object.values(timetable).forEach((items) =>
    items.forEach((item) => slots.add(item.timeFrom))
  );
  return Array.from(slots).sort((a, b) => a.localeCompare(b));
}
// ---------- Grid View ----------
const TimetableGrid: React.FC<{
  timetable: Record<string, TimetableItem[]>;
  onPeriodClick: (period: TimetableItem) => void;
}> = ({ timetable, onPeriodClick }) => {
  const timeSlots = getTimeSlots(timetable);
  const pathname = usePathname();

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-100 overflow-x-auto">
      <table className="w-full min-w-[800px]">
        <thead>
          <tr className="bg-gray-100">
            <th className="px-4 py-3 text-sm font-semibold text-center text-gray-700 border-b">
              Time
            </th>
            {DAYS.map((day) => (
              <th
                key={day}
                className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border-b border-l"
              >
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {timeSlots.map((time) => (
            <tr key={time}>
              <td className="px-3 py-3 text-sm text-center font-medium text-gray-500 border-b border-gray-200">
                {time}
              </td>
              {DAYS.map((day) => {
                const period = (timetable[day] || []).find(
                  (p) => p.timeFrom === time
                );

                return (
                  <td
                    key={`${day}-${time}`}
                    className="px-2 py-3 border-b border-l border-gray-200 align-top relative"
                  >
                    {period ? (
                      <div className="relative bg-[#4E99AD]/10 border border-[#4E99AD]/20 rounded p-3 text-sm min-h-[90px]">
                        {/* Menu icon – always visible, top-right */}
                        {pathname === "/school-admin/student/lesson-plan" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onPeriodClick(period);
                            }}
                            className="absolute top-2 right-2 text-gray-600 hover:text-gray-900 transition z-10"
                            title="View Lesson Plan"
                          >
                            <Menu className="w-5 h-5" />
                          </button>
                        )}

                        {/* Subject + Code on the same line */}
                        <div className="font-semibold text-[#4E99AD] mb-1 pr-8">
                          {period.subject}{" "}
                          {period.code && (
                            <span className="text-[#4E99AD] opacity-80">
                              ({period.code})
                            </span>
                          )}
                        </div>

                        {/* Teacher */}
                        {period.teacher && (
                          <div className="text-gray-600 text-xs">
                            {period.teacher}
                          </div>
                        )}

                        {/* Time */}
                        <div className="text-gray-500 text-xs mt-1">
                          {period.timeFrom} - {period.timeTo}
                        </div>

                        {/* Room */}
                        {period.room_no && (
                          <div className="text-gray-500 text-xs mt-1">
                            Room: {period.room_no}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="h-24 flex items-center justify-center text-gray-400 text-xs italic">
                        Free
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
// ---------- Print Hook ----------
const usePrint = (data: Record<string, TimetableItem[]>, title: string) => {
  return () => {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "none";
    document.body.appendChild(iframe);
    const doc = iframe.contentDocument!;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 1.5cm; }
            h1 { text-align: center; font-size: 22px; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
            th, td { border: 1px solid #000; padding: 10px; text-align: center; font-size: 14px; }
            th { background: #f0f0f0; font-weight: bold; }
            @page { margin: 1cm; }
          </style>
        </head>
        <body>
          <h1>${title}</h1>
    `);
    Object.entries(data).forEach(([day, items]) => {
      if (!items.length) return;
      doc.write(`
        <h2>${day}</h2>
        <table>
          <thead>
            <tr><th>Subject</th><th>Time</th><th>Teacher</th><th>Room No.</th></tr>
          </thead><tbody>
      `);
      items.forEach((i) => {
        doc.write(`
          <tr>
            <td>${i.subject} ${i.code ? `(${i.code})` : ""}</td>
            <td>${i.timeFrom} - ${i.timeTo}</td>
            <td>${i.teacher}</td>
            <td>${i.room_no || "-"}</td>
          </tr>
        `);
      });
      doc.write(`</tbody></table>`);
    });
    doc.write(`</body></html>`);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => iframe.remove(), 1000);
    }, 300);
  };
};
// ---------- Main Component ----------
const Timetable: React.FC<TimetableProps> = ({
  timetable,
  title = "",
  className = "",
  viewMode: viewModeProp,
  onViewModeChange,
}) => {
  const [viewMode, setViewMode] = useState<"card" | "grid">(
    viewModeProp || "grid"
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<TimetableItem | null>(
    null
  );
  const [selectedLessonPlanData, setSelectedLessonPlanData] =
    useState<LessonPlanData | null>(null);
  const print = usePrint(timetable, title);
  useEffect(() => {
    if (viewModeProp && viewModeProp !== viewMode) setViewMode(viewModeProp);
  }, [viewModeProp]);
  const handleToggle = (mode: "card" | "grid") => {
    setViewMode(mode);
    onViewModeChange?.(mode);
  };
  const handlePeriodClick = (period: TimetableItem) => {
    if (!period.raw) {
      toast.error("Lesson plan not available");
      return;
    }
    const raw = period.raw;
    const data: LessonPlanData = {
      id: raw.id,
      class: raw.class_?.toString() || "Unknown",
      subject: raw.subject.name,
      time_from: raw.time_from,
      time_to: raw.time_to,
      lesson: raw.lesson || "Not specified",
      topic: raw.topic || "Not specified",
      subTopic: raw.sub_topic || raw.subject.code || "—",
      generalObjectives: raw.general_objectives || "Not provided",
      teachingMethod: raw.teaching_method || "Not specified",
      previousKnowledge: raw.previous_knowledge || "Not specified",
      comprehensiveQuestions: raw.comprehensive_questions || "Not specified",
      presentation: raw.presentation || "Not specified",
      date: new Date().toString(),
    };
    setSelectedPeriod(period);
    setSelectedLessonPlanData(data);
    setDialogOpen(true);
  };
  return (
    <div className={`p-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-semibold text-gray-800">{title}</h2>
        <div className="flex gap-2 bg-gray-100 rounded-lg p-1">
          <button
            onClick={print}
            className="px-3 py-2 text-gray-700 hover:bg-white hover:shadow-sm rounded transition text-sm"
          >
            🖨️ Print
          </button>
          <button
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
              viewMode === "grid"
                ? "bg-white text-[#4E99AD] shadow-sm"
                : "text-gray-500 hover:text-gray-800"
            }`}
            onClick={() => handleToggle("grid")}
          >
            Grid View
          </button>
          <button
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
              viewMode === "card"
                ? "bg-white text-[#4E99AD] shadow-sm"
                : "text-gray-500 hover:text-gray-800"
            }`}
            onClick={() => handleToggle("card")}
          >
            Card View
          </button>
        </div>
      </div>
      {/* Views */}
      {viewMode === "grid" ? (
        <TimetableGrid timetable={timetable} onPeriodClick={handlePeriodClick} />
      ) : (
        <TimetableCardView timetable={timetable} />
      )}
      {selectedPeriod && selectedLessonPlanData && (
        <LessonPlanDialog
          isOpen={dialogOpen}
          onClose={() => {
            setDialogOpen(false);
            setSelectedPeriod(null);
            setSelectedLessonPlanData(null);
          }}
          data={selectedLessonPlanData}
        />
      )}
    </div>
  );
};
export default Timetable;
