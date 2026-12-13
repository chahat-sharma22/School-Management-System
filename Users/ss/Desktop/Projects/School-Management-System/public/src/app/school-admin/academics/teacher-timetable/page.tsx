"use client";

import React, { useState, useEffect } from "react";
import Timetable, { TimetableItem } from "@/components/ui/Timetable";
import Card from "@/components/ui/Card";
import { listStaff } from "@/lib/api/academics/class-teacher";
import { listDesignations } from "@/lib/api/human-resource/designation";
import { searchTimetablesByStaff } from "@/lib/api/academics/timetable";
import { fetchSubjects } from "@/lib/api/academics/subjects";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";
import { RiMapPinTimeLine } from "react-icons/ri";
import Stack from "@/components/ui/Stack";
import { FormField } from "@/components/forms/FormField";
import { useTranslation } from "react-i18next";

export default function TeacherTimetable() {
  const { t } = useTranslation();
  const [teachers, setTeachers] = useState<any[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<number | "">("");

  const [timetable, setTimetable] = useState<Record<string, TimetableItem[]>>({});
  const [subjectsMap, setSubjectsMap] = useState<Record<number, { name: string; code: string }>>({});
  const [classesMap, setClassesMap] = useState<Record<number, string>>({});
  const [sectionsMap, setSectionsMap] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadTeachers() {
      try {
        const [staffRes, designationRes] = await Promise.all([listStaff(), listDesignations()]);

        const staffArr = Array.isArray(staffRes?.result) ? staffRes.result : staffRes;
        const designationArr = Array.isArray(designationRes)
          ? designationRes
          : Array.isArray(designationRes?.result)
            ? designationRes.result
            : [];
        const teacherDesignation = designationArr.find((d: any) => d?.name?.toLowerCase().includes("teacher"));
        const teacherDesignationId = teacherDesignation?.id;

        if (!teacherDesignationId) {
          console.warn("Teacher designation not found!");
          setTeachers([]);
          return;
        }
        let filteredTeachers = staffArr?.filter((t: any) => t.designation === teacherDesignationId) || [];

        filteredTeachers.sort((a: any, b: any) => a.first_name.localeCompare(b.first_name));
        try{
          if(localStorage.getItem("productRole") === "Teacher" && localStorage.getItem("staffId")){
            filteredTeachers = staffArr?.filter((t : any) => t.id === Number(localStorage.getItem("staffId")));
          }
        } catch (error) {
          console.error("Error filtering teachers:", error);
        }
        setTeachers(filteredTeachers);
      } catch (error) {
        console.error("Error fetching teachers:", error);
      }
      fetchSubjects().then((data) => {
        const arr = Array.isArray(data?.result) ? data.result : data;
        const map: Record<number, { name: string; code: string }> = {};
        arr?.forEach((s: any) => {
          map[s.id] = { name: s.name, code: s.code };
        });
        setSubjectsMap(map);
      });
      fetchClasses().then((data) => {
        const arr = Array.isArray(data?.result) ? data.result : data;
        const map: Record<number, string> = {};
        arr?.forEach((c: any) => {
          map[c.id] = c.name;
        });
        setClassesMap(map);
      });
      fetchSections().then((data) => {
        let sectionsData: any[] = [];
        if (data && typeof data === "object" && "sections" in data) {
          sectionsData = (data as { sections: any[] }).sections || [];
        } else if (data && typeof data === "object" && "result" in data) {
          const result = (data as { result: unknown }).result;
          sectionsData = Array.isArray(result) ? result : [];
        } else if (Array.isArray(data)) {
          sectionsData = data as any[];
        }

        const map: Record<number, string> = {};
        sectionsData.forEach((s: any) => {
          map[s.id] = s.name;
        });
        setSectionsMap(map);
      });
    }

    loadTeachers();
  }, []);



  const handleSearch = async () => {
    if (!selectedTeacher) return;
    setLoading(true);
    try {
      const res = await searchTimetablesByStaff(Number(selectedTeacher));
      const arr = Array.isArray(res?.result) ? res.result : res;
      const grouped: Record<string, TimetableItem[]> = {};
      arr?.forEach((item: any) => {
        const day = (item.day || "").charAt(0).toUpperCase() + (item.day || "").slice(1).toLowerCase();
        if (!grouped[day]) grouped[day] = [];
        grouped[day].push({
          subject: `${subjectsMap[item.subject]?.name || `Subject ${item.subject}`} (${classesMap[item.class_] || ""}${
            sectionsMap[item.section] ? "-" + sectionsMap[item.section] : ""
          })`,
          code: subjectsMap[item.subject]?.code || "",
          timeFrom: item.time_from
            ? `${item.time_from.hour.toString().padStart(2, "0")}:${item.time_from.minute.toString().padStart(2, "0")}`
            : "",
          timeTo: item.time_to
            ? `${item.time_to.hour.toString().padStart(2, "0")}:${item.time_to.minute.toString().padStart(2, "0")}`
            : "",
          teacher: teachers.find((t) => t.id === item.staff)
            ? `${teachers.find((t) => t.id === item.staff).first_name} ${
                teachers.find((t) => t.id === item.staff).last_name
              }${
                teachers.find((t) => t.id === item.staff).staff_id
                  ? ` (${teachers.find((t) => t.id === item.staff).staff_id})`
                  : ""
              }`
            : `Staff ${item.staff}`,
          room_no: item.room_no,
          interval: item.interval
        });
      });
      // Sort each day's entries by timeFrom ascending
      Object.keys(grouped).forEach((day) => {
        grouped[day].sort((a, b) => a.timeFrom.localeCompare(b.timeFrom));
      });
      setTimetable(grouped);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Stack gap={6}>
        <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
          <div className="flex items-center mb-6">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <RiMapPinTimeLine size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("teacherTimetable.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("teacherTimetable.subtitle")}
              </div>
            </div>
          </div>
          <div className="flex flex-row items-end gap-4">
            <div>
              <FormField label={t("teacherTimetable.selectTeacherLabel")} className="mb-0 " />
              <select
                className="h-9 flex-1 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={selectedTeacher}
                onChange={(e) => setSelectedTeacher(Number(e.target.value) || "")}
              >
                <option value="">{t("teacherTimetable.selectTeacherPlaceholder")}</option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.first_name} {teacher.last_name}
                    {teacher.staff_id ? ` (${teacher.staff_id})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <button
              className="h-9 bg-[#4E99AD] text-white px-6 rounded shadow transition-all"
              onClick={handleSearch}
              disabled={!selectedTeacher || loading}
            >
              {loading ? t("teacherTimetable.loading") : t("teacherTimetable.searchButton")}
            </button>
          </div>
        </section>

        <Timetable
          timetable={timetable}
          itemLabel="Subject"
          // title="Teacher Timetable"
        />
      </Stack>
    </>
  );
}
