"use client";
import React, { useEffect, useMemo, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import {
  getTopicDataForCombination,
  deleteTopic,
} from "@/lib/api/lesson-plan/topic";
import { RiDeleteBin5Fill, RiEdit2Fill } from "react-icons/ri";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import { MdOutlineTopic, MdTopic } from "react-icons/md";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

interface RelatedEntity {
  id: number;
  name: string;
}

interface TopicRecord {
  id: number;
  name: string;
  class_: number;
  "class_."?: RelatedEntity;
  section: number;
  "section."?: RelatedEntity;
  subject_group: number;
  "subject_group."?: RelatedEntity;
  subject: number;
  "subject."?: RelatedEntity;
  lesson_name: number;
  "lesson_name."?: RelatedEntity;
  topic_ids: number[]; // Store the group's topic_ids
}

interface GroupedTopicRow {
  id: string;
  class_: number;
  "class_.": RelatedEntity;
  section: number;
  "section.": RelatedEntity;
  subject_group: number;
  "subject_group.": RelatedEntity;
  subject: number;
  "subject.": RelatedEntity;
  lesson_name: number;
  "lesson_name.": RelatedEntity;
  topics: {
    id: number;
    name: string;
    lesson_name: { id: number };
    lessonName: string;
  }[];
  topic_ids: number[]; // Non-optional, unique topic IDs
}

type GroupedRow = GroupedTopicRow & Record<string, unknown>;

const TopicPage = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [topics, setTopics] = useState<TopicRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [groupToDelete, setGroupToDelete] = useState<GroupedTopicRow | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Lesson Plan", "Topic");

  // Fetch data from API
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const resp = await getTopicDataForCombination();
        if (!resp) {
          console.error("API response is undefined or null");
          setTopics([]);
          return;
        }

        const combinations = Array.isArray(resp.combinations) ? resp.combinations : [];
        if (combinations.length === 0) {
          setTopics([]);
          return;
        }

        // Transform combinations into TopicRecord format
        const topicRecords: TopicRecord[] = combinations.flatMap((combo: any) => {
          return (combo.topic_names || []).map((topic: any) => {
            const record = {
              id: topic.topic_id,
              name: topic.name,
              class_: combo.class_id,
              "class_.": {
                id: combo.class_id ?? 0,
                name: combo.class_name ?? "N/A",
              },
              section: combo.section_id,
              "section.": {
                id: combo.section_id ?? 0,
                name: combo.section_name ?? "N/A",
              },
              subject_group: combo.subject_group_id,
              "subject_group.": {
                id: combo.subject_group_id ?? 0,
                name: combo.subject_group_name ?? "N/A",
              },
              subject: combo.subject_id,
              "subject.": {
                id: combo.subject_id ?? 0,
                name: combo.subject_name ?? "N/A",
              },
              lesson_name: combo.lesson_name_id,
              "lesson_name.": {
                id: combo.lesson_name_id ?? 0,
                name: combo.lesson_name_name ?? "N/A",
              },
              topic_ids: combo.topic_ids || [], // Store the group's topic_ids
            };
            return record;
          });
        });

        const sanitized = topicRecords.filter((t) => {
          const requiredFields: (keyof TopicRecord)[] = [
            "class_",
            "section",
            "subject_group",
            "subject",
            "lesson_name",
          ];
          return requiredFields.every((field) => t[field] !== null && t[field] !== undefined);
        });
        setTopics(sanitized);

        if (sanitized.length !== topicRecords.length) {
          const skippedCount = topicRecords.length - sanitized.length;
          toast.custom((t: any) => (
            <Toast
              type="warning"
              message={`${skippedCount} topics with incomplete data were skipped`}
              onClose={() => toast.dismiss(t.id)}
            />
          ));
        }
      } catch (e: any) {
        console.error("Error fetching topics:", e.message, e);
        setTopics([]);
      } finally {
        setLoading(false);
      }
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
              ["name", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };

  // Group topics by class, section, subject group, subject, and lesson
  const grouped = useMemo(() => {
    const groups: Record<string, GroupedTopicRow> = {};
    topics.forEach((t) => {
      if (
        !t.class_ ||
        !t.section ||
        !t.subject_group ||
        !t.subject ||
        !t.lesson_name
      ) {
        return;
      }

      const key = `${t.class_}-${t.section}-${t.subject_group}-${t.subject}-${t.lesson_name}`;
      if (!groups[key]) {
        groups[key] = {
          id: key,
          class_: t.class_,
          "class_.": t["class_."]!,
          section: t.section,
          "section.": t["section."]!,
          subject_group: t.subject_group,
          "subject_group.": t["subject_group."]!,
          subject: t.subject,
          "subject.": t["subject."]!,
          lesson_name: t.lesson_name,
          "lesson_name.": t["lesson_name."]!,
          topics: [],
          topic_ids: [...new Set(t.topic_ids)], // Use unique topic_ids from combinations
        };
      }
      groups[key].topics.push({
        id: t.id,
        name: t.name,
        lesson_name: { id: t.lesson_name },
        lessonName: t["lesson_name."]?.name || "N/A",
      });
    });
    return Object.values(groups);
  }, [topics]);

  // Filter by class/section/subject group/subject/lesson and topic names
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return grouped;

    return grouped.filter((g) => {
      const className = g["class_."]?.name?.toLowerCase?.() || "";
      const sectionName = g["section."]?.name?.toLowerCase?.() || "";
      const subjectGroupName = g["subject_group."]?.name?.toLowerCase?.() || "";
      const subjectName = g["subject."]?.name?.toLowerCase?.() || "";
      const lessonName = g["lesson_name."]?.name?.toLowerCase?.() || "";

      const metaMatch =
        className.includes(q) ||
        sectionName.includes(q) ||
        subjectGroupName.includes(q) ||
        subjectName.includes(q) ||
        lessonName.includes(q);
      if (metaMatch) return true;

      return g.topics.some((t) => {
        const ln = (t.lessonName || "").toLowerCase();
        const tn = (t.name || "").toLowerCase();
        return ln.includes(q) || tn.includes(q);
      });
    });
  }, [grouped, search]);

  // Handler functions
  const handleEdit = (groupId: string) => {
    if (!groupId) return;
    
    // Find the group and use the primary topic_id for editing
    const group = grouped.find((g) => g.id === groupId);
    if (!group || !group.topic_ids || group.topic_ids.length === 0) return;
    
    // Use the first topic_id as the primary topic id for editing
    const primaryTopicId = group.topic_ids[0];
    router.push(`/school-admin/lesson-plan/topic/edit/${primaryTopicId}`);
  };

  const handleDelete = (groupId: string) => {
    const group = grouped.find((g) => g.id === groupId);
    if (group) {
      setGroupToDelete(group);
      setDeleteModalOpen(true);
    }
  };

  const confirmDelete = async () => {
    if (!groupToDelete || !groupToDelete.topic_ids || groupToDelete.topic_ids.length === 0) {
      console.error("No group or topic IDs to delete");
      toast.custom((t: any) => (
        <Toast
          type="error"
          message="No topics selected for deletion"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      setDeleteModalOpen(false);
      setGroupToDelete(null);
      return;
    }

    try {
      await deleteTopic(groupToDelete.topic_ids);
      setTopics((prevTopics) =>
        prevTopics.filter((t) => !groupToDelete.topic_ids.includes(t.id))
      );
      toast.custom((tItem: any) => (
        <Toast
          type="success"
          message={t("lessonPlan.topic.Topics deleted successfully")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } catch (err: any) {
      console.error("Delete failed:", err);
      // toast.custom((t: any) => (
      //   <Toast
      //     type="error"
      //     message={err.message || "Failed to delete topics"}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setDeleteModalOpen(false);
      setGroupToDelete(null);
    }
  };

  const columns: Column<GroupedRow>[] = [
    {
      header: t("lessonPlan.topic.Class"),
      accessor: "class_",
      className: "align-top py-1",
      cell: (_: unknown, row: GroupedRow) => row["class_."]?.name || "N/A",
    },
    {
      header: t("lessonPlan.topic.Section"),
      accessor: "section",
      className: "align-top py-1",
      cell: (_: unknown, row: GroupedRow) => row["section."]?.name || "N/A",
    },
    {
      header: t("lessonPlan.topic.Subject Group"),
      accessor: "subject_group",
      className: "align-top py-1",
      cell: (_: unknown, row: GroupedRow) => row["subject_group."]?.name || "N/A",
    },
    {
      header: t("lessonPlan.topic.Subject"),
      accessor: "subject",
      className: "align-top py-1",
      cell: (_: unknown, row: GroupedRow) => row["subject."]?.name || "N/A",
    },
    {
      header: t("lessonPlan.topic.Lesson"),
      accessor: "lesson_name",
      className: "align-top py-1",
      cell: (_: unknown, row: GroupedRow) => {
        const lessonName = row["lesson_name."]?.name || "N/A";
        return <div className="text-sm">{lessonName}</div>;
      },
    },
    {
      header: t("lessonPlan.topic.Topics"),
      accessor: "topics",
      className: "align-top py-1",
      cell: (_: unknown, row: GroupedRow) => (
        <div className="space-y-1">
          {row.topics.map((t) => (
            <div key={t.id} className="text-sm">
              {t.name}
            </div>
          ))}
        </div>
      ),
    },
    {
      header: t("lessonPlan.topic.Action"),
      accessor: "action",
      className: "align-top py-1",
      cell: (_: unknown, row: GroupedRow) => (
        <div className="flex items-center gap-x-4">
          {actions?.includes("EDIT") && (
          <button
            type="button"
            title={t("lessonPlan.topic.Edit")}
            className="cursor-pointer"
            disabled={!row.id}
            onClick={() => handleEdit(row.id)}
          >
            <RiEdit2Fill
              size={22}
              className={`text-gray-400 ${row.id ? "hover:text-lime-600" : "opacity-40"}`}
            />
          </button>
          )}
          {actions?.includes("DELETE") && (
          <button
            type="button"
            title={t("lessonPlan.topic.Delete")}
            className="cursor-pointer"
            onClick={() => handleDelete(row.id)}
          >
            <RiDeleteBin5Fill
              size={22}
              className="text-gray-400 hover:text-red-700"
            />
          </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <section className="mx-auto flex justify-between items-center rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex items-center">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-4 mr-4">
            <MdOutlineTopic size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t("lessonPlan.topic.Topic Plan")}
            </h2>
            <div className="text-[13px] font-normal tracking-wide text-gray-400 mt-1">
              {t("lessonPlan.topic.View the created topics grouped by class, section, and subject")}
            </div>
          </div>
        </div>
        {actions?.includes("ADD") && (
        <button
          onClick={() => router.push("/school-admin/lesson-plan/topic/create")}
          className="bg-[#4E99AD] text-white rounded-md w-20 h-10"
        >
          {t("lessonPlan.topic.Create")}
        </button>
        )}
      </section>
      {/* Table Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mt-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
              <MdTopic size={24} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                {t("lessonPlan.topic.Topic List")}
              </h2>
              <p className="text-[12.5px] text-gray-400">
                {t("lessonPlan.topic.View the created topics grouped by class, section, and subject")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 mt-3 md:mt-0">
            <Input
              placeholder={t("lessonPlan.topic.Search topics...")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64 h-10   placeholder:text-gray-400/60 placeholder:font-normal"
            />
            <ExportMenu
              model="school.topic"
              userId={Number(localStorage.getItem("userId")) || 1}
              unique_by={[
                "class_ name",
                "section name",
                "subject name",
                "lesson_name name",
                "subject_group name",
              ]}
              fields={[
                "class_.name",
                "section.name",
                "subject_group.name",
                "subject.name",
                "name",
                "lesson.name",
              ]}
              options={["csv", "excel", "pdf", "print"]}
              tableRef={tableRef}
              filters={buildExportFilters(search)}
              disabled={loading || filtered.length === 0}
            />
          </div>
        </div>

        <div ref={tableRef} className="table-print-container">
          {actions?.includes("VIEW") && (
          <CommonTable<GroupedRow>
            columns={columns}
            data={filtered as GroupedRow[]}
            loading={loading}
            className="mt-3"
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
        title={t("lessonPlan.topic.Delete Topic Group?")}
        message={`${t("lessonPlan.topic.Are you sure you want to delete all topics in this group")} ${t("lessonPlan.topic.This action cannot be undone.")}`}
        confirmLabel={t("lessonPlan.topic.Delete")}
        cancelLabel={t("lessonPlan.topic.Cancel")}
        type="delete"
      />
    </>
  );
};

export default TopicPage;