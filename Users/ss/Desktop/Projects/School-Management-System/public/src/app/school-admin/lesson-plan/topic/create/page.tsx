"use client";
import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import { topicSchema } from "../topicValidations";
import { fetchClasses } from "@/lib/api/academics/classes";
import { createTopic } from "@/lib/api/lesson-plan/topic";
import { getLessonDataForCombination } from "@/lib/api/lesson-plan/lesson";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { fetchSections } from "@/lib/api/academics/sections";
import { fetchSubjectGroups } from "@/lib/api/academics/subject-group";
import { fetchSubjects } from "@/lib/api/academics/subjects";
import { RxCross2 } from "react-icons/rx";
import { MdAlignHorizontalLeft } from "react-icons/md";
import { useTranslation } from "react-i18next";

interface TopicForm {
  classId: string;
  sectionId: string;
  subjectGroupId: string;
  subjectId: string;
  lessonId: string;
  topicNames: string[];
}

interface TopicFormErrors {
  classId?: string;
  sectionId?: string;
  subjectGroupId?: string;
  subjectId?: string;
  lessonId?: string;
  topicNames?: string;
}

// Add interface for lesson data structure
interface LessonName {
  id: number;
  name: string;
  sequence?: number;
  lesson_id?: number;
}

interface LessonCombination {
  class_id: number;
  section_id: number;
  subject_group_id: number;
  subject_id: number;
  lesson_names: LessonName[];
}

interface LessonPair {
  id: number;
  name: string;
  sequence: number;
}

const AddTopicPage = () => {
   const { t } = useTranslation();
  // Dropdown data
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
  const [lessonOptions, setLessonOptions] = useState<
    { id: number; name: string }[]
  >([]); // each lesson name displayed as its own row

  // Loading states for better UX
  const [loadingClasses, setLoadingClasses] = useState(false);

  // Form state
  const [form, setForm] = useState<TopicForm>({
    classId: "",
    sectionId: "",
    subjectGroupId: "",
    subjectId: "",
    lessonId: "",
    topicNames: [""],
  });
  const [errors, setErrors] = useState<TopicFormErrors>({});
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  // Fetch initial data on mount
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoadingClasses(true);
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
        setLoadingClasses(false);
      }
    };

    loadInitialData();
  }, []);

  // Filter sections for selected class (same logic as timetable)
  const selectedClassObj = classOptions.find(
    (cls) => String(cls.id) === form.classId
  );
  const filteredSections =
    selectedClassObj && Array.isArray(selectedClassObj.sections)
      ? sectionOptions.filter((sec) =>
          selectedClassObj.sections.includes(Number(sec.id))
        )
      : [];

  // Filter subject groups for selected class and section (same logic as timetable)
  const filteredSubjectGroups =
    selectedClassObj && form.sectionId
      ? subjectGroupOptions.filter(
          (sg) =>
            sg.class_ === selectedClassObj.id &&
            Array.isArray(sg.sections) &&
            sg.sections.includes(Number(form.sectionId))
        )
      : [];

  // Find the selected subject group object
  const selectedSubjectGroupObj = filteredSubjectGroups.find(
    (sg) => String(sg.id) === form.subjectGroupId
  );

  // Build subject options for the selected subject group (same logic as timetable)
  const subjectOptionsForGroup =
    selectedSubjectGroupObj && Array.isArray(selectedSubjectGroupObj.subjects)
      ? selectedSubjectGroupObj.subjects.map((subjId: number) => {
          // Find the subject name from allSubjects
          const subj = allSubjects?.find?.((s: any) => s.id === subjId);
          return {
            value: String(subjId),
            label: subj ? subj.name : `Subject ${subjId}`,
          };
        })
      : [];

  // Handlers
  const handleChange = (field: keyof TopicForm, value: string) => {
    setForm((prev) => {
      const newForm = { ...prev, [field]: value };

      // Reset dependent fields when parent field changes
      if (field === "classId") {
        newForm.sectionId = "";
        newForm.subjectGroupId = "";
        newForm.subjectId = "";
        newForm.lessonId = "";
      } else if (field === "sectionId") {
        newForm.subjectGroupId = "";
        newForm.subjectId = "";
        newForm.lessonId = "";
      } else if (field === "subjectGroupId") {
        newForm.subjectId = "";
        newForm.lessonId = "";
      } else if (field === "subjectId") {
        newForm.lessonId = "";
      }

      return newForm;
    });
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  // Load lessons when subject is selected
  useEffect(() => {
    const loadLessons = async () => {
      if (
        !form.classId ||
        !form.sectionId ||
        !form.subjectGroupId ||
        !form.subjectId
      ) {
        setLessonOptions([]);
        return;
      }

      try {
        const res = await getLessonDataForCombination(
          Number(form.classId),
          Number(form.sectionId),
          Number(form.subjectGroupId),
          Number(form.subjectId)
        );
        const payload = (res as any)?.result ?? res;
        const combos: LessonCombination[] = Array.isArray(payload?.combinations)
          ? payload.combinations
          : [];

        const filteredCombos = combos.filter(
          (c: LessonCombination) =>
            Number(c?.class_id) === Number(form.classId) &&
            Number(c?.section_id) === Number(form.sectionId) &&
            Number(c?.subject_group_id) === Number(form.subjectGroupId) &&
            Number(c?.subject_id) === Number(form.subjectId)
        );

        const pairs: LessonPair[] = filteredCombos.flatMap((c: LessonCombination) => {
          const namesArr: LessonName[] = Array.isArray(c?.lesson_names) ? c.lesson_names : [];
          return namesArr
            .filter((item: LessonName) => item.id && item.name) // Ensure id and name exist
            .map((item: LessonName): LessonPair => ({
              id: Number(item.id), // Use lesson_names.id (e.g., 125, 144)
              name: item.name,
              sequence: Number(item.sequence ?? 0),
            }));
        });
        // Sort by sequence and create dropdown options
        const options = pairs
          // .sort((a, b) => a.sequence - b.sequence)
          .map((p: LessonPair) => ({ id: p.id, name: p.name }));
        setLessonOptions(options);
      } catch (error) {
        console.error("Failed to fetch lessons:", error);
        setLessonOptions([]);
      }
    };

    loadLessons();
  }, [form.classId, form.sectionId, form.subjectGroupId, form.subjectId]);

  // Handlers for topic names
  const handleTopicNameChange = (idx: number, value: string) => {
    setForm((prev) => {
      const topicNames = [...prev.topicNames];
      topicNames[idx] = value;
      return { ...prev, topicNames };
    });
    // Clear topic names error when user starts typing
    if (errors.topicNames) {
      setErrors((prev) => ({ ...prev, topicNames: undefined }));
    }
  };

  const handleAddTopicName = () => {
    setForm((prev) => ({ ...prev, topicNames: [...prev.topicNames, ""] }));
  };

  const handleRemoveTopicName = (idx: number) => {
    if (form.topicNames.length <= 1) return; // Prevent removing the last topic name

    setForm((prev) => {
      const topicNames = prev.topicNames.filter((_, i) => i !== idx);
      return { ...prev, topicNames };
    });
  };

  // Validation function
  const validate = async () => {
    const schema = topicSchema();
    try {
      await schema.validate(form, { abortEarly: false });
      setErrors({});
      return true;
    } catch (validationError: any) {
      const newErrors: TopicFormErrors = {};
      validationError.inner?.forEach((err: any) => {
        if (err.path && !newErrors[err.path as keyof TopicFormErrors]) {
          newErrors[err.path as keyof TopicFormErrors] = err.message;
        }
      });
      setErrors(newErrors);
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const isValid = await validate();
    if (!isValid) return;

    setLoading(true);
    try {
      const validTopicNames = form.topicNames
        .map((n) => n.trim())
        .filter((name) => name);

      await createTopic({
        class_: Number(form.classId),
        section: Number(form.sectionId),
        subject_group: Number(form.subjectGroupId),
        subject: Number(form.subjectId),
        lesson_name: Number(form.lessonId),
        description: undefined,
        completion_date: null,
        status: "incomplete",
        names: validTopicNames,
      });

      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("lessonPlan.topic.Topic created successfully!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));

      router.push("/school-admin/lesson-plan/topic");
    } catch (error: any) {
      console.error("Failed to create topic:", error);
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message={
      //       error?.message || "Failed to create topic. Please try again."
      //     }
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
      <div className="flex justify-between items-center">
        <div className="flex items-center mb-6">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <MdAlignHorizontalLeft size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
             {t("lessonPlan.topic.Add Topic")}
            </h2>
            <div className="text-[12.5px] font-normal font-heading tracking-wide text-gray-400 mt-1">
              {t("lessonPlan.topic.Add topic for particular lesson")}
            </div>
          </div>
        </div>
        <div>
          <button
            className="bg-[#4E99AD] text-white px-4 py-1.5 rounded"
            onClick={() => router.push("/school-admin/lesson-plan/topic")}
          >
            {t("lessonPlan.topic.Back")}
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Row 1: Class & Section */}
        <div className="flex gap-4 items-center">
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("lessonPlan.topic.Class")} required error={errors.classId}>
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.classId}
                onChange={(e) => handleChange("classId", e.target.value)}
                disabled={loading || loadingClasses}
              >
                <option value="">
                  {loadingClasses ? t("lessonPlan.topic.Loading classes...") : t("lessonPlan.topic.Select Class")}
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
            <FormField label={t("lessonPlan.topic.Section")} required error={errors.sectionId}>
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.sectionId}
                onChange={(e) => handleChange("sectionId", e.target.value)}
                disabled={loading || !form.classId}
              >
                <option value="">{t("lessonPlan.topic.Select Section")}</option>
                {filteredSections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </div>

        {/* Row 2: Subject Group & Subject */}
        <div className="flex gap-4 items-center">
          <div className="flex-1 min-w-[200px]">
            <FormField
              label={t("lessonPlan.topic.Subject Group")}
              required
              error={errors.subjectGroupId}
            >
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.subjectGroupId}
                onChange={(e) => handleChange("subjectGroupId", e.target.value)}
                disabled={loading || !form.sectionId}
              >
                <option value="">{t("lessonPlan.topic.Select Subject Group")}</option>
                {filteredSubjectGroups.map((sg) => (
                  <option key={sg.id} value={sg.id}>
                    {sg.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("lessonPlan.topic.Subject")} required error={errors.subjectId}>
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.subjectId}
                onChange={(e) => handleChange("subjectId", e.target.value)}
                disabled={loading || !form.subjectGroupId}
              >
                <option value="">{t("lessonPlan.topic.Select Subject")}</option>
                {subjectOptionsForGroup.map((subj) => (
                  <option key={subj.value} value={subj.value}>
                    {subj.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </div>

        {/* Row 3: Lesson Selection */}
        <div className="flex gap-4 items-center">
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("lessonPlan.topic.Lesson")} required error={errors.lessonId}>
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.lessonId}
                onChange={(e) => handleChange("lessonId", e.target.value)}
                disabled={loading || !form.subjectId}
              >
                <option value="">
                {!form.subjectId
                  ? t("lessonPlan.topic.Select Subject first")
                  : lessonOptions.length === 0
                  ? t("lessonPlan.topic.No lessons found")
                  : t("lessonPlan.topic.Select Lesson")}
              </option>
                {lessonOptions.map((lesson, idx) => (
                  <option key={`${lesson.id}-${idx}`} value={lesson.id}>
                    {lesson.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </div>

        <div className="flex justify-end items-center mb-3">
          <button
            type="button"
            onClick={handleAddTopicName}
            disabled={loading}
            className="bg-[#4E99AD] text-white px-3 py-1.5 mb-2 rounded hover:bg-[#4E99AD] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {t("lessonPlan.topic.Add More")}
          </button>
        </div>

        {/* Row 4: Topic Names */}
        <div>
          <div className="space-y-3">
            {form.topicNames.map((name, idx) => (
              <div key={idx} className="flex gap-3 items-end">
                <div className="flex-1">
                  <FormField label={t("lessonPlan.topic.Topic Name")} required>
                    <Input
                      value={name}
                      onChange={(e) =>
                        handleTopicNameChange(idx, e.target.value)
                      }
                      error={idx === 0 ? errors.topicNames : undefined}
                      placeholder={t("lessonPlan.topic.enter topic name", { index: idx + 1 })}
                      disabled={loading}
                      className="placeholder:text-gray-300   placeholder:text-sm"
                    />
                  </FormField>
                </div>
                {form.topicNames.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveTopicName(idx)}
                    disabled={loading}
                    className="text-red-500 hover:text-red-700 flex items-center justify-center p-2 mb-1 transition-colors"
                    aria-label={t("lessonPlan.topic.Remove topic name")}
                  >
                    <RxCross2 size={20} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {errors.topicNames && (
            <p className="text-red-500 text-sm mt-1">{errors.topicNames}</p>
          )}
        </div>

        <div className="flex justify-end pt-4">
          <button
            className="bg-[#4E99AD] text-white px-4 py-1.5 rounded"
            type="submit"
            disabled={loading}
          >
            {loading ? t("lessonPlan.topic.Saving...") : t("lessonPlan.topic.Save")}
          </button>
        </div>
      </form>
    </section>
  );
};

export default AddTopicPage;