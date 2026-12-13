"use client";
import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/LessonPlanForm";
import { lessonSchema } from "../lessonValidations";
import { fetchClasses } from "@/lib/api/academics/classes";
import { PiBookOpenTextFill } from "react-icons/pi";
import { createLessons } from "@/lib/api/lesson-plan/lesson";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { fetchSections } from "@/lib/api/academics/sections";
import { fetchSubjectGroups } from "@/lib/api/academics/subject-group";
import { fetchSubjects } from "@/lib/api/academics/subjects";
import { RxCross2 } from "react-icons/rx";
import { useTranslation } from "react-i18next";

interface LessonForm {
  classId: string;
  sectionId: string;
  subjectGroupId: string;
  subjectId: string;
  lessonNames: string[];
}

interface LessonFormErrors {
  classId?: string;
  sectionId?: string;
  subjectGroupId?: string;
  subjectId?: string;
  lessonNames?: string;
}

const AddLessonPage = () => {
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

  // Loading states for better UX
  const [loadingClasses, setLoadingClasses] = useState(false);

  // Form state
  const [form, setForm] = useState<LessonForm>({
    classId: "",
    sectionId: "",
    subjectGroupId: "",
    subjectId: "",
    lessonNames: [""],
  });
  const [errors, setErrors] = useState<LessonFormErrors>({});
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
        // setSectionOptions(sectionsArray);

        const sortedSections = sectionsArray
        .slice() // avoid mutating original array
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

        setSectionOptions(sortedSections);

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
            label: subj ? subj.name : t("lessonPlan.lesson.Subject {{id}}", { id: subjId }),
          };
        })
      : [];

  const handleChange = (field: keyof LessonForm, value: string) => {
    setForm((prev) => {
      const newForm = { ...prev, [field]: value };

      // Reset dependent fields when parent field changes (same logic as timetable)
      if (field === "classId") {
        newForm.sectionId = "";
        newForm.subjectGroupId = "";
        newForm.subjectId = "";
      } else if (field === "sectionId") {
        newForm.subjectGroupId = "";
        newForm.subjectId = "";
      } else if (field === "subjectGroupId") {
        newForm.subjectId = "";
      }

      return newForm;
    });
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleLessonNameChange = (idx: number, value: string) => {
    setForm((prev) => {
      const lessonNames = [...prev.lessonNames];
      lessonNames[idx] = value;
      return { ...prev, lessonNames };
    });
    // Clear lesson names error when user starts typing
    if (errors.lessonNames) {
      setErrors((prev) => ({ ...prev, lessonNames: undefined }));
    }
  };

  const handleAddLessonName = () => {
    setForm((prev) => ({ ...prev, lessonNames: [...prev.lessonNames, ""] }));
  };

  const handleRemoveLessonName = (idx: number) => {
    if (form.lessonNames.length <= 1) return; // Prevent removing the last lesson name

    setForm((prev) => {
      const lessonNames = prev.lessonNames.filter((_, i) => i !== idx);
      return { ...prev, lessonNames };
    });
  };

  // Remove manual validate in favor of Yup schema
  const validate = async () => {
    try {
      await lessonSchema.validate(form, { abortEarly: false });
      setErrors({});
      return true;
    } catch (validationError: any) {
      const newErrors: LessonFormErrors = {};
      validationError.inner?.forEach((err: any) => {
        if (err.path && !newErrors[err.path as keyof LessonFormErrors]) {
          newErrors[err.path as keyof LessonFormErrors] = err.message;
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
      const validLessonNames = form.lessonNames.filter((name) => name.trim());

      await createLessons({
        names: validLessonNames.map((n) => n.trim()),
        class_: Number(form.classId),
        section: Number(form.sectionId),
        subject_group: Number(form.subjectGroupId),
        subject: Number(form.subjectId),
      });

      toast.custom((tItem) => (
        <Toast
          type="info"
            message={t("lessonPlan.lesson.lessons created successfully", { count: validLessonNames.length })}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));

      router.push("/school-admin/lesson-plan/lesson");
    } catch (error: any) {
      console.error("Failed to create lessons:", error);
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message={error?.message || "Failed to create lesson(s). Please try again."}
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
            <PiBookOpenTextFill size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t("lessonPlan.lesson.Add Lesson")}
            </h2>
            <div className="text-[12.5px] font-normal font-heading tracking-wide text-gray-400 mt-1">
              {t("lessonPlan.lesson.Add lesson plan for particular class & subject-group")}
            </div>
          </div>
        </div>
        <div>
          <button
            className="bg-[#4E99AD] text-white px-4 py-1.5 rounded"
            onClick={() => router.push("/school-admin/lesson-plan/lesson")}
          >
            {t("lessonPlan.lesson.Back")}
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Row 1: Class & Section */}
        <div className="flex gap-4 items-center">
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("lessonPlan.lesson.Class")}required error={errors.classId}>
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.classId}
                onChange={(e) => handleChange("classId", e.target.value)}
                disabled={loading || loadingClasses}
              >
                <option value="">
                  {loadingClasses ? t("lessonPlan.lesson.Loading classes...") : t("lessonPlan.lesson.Select Class")}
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
            <FormField label={t("lessonPlan.lesson.Section")} required error={errors.sectionId}>
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.sectionId}
                onChange={(e) => handleChange("sectionId", e.target.value)}
                disabled={loading || !form.classId}
              >
                <option value="">{t("lessonPlan.lesson.Select Section")}</option>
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
              label={t("lessonPlan.lesson.Subject Group")}
              required
              error={errors.subjectGroupId}
            >
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.subjectGroupId}
                onChange={(e) => handleChange("subjectGroupId", e.target.value)}
                disabled={loading || !form.sectionId}
              >
                <option value="">{t("lessonPlan.lesson.Select Subject Group")}</option>
                {filteredSubjectGroups.map((sg) => (
                  <option key={sg.id} value={sg.id}>
                    {sg.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("lessonPlan.lesson.Subject")} required error={errors.subjectId}>
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.subjectId}
                onChange={(e) => handleChange("subjectId", e.target.value)}
                disabled={loading || !form.subjectGroupId}
              >
                <option value="">{t("lessonPlan.lesson.Select Subject")}</option>
                {subjectOptionsForGroup.map((subj) => (
                  <option key={subj.value} value={subj.value}>
                    {subj.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </div>
        <div className="flex justify-end items-center mb-3">
          <button
            type="button"
            onClick={handleAddLessonName}
            disabled={loading}
            className="bg-[#4E99AD] text-white px-3 py-1.5 mb-2 rounded hover:bg-[#4E99AD] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {t("lessonPlan.lesson.Add More")}
          </button>
        </div>
        {/* Row 3: Lesson Names with Add More */}
        <div>
          {/* <div className="flex justify-between items-center "> */}
            <div className="space-y-3">
              {form.lessonNames.map((name, idx) => (
                <div key={idx} className="flex gap-3 items-end">
                  <div className="flex-1">
                    <FormField label={t("lessonPlan.lesson.Lesson Name")}required>
                      <Input
                        value={name}
                        onChange={(e) =>
                          handleLessonNameChange(idx, e.target.value)
                        }
                        error={idx === 0 ? errors.lessonNames : undefined}
                        placeholder={`${t("lessonPlan.lesson.enter lesson name")} ${idx + 1}`}
                        disabled={loading}
                        className="placeholder:text-gray-300   placeholder:text-sm"
                      />
                    </FormField>
                  </div>
                  {form.lessonNames.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveLessonName(idx)}
                      disabled={loading}
                      className="text-red-500 hover:text-red-700 flex items-center justify-center p-2 mb-1 transition-colors"
                      aria-label={t("lessonPlan.lesson.Remove lesson name")}
                    >
                      <RxCross2 size={20} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Lesson Name Inputs */}

          {errors.lessonNames && (
            <p className="text-red-500 text-sm mt-1">{errors.lessonNames}</p>
          )}
        {/* </div> */}

        {/* Row 4: Save Button aligned to right */}
        <div className="flex justify-end pt-4">
          <button
            className="bg-[#4E99AD] text-white px-4 py-1.5 rounded"
            type="submit"
            disabled={loading}
          >
            {loading ? t("lessonPlan.lesson.Saving...") : t("lessonPlan.lesson.Save")}
          </button>
        </div>
      </form>
    </section>
  );
};

export default AddLessonPage;