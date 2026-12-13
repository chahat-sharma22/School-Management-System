"use client";
import { FormField } from "@/components/forms/FormField";
import { useState, useEffect, useRef } from "react";
import { MdOutlineLibraryBooks, MdLibraryBooks } from "react-icons/md";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { Input } from "@/components/ui/Input";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { PiWarningDuotone } from "react-icons/pi";
import { Modal } from "@/components/ui/Modal"; // Import the reusable Modal component
import { X } from "lucide-react";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";

// Import APIs
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";
import { fetchSubjectGroups } from "@/lib/api/academics/subject-group";
import { fetchSubjects } from "@/lib/api/academics/subjects";
import { getTopicDataForCombination } from "@/lib/api/lesson-plan/topic";
import { toggleTopicCompletion } from "@/lib/api/lesson-plan/manage-syllabus-status";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

// Validation Schema
const searchSchema = yup.object().shape({
  classId: yup.string().required("Class is required"),
  sectionId: yup.string().required("Section is required"),
  subjectGroupId: yup.string().required("Subject Group is required"),
  subjectId: yup.string().required("Subject is required"),
});

const dateSchema = yup.object().shape({
  completionDate: yup.string().required("Completion date is required"),
});

interface SearchForm {
  classId: string;
  sectionId: string;
  subjectGroupId: string;
  subjectId: string;
}

interface DateForm {
  completionDate: string;
}

interface Topic {
  id: number;
  name: string;
  completion_date: string | null;
  is_completed: boolean;
  topic_name_id: number;
  sequence?: number;
}

interface Lesson {
  id: number;
  title: string;
  topics: Topic[];
}

type Row = {
  rowType: "lesson" | "topic";
  index?: number;
  lessonTitle?: string;
  topicId?: number;
  topicName?: string;
  completionDate?: string;
  isCompleted?: boolean;
  lessonIndex?: number;
  topicIndex?: number;
  topicNameId?: number;
};

// Delete Confirmation Modal Component
function DeleteConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Are you sure?",
  message = "This action will mark the topic as incomplete. You won’t be able to revert this!",
  confirmLabel = "Yes, mark as incomplete",
  cancelLabel = "Cancel",
  type = "delete",
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  type?: "delete" | "save";
}) {
  if (!isOpen) return null;

  // Color scheme based on type
  const color = type === "save" ? "[#4E99AD]" : "red";
  const iconClass = type === "save" ? "text-[#4E99AD]" : "text-red-500";
  const confirmBtnClass =
    type === "save"
      ? "bg-[#4E99AD] hover:bg-[#4E99AD] hover:opacity-90 text-white"
      : "bg-red-600 hover:bg-red-700 text-white";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-sm p-6 text-center">
        <div className="flex flex-col items-center">
          <PiWarningDuotone className={`${iconClass} mb-4`} size={48} />
          <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
          <p className="text-gray-600 mt-2 text-sm whitespace-pre-line">
            {message}
          </p>
          <div className="mt-6 flex justify-center gap-4">
            <button
              onClick={onConfirm}
              className={`${confirmBtnClass} px-4 py-2 cursor-pointer rounded-md font-medium`}
            >
              {confirmLabel}
            </button>
            <button
              onClick={onClose}
              className="border border-gray-300 text-gray-700 cursor-pointer px-4 py-2 rounded-md hover:bg-gray-100 font-medium"
            >
              {cancelLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SyllabusStatus() {
  const { t } = useTranslation();
  const searchSchema = yup.object().shape({
  classId: yup.string().required(t("lessonPlan.syllabusStatus.Class is required")),
  sectionId: yup.string().required(t("lessonPlan.syllabusStatus.Section is required")),
  subjectGroupId: yup.string().required(t("lessonPlan.syllabusStatus.Subject Group is required")),
  subjectId: yup.string().required(t("lessonPlan.syllabusStatus.Subject is required")),
});

const dateSchema = yup.object().shape({
  completionDate: yup.string().required(t("lessonPlan.syllabusStatus.Completion date is required")),
});


  // Dropdown data state
  const [classOptions, setClassOptions] = useState<
    { id: number; name: string; sections: number[] }[]
  >([]);
  const [sectionOptions, setSectionOptions] = useState<
    { id: number; name: string }[]
  >([]);
  const [subjectGroupOptions, setSubjectGroupOptions] = useState<
    {
      id: number;
      name: string;
      class_: number;
      sections: number[];
      subjects: number[];
    }[]
  >([]);
  const [allSubjects, setAllSubjects] = useState<
    { id: number; name: string }[]
  >([]);

  // Loading states
  const [loadingInitial, setLoadingInitial] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingSave, setLoadingSave] = useState(false);
  const actions = getModuleActions("Lesson Plan", "Manage Syllabus Status");

  // Data state
  const [syllabusData, setSyllabusData] = useState<Lesson[]>([]);
  const [searchPerformed, setSearchPerformed] = useState(false);

  // Modal state
  const [showDateModal, setShowDateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<{
    lessonIndex: number;
    topicIndex: number;
    topicNameId: number;
  } | null>(null);

  // Search term state
  const [searchTerm, setSearchTerm] = useState("");

  // Form setup
  const searchForm = useForm<SearchForm>({
    resolver: yupResolver(searchSchema),
    defaultValues: {
      classId: "",
      sectionId: "",
      subjectGroupId: "",
      subjectId: "",
    },
  });

  const dateForm = useForm<DateForm>({
    resolver: yupResolver(dateSchema),
    defaultValues: {
      completionDate: "",
    },
  });

  const { watch: watchSearch } = searchForm;
  const watchedValues = watchSearch();
  const tableRef = useRef<HTMLDivElement>(null);
  

  // Load initial dropdown data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoadingInitial(true);

        // Fetch classes
        const classesData = await fetchClasses();
        const classesArray = Array.isArray(classesData?.result)
          ? classesData.result
          : classesData;
        setClassOptions(classesArray || []);

        // Fetch all sections
        const sectionsData = await fetchSections();
        let sectionsArray: any[] = [];
        if (
          sectionsData &&
          typeof sectionsData === "object" &&
          "sections" in sectionsData
        ) {
          sectionsArray = (sectionsData as { sections: any[] }).sections || [];
        } else if (
          sectionsData &&
          typeof sectionsData === "object" &&
          "result" in sectionsData
        ) {
          const result = (sectionsData as { result: unknown }).result;
          sectionsArray = Array.isArray(result) ? result : [];
        } else if (Array.isArray(sectionsData)) {
          sectionsArray = sectionsData as any[];
        }
        const sortedSections = sectionsArray
          .slice() // avoid mutating original array
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

        setSectionOptions(sortedSections);;

        // Fetch all subject groups
        const subjectGroupsData = await fetchSubjectGroups();
        const subjectGroupsArray = Array.isArray(subjectGroupsData?.result)
          ? subjectGroupsData.result
          : subjectGroupsData;
        setSubjectGroupOptions(subjectGroupsArray || []);

        // Fetch all subjects
        const subjectsData = await fetchSubjects();
        setAllSubjects(Array.isArray(subjectsData) ? subjectsData : []);
      } catch (error) {
        console.error("Failed to fetch initial data:", error);
        // toast.custom((t) => (
        //   <Toast
        //     type="error"
        //     message="Failed to load form data"
        //     onClose={() => toast.dismiss(t.id)}
        //   />
        // ));
      } finally {
        setLoadingInitial(false);
      }
    };

    loadInitialData();
  }, []);

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    const { classId, sectionId, subjectGroupId, subjectId } = searchForm.getValues();
    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)], ["class_", "=", parseInt(classId)], ["section", "=", parseInt(sectionId)], ["subject_group", "=", parseInt(subjectGroupId)], ["subject", "=", parseInt(subjectId)]);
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

  // Reset dependent fields when parent field changes
  useEffect(() => {
    searchForm.setValue("sectionId", "");
    searchForm.setValue("subjectGroupId", "");
    searchForm.setValue("subjectId", "");
  }, [watchedValues.classId]);

  useEffect(() => {
    searchForm.setValue("subjectGroupId", "");
    searchForm.setValue("subjectId", "");
  }, [watchedValues.sectionId]);

  useEffect(() => {
    searchForm.setValue("subjectId", "");
  }, [watchedValues.subjectGroupId]);

  // Filter sections for selected class
  const selectedClassObj = classOptions.find(
    (cls) => String(cls.id) === watchedValues.classId
  );
  const filteredSections =
    selectedClassObj && Array.isArray(selectedClassObj.sections)
      ? sectionOptions.filter((sec) =>
        selectedClassObj.sections.includes(Number(sec.id))
      )
      : [];

  // Filter subject groups for selected class and section
  const filteredSubjectGroups =
    selectedClassObj && watchedValues.sectionId
      ? subjectGroupOptions.filter(
        (sg) =>
          sg.class_ === selectedClassObj.id &&
          Array.isArray(sg.sections) &&
          sg.sections.includes(Number(watchedValues.sectionId))
      )
      : [];

  // Find the selected subject group object
  const selectedSubjectGroupObj = filteredSubjectGroups.find(
    (sg) => String(sg.id) === watchedValues.subjectGroupId
  );

  // Build subject options for the selected subject group
  const subjectOptionsForGroup =
    selectedSubjectGroupObj && Array.isArray(selectedSubjectGroupObj.subjects)
      ? selectedSubjectGroupObj.subjects.map((subjId: number) => {
        const subj = allSubjects?.find?.((s: any) => s.id === subjId);
        return {
          value: String(subjId),
          label: subj ? subj.name : `Subject ${subjId}`,
        };
      })
      : [];

  // Get selected subject name for display
  const selectedSubjectName =
    subjectOptionsForGroup.find(
      (subj) => subj.value === watchedValues.subjectId
    )?.label || "";

  // Format date to DD-MM-YYYY
  const formatDate = (date: string | null) => {
    if (!date) return "";
    const [year, month, day] = date.split("-");
    return `${day}-${month}-${year}`;
  };

  // Handle search
  const handleSearch = async (data: SearchForm) => {
    try {
      setLoadingSearch(true);
      setSyllabusData([]);
      setSearchPerformed(false);

      // Pass the search criteria to the API
      const response = await getTopicDataForCombination(
        parseInt(data.classId),
        parseInt(data.sectionId),
        parseInt(data.subjectGroupId),
        parseInt(data.subjectId)
      );

      let transformedData: Lesson[] = [];

      if (response?.combinations && Array.isArray(response.combinations)) {
        // Group combinations by lesson_name_id to create lessons
        const lessonMap = new Map<number, any>();

        response.combinations.forEach((combination: any) => {
          const lessonKey = combination.lesson_name_id;
          const lessonName = combination.lesson_name_name;

          if (!lessonMap.has(lessonKey)) {
            lessonMap.set(lessonKey, {
              id: lessonKey,
              title: lessonName,
              topics: [],
            });
          }

          const lesson = lessonMap.get(lessonKey);

          // Add topics from this combination to the lesson
          if (
            combination.topic_names &&
            Array.isArray(combination.topic_names)
          ) {
            combination.topic_names.forEach((topicName: any) => {
              // Check if topic already exists to avoid duplicates
              const existingTopic = lesson.topics.find(
                (t: any) => t.topic_name_id === topicName.id
              );

              if (!existingTopic) {
                lesson.topics.push({
                  id: topicName.topic_id,
                  name: topicName.name,
                  completion_date: topicName.completion_date,
                  is_completed: topicName.status === "completed",
                  topic_name_id: topicName.id,
                  sequence: topicName.sequence,
                });
              }
            });

            // Sort topics by sequence
            lesson.topics.sort(
              (a: any, b: any) => (a.sequence || 0) - (b.sequence || 0)
            );
          }
        });

        // Convert map to array
        transformedData = Array.from(lessonMap.values());

        // Sort lessons by title or ID if needed
        transformedData.sort((a, b) => a.title.localeCompare(b.title));
      }
      setSyllabusData(transformedData);
      setSearchPerformed(true);

      if (transformedData.length === 0) {
        toast.custom((tItem) => (
          <Toast
            type="info"
            message={t("lessonPlan.syllabusStatus.No data found for the selected criteria")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      } else {
        const totalTopics = transformedData.reduce(
          (sum, lesson) => sum + lesson.topics.length,
          0
        );
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={t(
         "lessonPlan.syllabusStatus.foundLessonsWithTopics",
      {
        lessonCount: transformedData.length,
        topicCount: totalTopics
      }
    )}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    } catch (error: any) {
      console.error("Failed to fetch syllabus data:", error);
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message={error?.message || "Failed to fetch syllabus data"}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
      setSearchPerformed(true);
    } finally {
      setLoadingSearch(false);
    }
  };

  // Handle toggle - open modal for incomplete topics or confirmation for marking incomplete
  const handleToggle = (
    lessonIndex: number,
    topicIndex: number,
    topicNameId: number,
    isCompleted: boolean
  ) => {
    if (!isCompleted) {
      // Opening modal for completion
      setSelectedTopic({ lessonIndex, topicIndex, topicNameId });
      setShowDateModal(true);
      dateForm.reset({ completionDate: "" });
    } else {
      // Show confirmation modal for marking incomplete
      setSelectedTopic({ lessonIndex, topicIndex, topicNameId });
      setShowDeleteModal(true);
    }
  };

  // Handle completion date save
  const handleDateSave = async (data: DateForm) => {
    if (!selectedTopic) return;

    await handleToggleCompletion(
      selectedTopic.topicNameId,
      data.completionDate,
      "complete",
      selectedTopic.lessonIndex,
      selectedTopic.topicIndex
    );

    setShowDateModal(false);
    setSelectedTopic(null);
  };

  // Handle toggle completion API call
  const handleToggleCompletion = async (
    topicNameId: number,
    completionDate: string | null,
    action: "complete" | "incomplete",
    lessonIndex: number,
    topicIndex: number
  ) => {
    try {
      setLoadingSave(true);

      await toggleTopicCompletion({
        topic_name_id: topicNameId,
        completion_date: completionDate,
        action: action,
      });

      // Update local state
      setSyllabusData((prev) =>
        prev.map((lesson, i) =>
          i === lessonIndex
            ? {
              ...lesson,
              topics: lesson.topics.map((topic, j) =>
                j === topicIndex
                  ? {
                    ...topic,
                    is_completed: action === "complete",
                    completion_date: completionDate,
                  }
                  : topic
              ),
            }
            : lesson
        )
      );

      toast.custom((tItem) => (
        <Toast
          type="success"
          message={`Topic marked as ${action === "complete" ? t("lessonPlan.syllabusStatus.completed" ):t("lessonPlan.syllabusStatus.incomplete")
            }`}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } catch (error: any) {
      console.error("Failed to toggle topic completion:", error);
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message={error?.message || "Failed to update topic status"}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setLoadingSave(false);
    }
  };

  // Prepare table data
  const rows: Row[] = syllabusData.flatMap((lesson, i) => [
    {
      rowType: "lesson" as const,
      index: i + 1,
      lessonTitle: lesson.title,
      lessonIndex: i,
    },
    ...lesson.topics.map(
      (topic, j): Row => ({
        rowType: "topic",
        lessonIndex: i,
        topicIndex: j,
        topicId: topic.id,
        topicName: topic.name,
        completionDate: topic.completion_date || "",
        isCompleted: topic.is_completed,
        topicNameId: topic.topic_name_id,
      })
    ),
  ]);

  // Filter rows based on search term
  const filteredRows = searchTerm
    ? rows.filter((row) => {
      if (row.rowType === "lesson") {
        return row.lessonTitle
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase());
      } else {
        return row.topicName
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase());
      }
    })
    : rows;

  // Table columns - Updated with custom toggle button
  const columns: Column<Row>[] = [
    // {
    //   header: "#",
    //   accessor: "index",
    //   cell: (value, row) =>
    //     row.rowType === "lesson" ? (value as number) : null,
    // },
    // {
    //   header: "Topic Lesson",
    //   accessor: "lessonTitle",
    //   cell: (_value, row) =>
    //     row.rowType === "lesson" ? (
    //       <span className="font-semibold text-[15px]">{row.lessonTitle}</span>
    //     ) : (
    //       <span className="inline-block pl-4">
    //         {(row.lessonIndex! + 1)}.{(row.topicIndex! + 1)} {row.topicName}
    //       </span>
    //     ),
    // },
    {
      header: t("lessonPlan.syllabusStatus.Lesson Topic"),
      accessor: "lessonTitle",
      cell: (_value, row) =>
        row.rowType === "lesson" ? (
          <span className="font-semibold text-[14px]">
            <span className="text-black">{row.index}.&nbsp;</span> {row.lessonTitle}
          </span>
        ) : (
          <span className="inline-block pl-2">
            {row.lessonIndex! + 1}.{row.topicIndex! + 1} {row.topicName}
          </span>
        ),
    },
    {
      header: t("lessonPlan.syllabusStatus.Topic Completion Date"),
      accessor: "completionDate",
      cell: (value, row) =>
        row.rowType === "topic" ? (
          <span className="m-0">{formatDate(value as string)}</span>
        ) : null,
    },
    {
      header: t("lessonPlan.syllabusStatus.Status"),
      accessor: "isCompleted",
      cell: (value, row) =>
        row.rowType === "topic" ? (
          (value as boolean) ? (
            <span className="bg-[#4E99AD]/10 text-[#4E99AD] px-2 py-1 text-xs rounded">
              Completed
            </span>
          ) : (
            <span className="bg-gray-300/40 text-black px-2 py-1 text-xs rounded">
              Incomplete
            </span>
          )
        ) : null,
    },
    {
      header:  t("lessonPlan.syllabusStatus.Action"),
      accessor: "action",
      cell: (_value, row) =>
        row.rowType === "topic" ? (
          <div>
            {actions?.includes("EDIT") && (
              <label
                style={{
                  fontSize: "14px",
                  position: "relative",
                  display: "inline-block",
                  width: "3.0em",
                  height: "1.6em",
                }}
              >
                <input
                  type="checkbox"
                  checked={row.isCompleted}
                  onChange={() =>
                    handleToggle(
                      row.lessonIndex!,
                      row.topicIndex!,
                      row.topicNameId!,
                      row.isCompleted!
                    )
                  }
                  style={{ opacity: 0, width: 0, height: 0 }}
                  disabled={loadingSave}
                />
                <span
                  style={{
                    position: "absolute",
                    cursor: loadingSave ? "not-allowed" : "pointer",
                    top: -1,
                    left: 0,
                    right: 0,
                    bottom: -1,
                    backgroundColor: row.isCompleted ? "#4E99AD" : "#fff",
                    border: `1px solid ${row.isCompleted ? "#4E99AD" : "#adb5bd"}`,
                    borderRadius: "30px",
                    transition: "0.4s",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      height: "1.2em",
                      width: "1.2em",
                      borderRadius: "20px",
                      left: row.isCompleted ? "1.3em" : "0.1em",
                      top: "0.2em",
                      bottom: "0.2em",
                      backgroundColor: row.isCompleted ? "#fff" : "#adb5bd",
                      transition: "0.4s",
                    }}
                  />
                </span>
              </label>
            )}
          </div>
        ) : null,
    },
  ];

  return (
    <>
      {/* Search Section */}
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex justify-between items-center">
          <div className="flex items-center mb-6">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <MdOutlineLibraryBooks size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("lessonPlan.syllabusStatus.Manage Syllabus Status")}
              </h2>
              <div className="text-[12.5px] font-normal font-heading tracking-wide text-gray-400 mt-1">
                {t("lessonPlan.syllabusStatus.Select criteria to manage the status for the topics")}
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={searchForm.handleSubmit(handleSearch)}>
          <div className="flex gap-2 items-end">
            <div className="flex-1 min-w-[200px]">
              <FormField
                label={t("lessonPlan.syllabusStatus.Class")}
                required
                error={searchForm.formState.errors.classId?.message}
              >
                <select
                  {...searchForm.register("classId")}
                  disabled={loadingInitial || loadingSearch}
                  className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">
                    {loadingInitial ? t("lessonPlan.syllabusStatus.Loading classes...") : t("lessonPlan.syllabusStatus.Select Class")}
                  </option>
                  {classOptions.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="flex-1 min-w-[200px]">
              <FormField
                label={t("lessonPlan.syllabusStatus.Section")}
                required
                error={searchForm.formState.errors.sectionId?.message}
              >
                <select
                  {...searchForm.register("sectionId")}
                  disabled={
                    loadingInitial || loadingSearch || !watchedValues.classId
                  }
                  className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">{t("lessonPlan.syllabusStatus.Select Section")}</option>
                  {filteredSections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="flex-1 min-w-[200px]">
              <FormField
                label={t("lessonPlan.syllabusStatus.Subject Group")}
                required
                error={searchForm.formState.errors.subjectGroupId?.message}
              >
                <select
                  {...searchForm.register("subjectGroupId")}
                  disabled={
                    loadingInitial || loadingSearch || !watchedValues.sectionId
                  }
                  className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">{t("lessonPlan.syllabusStatus.Select Subject Group")}</option>
                  {filteredSubjectGroups.map((sg) => (
                    <option key={sg.id} value={sg.id}>
                      {sg.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="flex-1 min-w-[200px]">
              <FormField
                label={t("lessonPlan.syllabusStatus.Subject")}
                required
                error={searchForm.formState.errors.subjectId?.message}
              >
                <select
                  {...searchForm.register("subjectId")}
                  disabled={
                    loadingInitial ||
                    loadingSearch ||
                    !watchedValues.subjectGroupId
                  }
                  className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">{t("lessonPlan.syllabusStatus.Select Subject")}</option>
                  {subjectOptionsForGroup.map((subj) => (
                    <option key={subj.value} value={subj.value}>
                      {subj.label}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <button
              type="submit"
              disabled={loadingSearch}
              className="mb-2 bg-[#4E99AD] text-white px-3 py-1.5 rounded disabled:opacity-50"
            >
              {loadingSearch ? t("lessonPlan.syllabusStatus.Searching..."): t("lessonPlan.syllabusStatus.Search")}
            </button>
          </div>
        </form>
      </section>

      {/* Table Section - Only show if search has been performed */}
      {searchPerformed && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mt-4">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
                <MdLibraryBooks size={24} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {t("lessonPlan.syllabusStatus.Syllabus Status For") + " " + selectedSubjectName}
                </h2>
                <p className="text-[12.5px] text-gray-400">
                  {t("lessonPlan.syllabusStatus.View the created topics grouped by class, section, and subject")}
                </p>
              </div>
            </div>

            {/* Search + Export */}
            <div className="flex items-center gap-3 mt-3 md:mt-0">
              <Input
                placeholder={t("lessonPlan.syllabusStatus.Search topics and lessons...")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64 h-10 placeholder:italic placeholder:text-gray-400/60 placeholder:font-normal"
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
                ]}
                options={["print"]}
                tableRef={tableRef}
                filters={buildExportFilters(searchTerm)}
                disabled={filteredRows.length === 0}
              />
            </div>
          </div>

          {/* Table */}
          <div ref={tableRef} className="table-print-container">
            {actions?.includes("VIEW") && (
              <CommonTable<Row>
                columns={columns}
                data={filteredRows}
                isDashboard
                loading={false}
                className="mt-3"
                currentPage={1}
                pageSize={filteredRows.length}
                totalItems={filteredRows.length}
                onPageChange={() => { }}
                onPageSizeChange={() => { }}
              />
            )}
          </div>
        </div>
      )}

      {/* Completion Date Modal */}
      {showDateModal && (
        <Modal
          isOpen={showDateModal}
          onClose={() => {
            setShowDateModal(false);
            setSelectedTopic(null);
          }}
          title={t("lessonPlan.syllabusStatus.Topic Completion Date")}
          subTitle={t("lessonPlan.syllabusStatus.Select the completion date for the topic")}
          icon={<MdOutlineLibraryBooks />}
          size="md"
          showClose={true}
        >
          <form onSubmit={dateForm.handleSubmit(handleDateSave)} className="p-4">
            <FormField
              label={t("lessonPlan.syllabusStatus.Topic Completion Date")}
              required
              error={dateForm.formState.errors.completionDate?.message}
            >
              <Input
                type="date"
                {...dateForm.register("completionDate")}
                className="w-full"
              />
            </FormField>

            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => {
                  setShowDateModal(false);
                  setSelectedTopic(null);
                }}
                disabled={loadingSave}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50"
              >
                {t("lessonPlan.syllabusStatus.Cancel")}
              </button>
              <button
                type="submit"
                disabled={loadingSave}
                className="px-4 py-2 bg-[#4E99AD] text-white rounded hover:bg-[#4E99AD] hover:opacity-90 disabled:opacity-50"
              >
                {loadingSave ? t("lessonPlan.syllabusStatus.Saving...") : t("lessonPlan.syllabusStatus.Save")}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedTopic && (
        <DeleteConfirmationModal
          isOpen={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false);
            setSelectedTopic(null);
          }}
          onConfirm={() => {
            handleToggleCompletion(
              selectedTopic.topicNameId,
              null,
              "incomplete",
              selectedTopic.lessonIndex,
              selectedTopic.topicIndex
            );
            setShowDeleteModal(false);
            setSelectedTopic(null);
          }}
          title={t("lessonPlan.syllabusStatus.Confirm Mark as Incomplete")}
          message={t("lessonPlan.syllabusStatus.Are you sure you want to mark this topic as incomplete? This will remove the completion date.")}
          confirmLabel={t("lessonPlan.syllabusStatus.Yes, mark as incomplete")}
          cancelLabel={t("lessonPlan.syllabusStatus.Cancel")}
          type="delete"
        />
      )}
    </>
  );
}