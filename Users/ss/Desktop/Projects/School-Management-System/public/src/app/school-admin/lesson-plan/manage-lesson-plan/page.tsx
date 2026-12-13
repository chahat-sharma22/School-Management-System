"use client";
import React, { useState, useEffect } from "react";
import type { LessonPlanItem } from "@/components/ui/LessonPLan";
import { listStaff } from "@/lib/api/academics/class-teacher";
import { searchTimetablesByStaff } from "@/lib/api/academics/timetable";
import { fetchSubjects } from "@/lib/api/academics/subjects";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";
import { checkLessonPlan } from "@/lib/api/lesson-plan/manage-lesson-plan";
import Stack from "@/components/ui/Stack";
import { FormField } from "@/components/forms/FormField";
import { MdManageSearch } from "react-icons/md";
import { useSearchParams } from "next/navigation";
import LessonPlan from "@/components/ui/LessonPLan";
import { useUrl } from "@/shared/hooks/useUrl";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

export default function ManageLessonPlan(): React.ReactNode {
  const { t } = useTranslation();
  const [teachers, setTeachers] = useState<any[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<number | "">("");
  const [lessonPlan, setLessonPlan] = useState<Record<string, LessonPlanItem[]>>({});
  const [subjectsMap, setSubjectsMap] = useState<Record<number, { name: string; code: string }>>({});
  const [classesMap, setClassesMap] = useState<Record<number, string>>({});
  const [sectionsMap, setSectionsMap] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const { params: urlParams } = useUrl();
  const actions = getModuleActions("Lesson Plan", "Manage Lesson Plan");
  const searchParams = useSearchParams();
  const getCurrentMonth = (): string => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
  };

  const getCurrentWeekDates = (inputDate?: Date): string[] => {
    const now = inputDate ? new Date(inputDate) : new Date();

    // Find Monday of the current week
    const startOfWeek = new Date(now);
    const day = startOfWeek.getDay(); // 0 = Sunday, 1 = Monday, ...
    const diff = day === 0 ? -6 : 1 - day; // shift to Monday
    startOfWeek.setDate(startOfWeek.getDate() + diff);

    // Collect Mon → Sat
    const weekDates: string[] = [];
    for (let i = 0; i < 6; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      weekDates.push(date.toISOString().split("T")[0]);
    }

    return weekDates;
  };

  const checkLessonPlanForTimetable = async (timetableItem: any, currentWeekDates: string[]): Promise<any> => {
    const lessonPlanResults = await Promise.all(
      currentWeekDates.map(async (date) => {
        const dateObj = new Date(date);
        const dayName = dateObj.toLocaleDateString("en-US", {
          weekday: "long"
        });

        if (dayName.toLowerCase() !== timetableItem.day?.toLowerCase()) {
          return null;
        }

        // const searchParams = {
        //   lesson: timetableItem.lesson || timetableItem.lesson_id,
        //   topic: timetableItem.topic || timetableItem.topic_id,
        //   date,
        //   class_id: timetableItem.class_,
        //   section_id: timetableItem.section,
        //   subject_id: timetableItem.subject
        // };

        // Update the checkLessonPlanForTimetable function call
        const result = await checkLessonPlan({
          lesson: timetableItem.lesson || timetableItem.lesson_id,
          topic: timetableItem.topic || timetableItem.topic_id,
          date,
          class_id: timetableItem.class_,
          section_id: timetableItem.section,
          subject_id: timetableItem.subject
        });

        // const result = await checkLessonPlan(searchParams);

        return result.exists
          ? {
              lessonPlanId: result.lessonPlanId,
              active: true
            }
          : {
              lessonPlanId: null,
              active: false
            };
      })
    );

    const validResult = lessonPlanResults.find((result) => result !== null);
    const finalResult = validResult || { lessonPlanId: null, active: false };

    return finalResult;
  };
  let searchInProgress: Promise<void> | null = null;

  const handleSearch = async (date?: Date): Promise<void> => {
    if (searchInProgress) return searchInProgress;

    searchInProgress = (async (): Promise<void> => {
      if (!selectedTeacher) return;
      setLoading(true);
      try {
        const res = await searchTimetablesByStaff(Number(selectedTeacher));
        const arr = Array.isArray(res?.result) ? res.result : res;
        const currentWeekDates = getCurrentWeekDates(date);
        const grouped: Record<string, LessonPlanItem[]> = {};

        // Build promises for all timetable items
        const promises = (arr || []).map(async (item: any) => {
          const day = (item.day || "").charAt(0).toUpperCase() + (item.day || "").slice(1).toLowerCase();

          if (!grouped[day]) grouped[day] = [];

          // Run async check in parallel
          const lessonPlanInfo = await checkLessonPlanForTimetable(item, currentWeekDates);

          grouped[day].push({
            subject: subjectsMap[item.subject]?.name || `Subject ${item.subject}`,
            code: subjectsMap[item.subject]?.code || "",
            class_name: `${classesMap[item.class_] || ""}${
              sectionsMap[item.section] ? "-" + sectionsMap[item.section] : ""
            }`,
            timeFrom: item.time_from
              ? `${item.time_from.hour.toString().padStart(2, "0")}:${item.time_from.minute
                  .toString()
                  .padStart(2, "0")}`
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
            lessonPlanId: lessonPlanInfo.lessonPlanId,
            timetable_id: item.id,
            active: lessonPlanInfo.active
          });
        });

        await Promise.all(promises);

        Object.keys(grouped).forEach((day) => {
          grouped[day].sort((a, b) => a.timeFrom.localeCompare(b.timeFrom));
        });

        setLessonPlan(grouped);
      } catch (error) {
        console.error("Error in handleSearch:", error);
      } finally {
        setLoading(false);
        searchInProgress = null; // reset so it can run again
      }
    })();

    return searchInProgress;
  };
  console.log(lessonPlan,"12------------")

  useEffect(() => {
    const refresh = searchParams.get("refresh");
    const selectedTeacherParamsId = urlParams.selectedTeacher;
    if (refresh === "true" && (selectedTeacher || selectedTeacherParamsId)) {
      const url = new URL(window.location.href);
      url.searchParams.delete("selectedTeacher");
      url.searchParams.delete("refresh");
      window.history.replaceState({}, "", url.toString());
      setSelectedTeacher(Number(selectedTeacherParamsId) || "");
      handleSearch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, selectedTeacher, urlParams]);

  useEffect(() => {
    listStaff().then((data) => {
      const arr = Array.isArray(data?.result) ? data.result : data;
      setTeachers(arr || []);
    });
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
  }, []);

  const handleLessonPlanUpdate = (updatedLessonPlan: Record<string, LessonPlanItem[]>): void => {
    setLessonPlan(updatedLessonPlan);
  };

  return (
    <>
      <Stack gap={6}>
        <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
          <div className="flex items-center mb-6">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <MdManageSearch size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("lessonPlan.manageLessonPlan.Manage Lesson Plan")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("lessonPlan.manageLessonPlan.View teacher lesson plan")}
              </div>
            </div>
          </div>
          <div className="flex items-end gap-4">
            <div className="flex-1 min-w-[200px]">
              <FormField label={t("lessonPlan.manageLessonPlan.Select Teacher")} className="mb-0" />
              <select
                // eslint-disable-next-line max-len
                className="w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={selectedTeacher}
                onChange={(e) => setSelectedTeacher(Number(e.target.value) || "")}
              >
                <option value="">{t("lessonPlan.manageLessonPlan.Select Teacher")}</option>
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
              onClick={() => handleSearch()}
              disabled={!selectedTeacher || loading}
            >
              {loading ? t("lessonPlan.manageLessonPlan.Loading...") : t("lessonPlan.manageLessonPlan.Search")}

            </button>
          </div>
        </section>
        <LessonPlan
          disabled={!selectedTeacher}
          loading={loading}
          LessonPlan={lessonPlan}
          selectedTeacher={selectedTeacher as number}
          itemLabel="Lesson Plan"
          currentMonth={getCurrentMonth()}
          handleSearch={handleSearch}
          onLessonPlanUpdate={handleLessonPlanUpdate}
        />
      </Stack>
    </>
  );
}
