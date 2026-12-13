"use client";

import React, { useState, useEffect, useRef } from "react";
import Timetable, { TimetableItem } from "@/components/ui/Timetable";
import Card from "@/components/ui/Card";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";
import { useRouter } from "next/navigation";
import { fetchSubjects } from "@/lib/api/academics/subjects";
import { listStaff } from "@/lib/api/academics/class-teacher";
import { searchTimetablesByClassSection } from "@/lib/api/academics/timetable";
import { useSearchParams } from "next/navigation";
import { fetchSectionIdsForClass, readClassSectionsByIds } from "@/lib/api/academics/classes";
import { TbSection } from "react-icons/tb";
import { FormField } from "@/components/forms/FormField";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export default function ClassTimetable() {
  const { t } = useTranslation();
  const [classes, setClasses] = useState<{ id: number; name: string; sections?: number[] }[]>([]);
  const [sections, setSections] = useState<{ id: number; name: string }[]>([]);
  const [selectedClass, setSelectedClass] = useState<number | "">("");
  const [selectedSection, setSelectedSection] = useState<number | "">("");
  const [timetable, setTimetable] = useState<Record<string, TimetableItem[]>>({});
  const [subjectsMap, setSubjectsMap] = useState<Record<number, { name: string; code: string }>>({});
  const [staffMap, setStaffMap] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Academics", "Class Timetable");

  useEffect(() => {
    const initializeData = async () => {
      setInitialLoading(true);
      setError(null);

      try {
        const classesData = await fetchClasses();
        const classesArray = Array.isArray(classesData?.result)
          ? classesData.result
          : Array.isArray(classesData)
            ? classesData
            : [];
        setClasses(classesArray);

        const subjectsData = await fetchSubjects();
        const subjectsArray = Array.isArray(subjectsData?.result)
          ? subjectsData.result
          : Array.isArray(subjectsData)
            ? subjectsData
            : [];
        const subjectsMapData: Record<number, { name: string; code: string }> = {};
        subjectsArray?.forEach((s: any) => {
          if (s.id && s.name) {
            subjectsMapData[s.id] = { name: s.name, code: s.code || "" };
          }
        });
        setSubjectsMap(subjectsMapData);

        const staffData = await listStaff();
        const staffArray = Array.isArray(staffData?.result)
          ? staffData.result
          : Array.isArray(staffData)
            ? staffData
            : [];
        const staffMapData: Record<number, string> = {};
        staffArray?.forEach((s: any) => {
          if (s.id && s.first_name) {
            staffMapData[s.id] = `${s.first_name} ${s.last_name || ""}${s.staff_id ? ` (${s.staff_id})` : ""}`;
          }
        });
        setStaffMap(staffMapData);
      } catch (err) {
        console.error("Error initializing data:", err);
        setError(t("classTimetable.error.initial"));
        toast.custom((tItem) => (
          <Toast type="error" message={t("classTimetable.toast.initial")} onClose={() => toast.dismiss(tItem.id)} />
        ));
      } finally {
        setInitialLoading(false);
      }
    };

    initializeData();
  }, []);

  useEffect(() => {
    const classParam = searchParams.get("class");
    const sectionParam = searchParams.get("section");
    if (classParam && sectionParam) {
      setSelectedClass(Number(classParam));
      setSelectedSection(Number(sectionParam));
    }
  }, [searchParams]);

  useEffect(() => {
    const fetchSectionsForClass = async () => {
      if (!selectedClass) {
        setSections([]);
        setSelectedSection("");
        return;
      }

      try {
        const idsRes = await fetchSectionIdsForClass(Number(selectedClass));
        const ids = Array.isArray(idsRes?.result) ? idsRes.result : Array.isArray(idsRes) ? idsRes : [];

        if (!Array.isArray(ids) || ids.length === 0) {
          setSections([]);
          setSelectedSection("");
          return;
        }

        const detailsRes = await readClassSectionsByIds(ids);
        const details = Array.isArray(detailsRes?.result)
          ? detailsRes.result
          : Array.isArray(detailsRes)
            ? detailsRes
            : [];

        const uniqueSections = Array.from(
          new Map(
            (details as any[]).map((cs: any) => [
              cs.section,
              {
                id: cs.section,
                name: cs["section.name"] || cs["section."]?.name || cs.section_name || ""
              }
            ])
          ).values()
        );

        setSections(uniqueSections);

        if (!searchParams.get("section")) {
          setSelectedSection("");
        }
      } catch (err) {
        console.error("Error fetching sections for class:", err);
        setSections([]);
        setSelectedSection("");
        toast.custom((tItem) => (
          <Toast type="error" message={t("classTimetable.toast.sections")} onClose={() => toast.dismiss(tItem.id)} />
        ));
      }
    };

    fetchSectionsForClass();
  }, [selectedClass, searchParams]);

  const canSearch =
    selectedClass &&
    selectedSection &&
    Object.keys(subjectsMap).length > 0 &&
    Object.keys(staffMap).length > 0 &&
    !loading &&
    !initialLoading;

  const handleSearch = async () => {
    if (!canSearch) return;

    setLoading(true);
    setHasSearched(true);
    setError(null);

    try {
      const res = await searchTimetablesByClassSection(Number(selectedClass), Number(selectedSection));

      const arr = Array.isArray(res?.result) ? res.result : Array.isArray(res) ? res : [];

      const grouped: Record<string, TimetableItem[]> = {};
      arr?.forEach((item: any) => {
        if (!item.day) return;

        const day = (item.day || "").charAt(0).toUpperCase() + (item.day || "").slice(1).toLowerCase();

        if (!grouped[day]) grouped[day] = [];

        grouped[day].push({
          subject: subjectsMap[item.subject]?.name || `Subject ${item.subject}`,
          code: subjectsMap[item.subject]?.code || "",
          timeFrom: item.time_from
            ? `${item.time_from.hour.toString().padStart(2, "0")}:${item.time_from.minute.toString().padStart(2, "0")}`
            : "",
          timeTo: item.time_to
            ? `${item.time_to.hour.toString().padStart(2, "0")}:${item.time_to.minute.toString().padStart(2, "0")}`
            : "",
          teacher: staffMap[item.staff] || `Staff ${item.staff}`
        });
      });

      Object.keys(grouped).forEach((day) => {
        grouped[day].sort((a, b) => a.timeFrom.localeCompare(b.timeFrom));
      });

      setTimetable(grouped);
    } catch (err) {
      console.error("Error searching timetable:", err);
      setError(t("classTimetable.error.timetable"));
      setTimetable({});
      toast.custom((tItem) => (
        <Toast type="error" message={t("classTimetable.toast.timetable")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setLoading(false);
    }
  };

  const hasTimetableData = Object.values(timetable).some((items) => items.length > 0);

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#4E99AD] mx-auto mb-4"></div>
          <p className="text-gray-600">{t("classTimetable.initialLoading")}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="text-red-500 text-lg mb-2">Warning</div>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-[#4E99AD] text-white px-4 py-2 rounded hover:bg-[#4E99AD] hover:opacity-90"
          >
            {t("classTimetable.error.refresh")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <section className="gap-4 mx-auto rounded-lg mb-6 bg-white shadow p-4  max-w-screen-2xl w-full">
        <div className="flex items-center justify-between">
          <div className="flex flex-wrap justify-start items-center">
            <div className="flex items-center">
              <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
                <TbSection size={28} />
              </div>
              <div>
                <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                  {t("classTimetable.title")}
                </h2>
                <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                  {t("classTimetable.subtitle")}
                </div>
              </div>
            </div>
          </div>
          <div className="flex justify-end items-center">
            {actions?.includes("ADD") && (
              <button
                className="bg-[#4E99AD] text-white px-6 py-2 rounded shadow hover:bg-[#4E99AD] hover:opacity-90 transition-all "
                onClick={() => router.push(`/school-admin/academics/class-timetable/create`)}
              >
                {t("classTimetable.addButton")}
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-2 mt-4">
          <div className="flex-1 flex-col min-w-[200px]">
            <FormField label={t("classTimetable.selectClass")} />

            <select
              className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(Number(e.target.value) || "");
                setTimetable({});
                setHasSearched(false);
              }}
            >
              <option value="">{t("classTimetable.selectClass")}</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1  min-w-[200px]">
            <FormField label={t("classTimetable.selectSection")} />
            <select
              className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
              value={selectedSection}
              onChange={(e) => {
                setSelectedSection(Number(e.target.value) || "");
                setTimetable({});
                setHasSearched(false);
              }}
              disabled={!selectedClass || sections.length === 0}
            >
              <option value="">{t("classTimetable.selectSection")}</option>
              {sections.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-4 ml-auto">
            <button
              className="bg-[#4E99AD] text-white px-6 py-1.5 rounded shadow hover:bg-[#4E99AD] hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={handleSearch}
              disabled={!canSearch}
            >
              {loading ? t("classTimetable.loading") : t("classTimetable.searchButton")}
            </button>
          </div>
        </div>
      </section>

      {hasSearched && (
        <>
          <div className="flex justify-between items-center px-2"></div>

          {hasTimetableData ? (
            <Timetable timetable={timetable} itemLabel="Subject" className="max-w-screen w-full mx-auto" />
          ) : (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
              <div className="text-gray-500 text-lg mb-2">{t("classTimetable.noData")}</div>
              <div className="text-gray-400 text-sm">{t("classTimetable.noPeriods")}</div>
            </div>
          )}
        </>
      )}
    </>
  );
}
