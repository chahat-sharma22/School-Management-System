"use client";
import React, { useEffect, useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import CommonTable from "@/components/ui/CommonTable";
import { deleteLesson, getLessonDataForCombination } from "@/lib/api/lesson-plan/lesson";
import { RiDeleteBin5Fill, RiEdit2Fill } from "react-icons/ri";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import { BiSolidBookAlt, BiSolidBookBookmark } from "react-icons/bi";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

interface GroupedLesson {
  id: number;
  class_: number;
  section: number;
  subject_group: number;
  subject: number;
  lessonRecordIds: number[];
  lessons: string[];
  className: string;
  sectionName: string;
  subjectGroupName: string;
  subjectName: string;
}

const LessonPage = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [groupedLessons, setGroupedLessons] = useState<GroupedLesson[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [groupToDelete, setGroupToDelete] = useState<GroupedLesson | null>(
    null
  );
  const [search, setSearch] = useState("");
  const tableRef = useRef<HTMLDivElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const actions = getModuleActions("Lesson Plan", "Lesson")

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const res = await getLessonDataForCombination(0 as any, 0 as any, 0 as any, 0 as any);
        const payload = (res as any)?.result ?? res;
        const combos = Array.isArray(payload?.combinations) ? payload.combinations : [];

        const groups: GroupedLesson[] = combos.map((c: any) => {
          // Sort names by sequence if present
          const names = Array.isArray(c?.lesson_names)
            ? [...c.lesson_names]
              .sort((a: any, b: any) => (a?.sequence || 0) - (b?.sequence || 0))
              .map((x: any) => x?.name)
              .filter((n: any) => typeof n === "string")
            : [];

          const lessonIds: number[] = Array.isArray(c?.lesson_ids)
            ? (c.lesson_ids as number[]).filter((n) => typeof n === "number")
            : [];

          return {
            id: Number(c?.primary_lesson_id) || (lessonIds[0] ?? 0),
            class_: Number(c?.class_id),
            section: Number(c?.section_id),
            subject_group: Number(c?.subject_group_id),
            subject: Number(c?.subject_id),
            lessonRecordIds: lessonIds,
            lessons: Array.from(new Set(names)),
            className: String(c?.class_name ?? c?.class?.name ?? c?.className ?? c?.class_id ?? ""),
            sectionName: String(c?.section_name ?? c?.section?.name ?? c?.sectionName ?? c?.section_id ?? ""),
            subjectGroupName: String(c?.subject_group_name ?? c?.subject_group?.name ?? c?.subjectGroupName ?? c?.subject_group_id ?? ""),
            subjectName: String(c?.subject_name ?? c?.subject?.name ?? c?.subjectName ?? c?.subject_id ?? ""),
          } as GroupedLesson;
        }).filter((g: GroupedLesson) => Array.isArray(g.lessons) && g.lessons.length > 0);

        setGroupedLessons(groups);
      } catch (e) {
        console.error("Error fetching lessons:", e);
      }
      setLoading(false);
    }
    fetchData();
  }, []);

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }
    if (search) {
      filters.push(
        [
          "AND",
          [
            ["tenant", "=", Number(tenantId)],
            [
              "OR",
              ["class_.name", "ilike", `%${search}%`],
              ["section.name", "ilike", `%${search}%`],
              ["subject_group.name", "ilike", `%${search}%`],
              ["subject.name", "ilike", `%${search}%`],
              ["lesson_names.name", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };

  // Reset to first page on search change
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  // Filter by names and lesson name
  const filteredGroupedLessons = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groupedLessons;

    return groupedLessons.filter((group: GroupedLesson) => {
      const basicFieldMatch = [
        group.className,
        group.sectionName,
        group.subjectGroupName,
        group.subjectName,
      ]
        .map((val) => String(val || "").toLowerCase())
        .some((val) => val.includes(q));
      if (basicFieldMatch) return true;

      const lessonNamesMatch = (group.lessons || []).some((name: string) =>
        (name || "").toLowerCase().includes(q)
      );
      return lessonNamesMatch;
    });
  }, [groupedLessons, search]);

  // Paginated data (client-side)
  const totalItems = filteredGroupedLessons.length;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    return filteredGroupedLessons.slice(start, end);
  }, [filteredGroupedLessons, currentPage, pageSize]);

  const columns = [
    {
      header: t("lessonPlan.lesson.Class"),
      accessor: "className",
      cell: (value: any) => String(value ?? ""),
      className: "align-top py-1",
    },
    {
      header: t("lessonPlan.lesson.Section"),
      accessor: "sectionName",
      cell: (value: any) => String(value ?? ""),
      className: "align-top py-1",
    },
    {
      header: t("lessonPlan.lesson.Subject Group"),
      accessor: "subjectGroupName",
      cell: (value: any) => String(value ?? ""),
      className: "align-top py-1",
    },
    {
      header: t("lessonPlan.lesson.Subject"),
      accessor: "subjectName",
      cell: (value: any) => String(value ?? ""),
      className: "align-top py-1",
    },
    {
      header: t("lessonPlan.lesson.Lessons"),
      accessor: "lessons",
      cell: (value: any, row: any) => {
        return (
          <div className="space-y-1">
            {(row.lessons || []).map((name: string, index: number) => (
              <div key={`${row.class_}-${row.section}-${row.subject_group}-${row.subject}-${index}`} className="text-sm">
                {name}
              </div>
            ))}
          </div>
        );
      },
    },
    {
      header: t("lessonPlan.lesson.Action"),
      accessor: "action",
      cell: (_: unknown, row: any) => (
        <div className="flex items-start gap-x-4">
          {actions?.includes("EDIT") && (
            <button
              type="button"
              title={t("lessonPlan.lesson.Edit")}
              className="cursor-pointer"
              onClick={() => handleEdit(row.id)}
              disabled={!row.id || row.id <= 0}
            >
              <RiEdit2Fill
                size={22}
                className={`text-gray-400 ${row.id && row.id > 0 ? "hover:text-lime-600" : "opacity-40"}`}
              />
            </button>
          )}
          {actions?.includes("DELETE") && (
            <button
              type="button"
              title={t("lessonPlan.lesson.Delete")}
              className="cursor-pointer"
              onClick={() => handleDelete(row.id)}
              disabled={!row.lessonRecordIds || row.lessonRecordIds.length === 0}
            >
              <RiDeleteBin5Fill
                size={22}
                className={`text-gray-400 ${row.lessonRecordIds && row.lessonRecordIds.length > 0 ? "hover:text-red-700" : "opacity-40"}`}
              />
            </button>
          )}
        </div>
      ),
      className: "align-top py-1",
    },
  ];

  // Handler functions
  const handleEdit = (groupId: number) => {
    if (!groupId || groupId <= 0) return;
    router.push(`/school-admin/lesson-plan/lesson/edit/${groupId}`);
  };

  const handleDelete = (groupId: number) => {
    const selectedGroup = groupedLessons.find(
      (group: any) => group.id === groupId
    );
    if (selectedGroup) {
      setGroupToDelete(selectedGroup);
      setDeleteModalOpen(true);
    }
  };

  const confirmDelete = async () => {
    if (!groupToDelete) return;

    try {
      const lessonIds = groupToDelete.lessonRecordIds || [];
      if (!lessonIds || lessonIds.length === 0) return;

      let deleteSuccessful = false;
      try {
        await deleteLesson(lessonIds);
        deleteSuccessful = true;
        toast.custom((tItem: any) => (
          <Toast
            type="success"
            message={t("lessonPlan.lesson.Lesson group deleted")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      } catch (bulkError) {
        console.warn("Bulk delete failed, trying individual deletes:", bulkError);
      }

      if (deleteSuccessful) {
        setGroupedLessons((prev) => prev.filter((g) => g.id !== groupToDelete.id));
      }

    } catch (err) {
      console.error("Delete failed:", err);
      let errorMessage = t("lessonPlan.lesson.Failed to delete lessons");
      if (err instanceof Error) {
        errorMessage = err.message;
      } else if (typeof err === 'string') {
        errorMessage = err;
      }
      console.error("Error message:", errorMessage);
    } finally {
      setDeleteModalOpen(false);
      setGroupToDelete(null);
    }
  };

  return (
    <>
      <section className="mx-auto flex justify-between items-center rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex items-center ">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-4 mr-4">
            <BiSolidBookAlt size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
             {t("lessonPlan.lesson.Lesson Plan")}
            </h2>
            <div className="text-[13px] font-normal tracking-wide text-gray-400 mt-1">
              {t("lessonPlan.lesson.Create lesson plan under particular class and section")}
            </div>
          </div>
        </div>
        {actions?.includes("ADD") && (
          <button
            onClick={() => router.push("/school-admin/lesson-plan/lesson/create")}
            className="bg-[#4E99AD] text-white rounded-md w-20 h-10 "
          >
            {t("lessonPlan.lesson.Create")}
          </button>
        )}
      </section>
      {/* Table Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mt-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
              <BiSolidBookBookmark size={24} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                 {t("lessonPlan.lesson.Lesson List")}
              </h2>
              <p className="text-[12.5px] text-gray-400">
                 {t("lessonPlan.lesson.View the created lessons grouped by class, section, and subject")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 mt-3 md:mt-0">
            <Input
              placeholder= {t("lessonPlan.lesson.Search lessons...")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64 h-10 placeholder:italic placeholder:text-gray-400/60 placeholder:font-normal"
            />
            <ExportMenu
              model="school.lesson"
              userId={Number(localStorage.getItem("userId")) || 1}
              fields={[
                "class_.name",
                "section.name",
                "subject_group.name",
                "subject.name",
                "lesson_names.name",
              ]}
              options={["csv", "excel", "pdf", "print"]}
              tableRef={tableRef}
              filters={buildExportFilters(search)}
              unique_by={[
                "class_ name",
                "section name",
                "subject_group name",
                "subject name",
              ]}
              disabled={loading || totalItems === 0}
            />
          </div>
        </div>

        <div ref={tableRef} className="table-print-container">
          {actions?.includes("VIEW") && (
            <CommonTable
              columns={columns}
              data={paginatedData}
              loading={loading}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={totalItems}
              onPageChange={(page) => setCurrentPage(page)}
              onPageSizeChange={(size) => setPageSize(size)}
            />
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setGroupToDelete(null);
        }}
        onConfirm={confirmDelete}
        title={t("lessonPlan.lesson.Delete Lesson Group?")}
        message={t("lessonPlan.lesson.Delete confirmation message", { subjectName: groupToDelete?.subjectName || "" })}
        confirmLabel={t("lessonPlan.lesson.yes, Delete")}
        cancelLabel={t("lessonPlan.lesson.Cancel")}
        type="delete"
      />
    </>
  );
};

export default LessonPage;