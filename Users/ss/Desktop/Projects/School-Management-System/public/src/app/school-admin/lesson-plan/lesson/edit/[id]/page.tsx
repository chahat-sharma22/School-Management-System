/* eslint-disable max-len */
"use client";
import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import { PiBookOpenTextFill } from "react-icons/pi";
import {
  updateLesson,
  updateLessonName,
  addLessonNameToCombination,
  getLessonDataForCombination,
  deleteLessonName
} from "@/lib/api/lesson-plan/lesson";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { lessonSchema } from "../../lessonValidations";
import { RxCross2 } from "react-icons/rx";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useTranslation } from "react-i18next";

interface LessonForm {
  classId: string;
  sectionId: string;
  subjectGroupId: string;
  subjectId: string;
  lessonNames: string[];
}

interface GroupedLessonData {
  lessonIds: number[];
  allLessonNames: { id: number; name: string; sequence?: number; lessonId: number }[];
}

const EditLessonPage = ({ params }: any): React.ReactNode => {
  const { t } = useTranslation();
  // Preselected names from RPC
  const [preselected, setPreselected] = useState<{
    className: string;
    sectionName: string;
    subjectGroupName: string;
    subjectName: string;
  }>({ className: "", sectionName: "", subjectGroupName: "", subjectName: "" });

  // Loading states
  const [loading, setLoading] = useState(false);

  // Form state
  const [form, setForm] = useState({
    classId: "",
    sectionId: "",
    subjectGroupId: "",
    subjectId: "",
    lessonNames: [""]
  });
  // Track initial form to detect changes
  const [initialForm, setInitialForm] = useState<LessonForm | null>(null);

  // Track all lesson IDs in this group for batch operations
  const [groupedLessonData, setGroupedLessonData] = useState<GroupedLessonData>({
    lessonIds: [],
    allLessonNames: []
  });

  // Keep metadata aligned with form.lessonNames (id/lessonId/sequence)
  const [lessonNameMeta, setLessonNameMeta] = useState<Array<{ id: number; lessonId: number; sequence?: number }>>([]);
  // Map of original lesson_name values to detect renames on save
  const [initialLessonNameMap, setInitialLessonNameMap] = useState<Record<number, { name: string; sequence?: number }>>(
    {}
  );

  // Local errors from Yup validation
  const [errors, setErrors] = useState<{
    classId?: string;
    sectionId?: string;
    subjectGroupId?: string;
    subjectId?: string;
    lessonNames?: string;
  }>({});

  // Confirmation modals
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [lessonNameToDelete, setLessonNameToDelete] = useState<{ idx: number; name: string } | null>(null);

  const router = useRouter();

  // Load ALL combinations via aggregated API, derive the one for this lesson id
  useEffect(() => {
    const loadData = async (): Promise<void> => {
      try {
        setLoading(true);
        const res = await getLessonDataForCombination(0 as any, 0 as any, 0 as any, 0 as any);
        const payload = (res as any)?.result ?? res;
        const combos: any[] = Array.isArray(payload?.combinations) ? payload.combinations : [];

        const lessonId = Number(params?.id);
        const combo = combos.find((c: any) => Array.isArray(c?.lesson_ids) && c.lesson_ids.includes(lessonId));
        if (!combo) throw new Error("Lesson combination not found");

        // Build lesson names array and meta
        type NameMeta = { id: number; name: string; sequence?: number; lessonId: number };
        const rawNames = Array.isArray(combo?.lesson_names) ? combo.lesson_names : [];
        const names: NameMeta[] = rawNames
          .map(
            (x: any): NameMeta => ({
              id: Number(x?.id || 0),
              name: String(x?.name || ""),
              sequence: Number(x?.sequence || 0),
              lessonId: Number(x?.lesson_id || lessonId)
            })
          )
          .sort((a: NameMeta, b: NameMeta) => (a.sequence || 0) - (b.sequence || 0));

        const lessonIds: number[] = (Array.isArray(combo?.lesson_ids) ? combo.lesson_ids : []).filter(
          (n: any) => typeof n === "number"
        );

        setGroupedLessonData({ lessonIds, allLessonNames: names });
        setLessonNameMeta(names.map((n) => ({ id: n.id, lessonId: n.lessonId, sequence: n.sequence })));
        setInitialLessonNameMap(
          Object.fromEntries(
            names.filter((n) => n.id && n.id > 0).map((n) => [n.id, { name: n.name, sequence: n.sequence }])
          )
        );

        const filled: LessonForm = {
          classId: String(combo.class_id || ""),
          sectionId: String(combo.section_id || ""),
          subjectGroupId: String(combo.subject_group_id || ""),
          subjectId: String(combo.subject_id || ""),
          lessonNames: names.length > 0 ? names.map((n) => n.name) : [""]
        };

        setForm(filled);
        setInitialForm(filled);
        setPreselected({
          className: String(combo.class_name ?? combo.class?.name ?? combo.class_id ?? ""),
          sectionName: String(combo.section_name ?? combo.section?.name ?? combo.section_id ?? ""),
          subjectGroupName: String(
            combo.subject_group_name ?? combo.subject_group?.name ?? combo.subject_group_id ?? ""
          ),
          subjectName: String(combo.subject_name ?? combo.subject?.name ?? combo.subject_id ?? "")
        });
      } catch (err) {
        console.error("Error loading edit form:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [params.id]);

  // Helper to check deep equality of forms
  const areFormsEqual = (a: LessonForm, b: LessonForm): boolean => {
    if (a.classId !== b.classId) return false;
    if (a.sectionId !== b.sectionId) return false;
    if (a.subjectGroupId !== b.subjectGroupId) return false;
    if (a.subjectId !== b.subjectId) return false;
    if (a.lessonNames.length !== b.lessonNames.length) return false;
    for (let i = 0; i < a.lessonNames.length; i++) {
      if ((a.lessonNames[i] || "").trim() !== (b.lessonNames[i] || "").trim()) return false;
    }
    return true;
  };

  const isDirty = initialForm ? !areFormsEqual(form as LessonForm, initialForm) : false;

  // Handlers
  const handleChange = (field: keyof LessonForm, value: string): void => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleLessonNameChange = (idx: number, value: string): void => {
    setForm((prev) => {
      const lessonNames = [...prev.lessonNames];
      lessonNames[idx] = value;
      return { ...prev, lessonNames };
    });
    if (errors.lessonNames) {
      setErrors((prev) => ({ ...prev, lessonNames: undefined }));
    }
  };

  const handleAddLessonName = (): void => {
    setForm((prev) => ({ ...prev, lessonNames: [...prev.lessonNames, ""] }));
    setLessonNameMeta((prev) => [
      ...prev,
      {
        id: 0,
        lessonId: groupedLessonData.lessonIds[0] || Number(params?.id) || 0,
        sequence: prev.length > 0 ? (prev[prev.length - 1]?.sequence || 0) + 10 : 10
      }
    ]);
  };

  const handleRemoveLessonName = (idx: number): void => {
    if (form.lessonNames.length <= 1) return;

    const currentValue = (form.lessonNames[idx] || "").trim();
    const meta = lessonNameMeta[idx];

    // New unsaved row: if empty, remove silently; if filled, do not show cross (we hide it in UI), so ignore here
    if (!meta || (meta.id ?? 0) <= 0) {
      if (currentValue.length === 0) {
        setForm((prev) => {
          const lessonNames = prev.lessonNames.filter((_, i) => i !== idx);
          return { ...prev, lessonNames };
        });
        setLessonNameMeta((prev) => prev.filter((_, i) => i !== idx));
      }
      return;
    }

    // Existing saved name: ask confirmation then delete via API
    setLessonNameToDelete({ idx, name: currentValue });
    setDeleteModalOpen(true);
  };

  const confirmDeleteLessonName = async (): Promise<void> => {
    if (!lessonNameToDelete) return;

    const { idx } = lessonNameToDelete;
    const meta = lessonNameMeta[idx];

    if (meta && meta.id > 0) {
      try {
        await deleteLessonName(meta.id);

        // Remove locally
        setForm((prev) => {
          const lessonNames = prev.lessonNames.filter((_, i) => i !== idx);
          return { ...prev, lessonNames };
        });
        setLessonNameMeta((prev) => prev.filter((_, i) => i !== idx));

        toast.custom((tItem: any) => (
          <Toast type="success" message={t("lessonPlan.lesson.Lesson name deleted")} onClose={() => toast.dismiss(tItem.id)} />
        ));
      } catch (error: any) {
        console.error("Failed to delete lesson name:", error);
        // toast.custom((t: any) => (
        //   <Toast type="error" message={error?.message || "Failed to delete lesson name"} onClose={() => toast.dismiss(t.id)} />
        // ));
      }
    }

    setDeleteModalOpen(false);
    setLessonNameToDelete(null);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setSaveModalOpen(true);
  };

  const confirmSave = async (): Promise<void> => {
    // Validate via Yup
    try {
      await lessonSchema.validate(form, { abortEarly: false });
      setErrors({});
    } catch (validationError: any) {
      const newErrors: Record<string, string> = {};
      validationError.inner?.forEach((err: any) => {
        if (err.path && !newErrors[err.path]) {
          newErrors[err.path] = err.message;
        }
      });
      setErrors(newErrors);
      setSaveModalOpen(false);
      return;
    }

    setLoading(true);
    try {
      const trimmedNames = form.lessonNames.map((n) => n.trim());

      // Update renamed existing rows
      for (let idx = 0; idx < trimmedNames.length; idx++) {
        const name = trimmedNames[idx];
        const meta = lessonNameMeta[idx];
        if (!meta || meta.id <= 0) continue;

        const original = initialLessonNameMap[meta.id];
        if (!original) continue;

        if (name !== original.name || (meta.sequence ?? 0) !== (original.sequence ?? 0)) {
          await updateLessonName(meta.id, {
            name,
            sequence: meta.sequence
          });
        }
      }

      // Create new lesson names via addLessonNameToCombination
      const createPayload = trimmedNames
        .map((name, idx) => ({ name, idx }))
        .filter(({ name, idx }) => name.length > 0 && (lessonNameMeta[idx]?.id ?? 0) <= 0)
        .map(({ name, idx }) => ({ name, sequence: lessonNameMeta[idx]?.sequence || (idx + 1) * 10 }));

      if (createPayload.length > 0) {
        const classId = Number(form.classId);
        const sectionId = Number(form.sectionId);
        const subjectGroupId = Number(form.subjectGroupId);
        const subjectId = Number(form.subjectId);

        for (const payload of createPayload) {
          await addLessonNameToCombination(classId, sectionId, subjectGroupId, subjectId, {
            name: payload.name,
            sequence: payload.sequence,
            active: true
          });
        }
      }

      // No combination metadata updates here
      await updateLesson({
        id: groupedLessonData.lessonIds[0] || Number(params?.id)
      } as any);

      toast.custom((tItem: any) => (
        <Toast type="success" message={t("lessonPlan.lesson.Lesson updated successfully!")} onClose={() => toast.dismiss(tItem.id)} />
      ));

      router.push("/school-admin/lesson-plan/lesson");
    } catch (error) {
      console.error("Failed to update lessons:", error);
    } finally {
      setLoading(false);
      setSaveModalOpen(false);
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
              {t("lessonPlan.lesson.Edit Lesson Group")}
            </h2>
            <div className="text-[12.5px] font-normal font-heading tracking-wide text-gray-400 mt-1">
              {t("lessonPlan.lesson.Edit all lesson names for this class, section, and subject combination")}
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
                disabled
              >
                <option value={form.classId}>{preselected.className || form.classId}</option>
              </select>
            </FormField>
          </div>
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("lessonPlan.lesson.Section")} required error={errors.sectionId}>
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.sectionId}
                onChange={(e) => handleChange("sectionId", e.target.value)}
                disabled
              >
                <option value={form.sectionId}>{preselected.sectionName || form.sectionId}</option>
              </select>
            </FormField>
          </div>
        </div>

        {/* Row 2: Subject Group & Subject */}
        <div className="flex gap-4 items-center">
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("lessonPlan.lesson.Subject Group")} required error={errors.subjectGroupId}>
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.subjectGroupId}
                onChange={(e) => handleChange("subjectGroupId", e.target.value)}
                disabled
              >
                <option value={form.subjectGroupId}>{preselected.subjectGroupName || form.subjectGroupId}</option>
              </select>
            </FormField>
          </div>
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("lessonPlan.lesson.Subject")} required error={errors.subjectId}>
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.subjectId}
                onChange={(e) => handleChange("subjectId", e.target.value)}
                disabled
              >
                <option value={form.subjectId}>{preselected.subjectName || form.subjectId}</option>
              </select>
            </FormField>
          </div>
        </div>

        {/* Row 3: Lesson Names */}
        <div>
          <div className="flex justify-end items-center mb-3">
            <button
              type="button"
              onClick={handleAddLessonName}
              disabled={loading}
              className="bg-[#4E99AD] text-white px-4 py-1.75 rounded hover:bg-[#4E99AD] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
            >
              {t("lessonPlan.lesson.Add More")}
            </button>
          </div>

          <div className="space-y-3">
            {form.lessonNames.map((name, idx) => {
              const meta = lessonNameMeta[idx];
              const isExisting = !!meta && (meta.id ?? 0) > 0;
              const isNewAndEmpty = !isExisting && (name || "").trim().length === 0;
              const showCross = isExisting || isNewAndEmpty; // hide cross for new & filled rows
              return (
                <div key={idx} className="flex gap-3 items-end">
                  <div className="flex-1">
                    <FormField
                      label={`${t("lessonPlan.lesson.Lesson Name")} ${idx + 1}`}
                      required
                      error={idx === 0 ? errors.lessonNames : undefined}
                    >
                      <Input
                        value={name}
                        onChange={(e) => handleLessonNameChange(idx, e.target.value)}
                        placeholder={`${t("lessonPlan.lesson.Enter lesson name")} ${idx + 1}`}
                        disabled={loading}
                        className="placeholder:text-gray-300   placeholder:text-sm"
                      />
                    </FormField>
                  </div>

                  {showCross && form.lessonNames.length > 1 && (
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
              );
            })}
          </div>

          {errors.lessonNames && <p className="text-red-500 text-sm mt-1">{errors.lessonNames}</p>}
        </div>

        {/* Row 4: Save Button aligned to right */}
        <div className="flex justify-end pt-4 gap-2">
          <button
            className="bg-gray-300 text-white px-6 py-1.5 rounded hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            type="button"
            disabled={loading}
            onClick={() => router.push("/school-admin/lesson-plan/lesson")}
          >
            {t("lessonPlan.lesson.Cancel")}
          </button>
          <button
            className="bg-[#4E99AD] text-white px-6 py-1.5 rounded hover:bg-[#4E99AD] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            type="submit"
            disabled={loading || !isDirty}
          >
            {loading ? t("lessonPlan.lesson.Saving...") : t("lessonPlan.lesson.Save")}
          </button>
        </div>
      </form>

      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        title={t("lessonPlan.lesson.Save Changes?")}
        message={t("lessonPlan.lesson.Are you sure you want to save the changes to this lesson? This action will update the lesson data.")}
        confirmLabel={t("lessonPlan.lesson.Save")}
        cancelLabel={t("lessonPlan.lesson.Cancel")}
        type="save"
      />
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setLessonNameToDelete(null);
        }}
        onConfirm={confirmDeleteLessonName}
        title={t("lessonPlan.lesson.Delete Lesson Name?")}
        message={t("lessonPlan.lesson.Are you sure you want to delete {{name}}? This action cannot be undone.",{name: lessonNameToDelete?.name || t("lessonPlan.lesson.this lesson name")})}
        confirmLabel={t("lessonPlan.lesson.Delete")}
        cancelLabel={t("lessonPlan.lesson.Cancel")}
        type="delete"
      />
    </section>
  );
};

export default EditLessonPage;
