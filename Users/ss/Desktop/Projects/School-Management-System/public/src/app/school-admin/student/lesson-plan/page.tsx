"use client";

import React, { useState, useEffect } from "react";
import Timetable, { TimetableItem } from "@/components/ui/Timetable";
import { fetchLessonPlan, clearLessonPlanCache } from "@/shared/services/student/lesson-plan/page";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import Spinner from "@/components/ui/Spinner";

// Helper: Get Monday of the week
const getMonday = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
};

const formatDate = (date: Date): string => {
  return `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;
};

// Format time safely
const formatTime = (timeInput: any): string => {
  if (!timeInput) return "00:00";

  if (timeInput && typeof timeInput.hour === "number" && typeof timeInput.minute === "number") {
    return `${String(timeInput.hour).padStart(2, "0")}:${String(timeInput.minute).padStart(2, "0")}`;
  }

  if (typeof timeInput === "string") {
    const match = timeInput.trim().match(/^(\d{2}):(\d{2})/);
    if (match) return `${match[1]}:${match[2]}`;
  }

  if (timeInput && typeof timeInput === "object" && timeInput.time) {
    return formatTime(timeInput.time);
  }

  console.warn("Unrecognized time format:", timeInput);
  return "00:00";
};

// Extract day
const extractDay = (entry: any): string => {
  const possible = [
    entry["timetable."]?.day,
    entry.timetable?.day,
    entry.day,
    entry["timetable"]?.day,
  ];
  for (const day of possible) {
    if (typeof day === "string" && day.trim()) return day.trim().toLowerCase();
  }
  return "unknown";
};

const capitalizeDay = (day: string): string => {
  if (!day) return "Unknown";
  return day.charAt(0).toUpperCase() + day.slice(1).toLowerCase();
};

const DAY_MAP: Record<string, string> = {
  mon: "Monday", monday: "Monday",
  tue: "Tuesday", tuesday: "Tuesday",
  wed: "Wednesday", wednesday: "Wednesday",
  thu: "Thursday", thursday: "Thursday",
  fri: "Friday", friday: "Friday",
  sat: "Saturday", saturday: "Saturday",
  sun: "Sunday", sunday: "Sunday",
};

export default function LessonPlan() {
  const { t } = useTranslation();
  const [currentMonday, setCurrentMonday] = useState<Date>(getMonday(new Date()));
  const [timetable, setTimetable] = useState<Record<string, TimetableItem[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const weekStart = new Date(currentMonday);
  const weekEnd = new Date(currentMonday);
  weekEnd.setDate(weekEnd.getDate() + 5);
  const weekLabel = `${formatDate(weekStart)} ${t("lessonPlan.to")} ${formatDate(weekEnd)}`;

  const goPrevWeek = () => {
    const prev = new Date(currentMonday);
    prev.setDate(prev.getDate() - 7);
    setCurrentMonday(getMonday(prev));
  };

  const goNextWeek = () => {
    const next = new Date(currentMonday);
    next.setDate(next.getDate() + 7);
    setCurrentMonday(getMonday(next));
  };

  useEffect(() => {
    const loadTimetable = async () => {
      try {
        setLoading(true);
        clearLessonPlanCache();

        const classId = localStorage.getItem("classId");
        const sectionId = localStorage.getItem("sectionId");

        if (!classId || !sectionId) {
          throw new Error(t("lessonPlan.errors.missingClassSection"));
        }

        const start = weekStart.toISOString().split("T")[0];
        const end = weekEnd.toISOString().split("T")[0];

        const data = await fetchLessonPlan(Number(classId), Number(sectionId), start, end);

        const grouped: Record<string, TimetableItem[]> = {};

        data.forEach((entry: any) => {
          const rawDay = extractDay(entry);
          const normalizedDay = DAY_MAP[rawDay] || capitalizeDay(rawDay);
          const dayKey = normalizedDay;

          if (!grouped[dayKey]) grouped[dayKey] = [];

          const subjectName = entry["subject."]?.name || entry.subject?.name || t("lessonPlan.unknownSubject");
          const subjectCode = entry["subject."]?.code || entry.subject?.code || "";
          const timeFrom = formatTime(entry.time_from);
          const timeTo = formatTime(entry.time_to);
          const teacherName = entry["staff."]?.first_name || entry.staff?.first_name || t("lessonPlan.notAssigned");
          const roomNo = entry["timetable."]?.room_no || entry.timetable?.room_no || entry.room_no || t("lessonPlan.noRoom");

          grouped[dayKey].push({
            subject: subjectName,
            code: subjectCode,
            timeFrom,
            timeTo,
            teacher: teacherName,
            room_no: roomNo,
            raw: entry,
          });
        });

        Object.keys(grouped).forEach(day => {
          grouped[day].sort((a, b) => a.timeFrom.localeCompare(b.timeFrom));
        });

        setTimetable(grouped);
        setError(null);
      } catch (err: any) {
        console.error("Load error:", err);
        setError(err.message || t("lessonPlan.errors.loadFailed"));
      } finally {
        setLoading(false);
      }
    };

    loadTimetable();
  }, [currentMonday, t]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center text-[#4E99AD]">
          <Spinner size={64} color="#4E99AD" />
        </div>
      </div>
    );
  }

  const hasData = Object.keys(timetable).length > 0 && Object.values(timetable).some(arr => arr.length > 0);

  return (
    <div className="max-w-7xl mx-auto p-4">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">{t("lessonPlan.title")}</h1>

        <div className="flex items-center justify-center gap-4 mb-6 bg-white rounded-lg shadow-sm p-4 border">
          <button
            onClick={goPrevWeek}
            className="p-2 hover:bg-gray-100 rounded-full transition"
            aria-label={t("lessonPlan.prevWeek")}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="text-center">
            <div className="text-sm text-gray-600">{t("lessonPlan.week")}</div>
            <div className="text-lg font-semibold text-[#4E99AD]">{weekLabel}</div>
          </div>
          <button
            onClick={goNextWeek}
            className="p-2 hover:bg-gray-100 rounded-full transition"
            aria-label={t("lessonPlan.nextWeek")}
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      </header>

      {error ? (
        <div className="max-w-2xl mx-auto p-8 mt-10 bg-red-50 border border-red-200 rounded-xl text-center">
          <h2 className="text-xl font-bold text-red-800 mb-3">{t("lessonPlan.errors.title")}</h2>
          <p className="text-red-700 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            {t("common.retry")}
          </button>
        </div>
      ) : hasData ? (
        <Timetable timetable={timetable} itemLabel={t("lessonPlan.period")} />
      ) : (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <div className="text-2xl mb-2 text-gray-700">{t("lessonPlan.noData.title")}</div>
          <p className="text-sm text-gray-600 mt-3">{t("lessonPlan.noData.hint")}</p>
        </div>
      )}
    </div>
  );
}