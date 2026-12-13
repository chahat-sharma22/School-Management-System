// app/student/ClassTimetable.tsx (ou chemin actuel)
"use client";

import React, { useState, useEffect } from "react";
import Timetable, { TimetableItem } from "@/components/ui/Timetable";
import { fetchTimetable, clearTimetableCache } from "@/shared/services/student/class-timetable/page";
import { useTranslation } from "react-i18next";
import Spinner from "@/components/ui/Spinner"; // si vous avez un Spinner réutilisable

export default function ClassTimetable() {
  const { t } = useTranslation();
  const [timetable, setTimetable] = useState<Record<string, TimetableItem[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadTimetable = async () => {
      try {
        clearTimetableCache();
        const classId = localStorage.getItem("classId");
        const sectionId = localStorage.getItem("sectionId");
        if (!classId || !sectionId) {
          throw new Error(t("timetable.errors.missingClassSection"));
        }
        const data = await fetchTimetable(Number(classId), Number(sectionId));
        const grouped: Record<string, TimetableItem[]> = {};

        data.forEach((entry) => {
          const day = entry.day;

          if (!grouped[day]) grouped[day] = [];

          grouped[day].push({
            subject: `${entry.subject.name} (${entry.subject.code})`,
            code: entry.subject.code,
            timeFrom: entry.time_from.slice(0, 5),
            timeTo: entry.time_to.slice(0, 5),
            teacher: `${entry.staff.first_name} (${entry.staff.staff_id})`,
            room_no: entry.room_no || t("timetable.noRoom"),
          });
        });

        Object.keys(grouped).forEach((day) => {
          grouped[day].sort((a, b) => a.timeFrom.localeCompare(b.timeFrom));
        });

        setTimetable(grouped);
        setError(null);
      } catch (err: any) {
        console.error("Timetable load failed:", err);
        setError(err.message || t("timetable.errors.loadFailed"));
      } finally {
        setLoading(false);
      }
    };

    loadTimetable();
  }, [t]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <Spinner size={64} color="#4E99AD" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto p-8 mt-10 bg-red-50 border border-red-200 rounded-xl">
        <h2 className="text-xl font-bold text-red-800 mb-3">
          {t("timetable.errors.title")}
        </h2>
        <p className="text-red-700">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  const hasData = Object.keys(timetable).length > 0;

  return (
    <div className="max-w-7xl mx-auto">
      <header className="text-left mb-4 justify-start">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">
          {t("timetable.title")}
        </h1>
      </header>

      {hasData ? (
        <Timetable timetable={timetable} itemLabel={t("timetable.period")} />
      ) : (
        <div className="text-center py-16 bg-yellow-50 border-2 border-dashed border-yellow-300 rounded-2xl">
          <div className="text-6xl mb-4">{t("timetable.noData.icon")}</div>
          <p className="text-xl text-yellow-800">
            {t("timetable.noData.title")}
          </p>
          <p className="text-sm text-gray-600 mt-3">
            {t("timetable.noData.hint")}
          </p>
        </div>
      )}
    </div>
  );
}