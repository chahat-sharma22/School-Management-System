"use client";
import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import { topicSchema } from "@/app/school-admin/lesson-plan/topic/topicValidations";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { MdAlignHorizontalLeft } from "react-icons/md";
import { RxCross2 } from "react-icons/rx";
import ConfirmModal from "@/components/ui/ConfirmModal";
import {
  getTopicDataForCombination,
  deleteTopicName,
  addTopicNameToCombination,
  updateTopicCombination,
  updateTopic
} from "@/lib/api/lesson-plan/topic";
import { useTranslation } from "react-i18next";

interface TopicForm {
  classId: string;
  sectionId: string;
  subjectGroupId: string;
  subjectId: string;
  lessonId: string;
  lessonNameId: string;
  topicNames: string[];
}

interface TopicFormErrors {
  classId?: string;
  sectionId?: string;
  subjectGroupId?: string;
  subjectId?: string;
  lessonId?: string;
  lessonNameId?: string;
  topicNames?: string;
}

interface PreselectedNames {
  className: string;
  sectionName: string;
  subjectGroupName: string;
  subjectName: string;
  lessonName: string;
  lessonNameName: string;
}

interface TopicNameMeta {
  id: number;
  topicId: number;
  sequence?: number;
}

interface GroupedTopicData {
  topicIds: number[];
  allTopicNames: { id: number; name: string; sequence?: number; topicId: number }[];
}

const EditTopicPage = ({ params }: { params: Promise<{ id: string }> }) => {
  const { t } = useTranslation();
  const [topicId, setTopicId] = useState<string>("");
  const [preselected, setPreselected] = useState<PreselectedNames>({
    className: "",
    sectionName: "",
    subjectGroupName: "",
    subjectName: "",
    lessonName: "",
    lessonNameName: ""
  });

  const [form, setForm] = useState<TopicForm>({
    classId: "",
    sectionId: "",
    subjectGroupId: "",
    subjectId: "",
    lessonId: "",
    lessonNameId: "",
    topicNames: [""]
  });

  const [initialForm, setInitialForm] = useState<TopicForm | null>(null);
  const [topicNameMeta, setTopicNameMeta] = useState<TopicNameMeta[]>([]);
  const [initialTopicNameMap, setInitialTopicNameMap] = useState<Record<number, { name: string; sequence?: number }>>(
    {}
  );
  const [groupedTopicData, setGroupedTopicData] = useState<GroupedTopicData>({
    topicIds: [],
    allTopicNames: []
  });

  const [errors, setErrors] = useState<TopicFormErrors>({});
  const [loading, setLoading] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [topicNameToDelete, setTopicNameToDelete] = useState<{
    idx: number;
    name: string;
  } | null>(null);

  const router = useRouter();

  // Extract params on component mount
  useEffect(() => {
    const extractParams = async () => {
      const resolvedParams = await params;
      setTopicId(resolvedParams.id);
    };
    extractParams();
  }, [params]);

  const loadTopicData = async () => {
    if (!topicId) return;

    try {
      setLoading(true);
      const res = await getTopicDataForCombination();
      const payload = res?.result ?? res;
      const combos: any[] = Array.isArray(payload?.combinations) ? payload.combinations : [];

      const topicIdNumber = Number(topicId);
      const combo = combos.find((c: any) => Array.isArray(c?.topic_ids) && c.topic_ids.includes(topicIdNumber));
      if (!combo) throw new Error("Topic combination not found");

      type NameMeta = { id: number; name: string; sequence?: number; topicId: number };
      const rawNames = Array.isArray(combo?.topic_names) ? combo.topic_names : [];
      const names: NameMeta[] = rawNames
        .map(
          (x: any): NameMeta => ({
            id: Number(x?.id || 0),
            name: String(x?.name || "").trim(),
            sequence: Number(x?.sequence || 0),
            topicId: Number(x?.topic_id || topicIdNumber)
          })
        )
        .sort((a: NameMeta, b: NameMeta) => (a.sequence || 0) - (b.sequence || 0));

      const topicIds: number[] = (Array.isArray(combo?.topic_ids) ? combo.topic_ids : []).filter(
        (n: any) => typeof n === "number"
      );

      setGroupedTopicData({ topicIds, allTopicNames: names });
      setTopicNameMeta(names.map((n) => ({ id: n.id, topicId: n.topicId, sequence: n.sequence })));
      setInitialTopicNameMap(
        Object.fromEntries(
          names.filter((n) => n.id && n.id > 0).map((n) => [n.id, { name: n.name, sequence: n.sequence }])
        )
      );

      const filled: TopicForm = {
        classId: String(combo.class_id || ""),
        sectionId: String(combo.section_id || ""),
        subjectGroupId: String(combo.subject_group_id || ""),
        subjectId: String(combo.subject_id || ""),
        lessonId: String(combo.lesson_id || ""),
        lessonNameId: String(combo.lesson_name_id || ""),
        topicNames: names.length > 0 ? names.map((n) => n.name) : [""]
      };

      setForm(filled);
      setInitialForm(filled);
      setPreselected({
        className: String(combo.class_name ?? combo.class?.name ?? combo.class_id ?? ""),
        sectionName: String(combo.section_name ?? combo.section?.name ?? combo.section_id ?? ""),
        subjectGroupName: String(combo.subject_group_name ?? combo.subject_group?.name ?? combo.subject_group_id ?? ""),
        subjectName: String(combo.subject_name ?? combo.subject?.name ?? combo.subject_id ?? ""),
        lessonName: String(combo.lesson_name ?? combo.lesson?.name ?? combo.lesson_id ?? ""),
        lessonNameName: String(combo.lesson_name_name ?? combo.lesson_name_id ?? "")
      });
    } catch (error) {
      console.error("Failed to load topic data:", error);
      toast.custom((tItem) => (
        <Toast type="error" message={t("lessonPlan.topic.Failed to load topic data")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTopicData();
  }, [topicId]);

  const areFormsEqual = (a: TopicForm, b: TopicForm) => {
    if (a.classId !== b.classId) return false;
    if (a.sectionId !== b.sectionId) return false;
    if (a.subjectGroupId !== b.subjectGroupId) return false;
    if (a.subjectId !== b.subjectId) return false;
    if (a.lessonId !== b.lessonId) return false;
    if (a.lessonNameId !== b.lessonNameId) return false;
    if (a.topicNames.length !== b.topicNames.length) return false;
    for (let i = 0; i < a.topicNames.length; i++) {
      if ((a.topicNames[i] || "").trim() !== (b.topicNames[i] || "").trim()) return false;
    }
    return true;
  };

  const isDirty = initialForm ? !areFormsEqual(form, initialForm) : false;

  const handleChange = (field: keyof TopicForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleTopicNameChange = (idx: number, value: string) => {
    const trimmedValue = value.replace(/,/g, "").trim(); // Remove commas to prevent concatenation
    setForm((prev) => {
      const topicNames = [...prev.topicNames];
      topicNames[idx] = trimmedValue;
      return { ...prev, topicNames };
    });
    setTopicNameMeta((prev) => {
      const meta = [...prev];
      if (meta[idx]) {
        meta[idx] = { ...meta[idx], sequence: meta[idx].sequence || (idx + 1) * 10 };
      }
      return meta;
    });
    if (errors.topicNames) {
      setErrors((prev) => ({ ...prev, topicNames: undefined }));
    }
  };

  const handleAddTopicName = () => {
    setForm((prev) => ({
      ...prev,
      topicNames: [...prev.topicNames, ""]
    }));
    setTopicNameMeta((prev) => {
      const newSequence = prev.length > 0 ? (prev[prev.length - 1]?.sequence || 0) + 10 : 10;
      return [
        ...prev,
        {
          id: 0,
          topicId: groupedTopicData.topicIds[0] || Number(topicId) || 0,
          sequence: newSequence
        }
      ];
    });
  };

  const handleRemoveTopicName = (idx: number) => {
    if (form.topicNames.length <= 1) return;

    const currentValue = (form.topicNames[idx] || "").trim();
    const meta = topicNameMeta[idx];

    if (!meta || (meta.id ?? 0) <= 0) {
      if (currentValue.length === 0) {
        setForm((prev) => {
          const topicNames = prev.topicNames.filter((_, i) => i !== idx);
          return { ...prev, topicNames };
        });
        setTopicNameMeta((prev) => prev.filter((_, i) => i !== idx));
      }
      return;
    }

    setTopicNameToDelete({ idx, name: currentValue });
    setDeleteModalOpen(true);
  };

  const confirmDeleteTopicName = async () => {
    if (!topicNameToDelete) return;

    const { idx } = topicNameToDelete;
    const meta = topicNameMeta[idx];

    if (meta && meta.id > 0) {
      try {
        await deleteTopicName(meta.id);

        setForm((prev) => {
          const topicNames = prev.topicNames.filter((_, i) => i !== idx);
          return { ...prev, topicNames };
        });
        setTopicNameMeta((prev) => prev.filter((_, i) => i !== idx));

        toast.custom((tItem) => <Toast type="success" message={t("lessonPlan.topic.Topic name deleted" )}onClose={() => toast.dismiss(tItem.id)} />);
      } catch (error: any) {
        console.error("Failed to delete topic name:", error);
        // toast.custom((t) => (
        //   <Toast
        //     type="error"
        //     message={error?.message || "Failed to delete topic name"}
        //     onClose={() => toast.dismiss(t.id)}
        //   />
        // ));
      }
    }

    setDeleteModalOpen(false);
    setTopicNameToDelete(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaveModalOpen(true);
  };

  const confirmSave = async () => {
    try {
      await topicSchema().validate(form, { abortEarly: false });
      setErrors({});
    } catch (validationError: any) {
      const newErrors: TopicFormErrors = {};
      validationError.inner?.forEach((err: any) => {
        if (err.path && !newErrors[err.path as keyof TopicFormErrors]) {
          newErrors[err.path as keyof TopicFormErrors] = err.message;
        }
      });
      setErrors(newErrors);
      setSaveModalOpen(false);
      return;
    }

    setLoading(true);
    try {
      const trimmedNames = form.topicNames
        .map((n) => n.trim())
        .filter((n, index, self) => n.length > 0 && self.indexOf(n) === index); // Remove duplicates

      // Update existing topic names individually
      trimmedNames.map(async (name, idx) => {
        const meta = topicNameMeta[idx];
        if (!meta || meta.id <= 0) return;
        const original = initialTopicNameMap[meta.id];
        if (!original) return;
        if (name !== original.name || (meta.sequence ?? 0) !== (original.sequence ?? 0)) {
          await updateTopicCombination({
            classId: Number(form.classId),
            sectionId: Number(form.sectionId),
            subjectGroupId: Number(form.subjectGroupId),
            subjectId: Number(form.subjectId),
            lessonNameId: Number(form.lessonNameId),
            updates: {
              topic_names: [["write", [meta.id], { name, sequence: meta.sequence }]]
            }
          });
        }
      });

      // Create new topic names
      const createPayload = trimmedNames
        .map((name, idx) => ({ name, idx }))
        .filter(({ name, idx }) => name.length > 0 && (topicNameMeta[idx]?.id ?? 0) <= 0)
        .map(({ name, idx }) => ({
          name,
          sequence: topicNameMeta[idx]?.sequence || (idx + 1) * 10
        }));

      if (createPayload.length > 0) {
        const classId = Number(form.classId);
        const sectionId = Number(form.sectionId);
        const subjectGroupId = Number(form.subjectGroupId);
        const subjectId = Number(form.subjectId);
        const lessonNameId = Number(form.lessonNameId);

        for (const payload of createPayload) {
          await addTopicNameToCombination({
            classId,
            sectionId,
            subjectGroupId,
            subjectId,
            lessonNameId,
            topicNameData: {
              name: payload.name,
              sequence: payload.sequence,
              active: true
            }
          });
        }
      }

      // Update topic metadata
      await updateTopic({
        id: Number(topicId),
        class_: Number(form.classId),
        section: Number(form.sectionId),
        subject_group: Number(form.subjectGroupId),
        subject: Number(form.subjectId),
        lesson_name: Number(form.lessonNameId)
      });

      // Reload data to ensure UI reflects server state
      await loadTopicData();

      toast.custom((tItem) => (
        <Toast type="success" message={t("lessonPlan.topic.Topic updated successfully!")} onClose={() => toast.dismiss(tItem.id)} />
      ));

      router.push("/school-admin/lesson-plan/topic");
    } catch (error: any) {
      console.error("Failed to update topic:", error);
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message={error?.message || "Failed to update topic. Please try again."}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setLoading(false);
      setSaveModalOpen(false);
    }
  };

  // Don't render the form until we have the topic ID
  if (!topicId) {
    return (
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex justify-center items-center h-64">
          <div className="text-gray-500">{t("lessonPlan.topic.Loading...")}</div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
      <div className="flex justify-between items-center">
        <div className="flex items-center mb-6">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <MdAlignHorizontalLeft size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t("lessonPlan.topic.Edit Topic")}</h2>
            <div className="text-[12.5px] font-normal font-heading tracking-wide text-gray-400 mt-1">
              {t("lessonPlan.topic.Edit topic names for the selected lesson")}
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
        <div className="flex gap-4 items-center">
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("lessonPlan.topic.Class")}required error={errors.classId}>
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
            <FormField label={t("lessonPlan.topic.Section")} required error={errors.sectionId}>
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

        <div className="flex gap-4 items-center">
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("lessonPlan.topic.Subject Group")} required error={errors.subjectGroupId}>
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
            <FormField label={t("lessonPlan.topic.Subject")}required error={errors.subjectId}>
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.subjectId}
                onChange={(e) => handleChange("subjectId", e.target.value)}
                disabled
              >
                <option value={form.subjectId}>{preselected.subjectName || form.subjectId}</option>
              </select>
            </FormField>
          </div>
        </div>

        <div className="flex gap-4 items-center">
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("lessonPlan.topic.Lesson")} required error={errors.lessonNameId}>
              <select
                className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                value={form.lessonNameId}
                onChange={(e) => handleChange("lessonNameId", e.target.value)}
                disabled
              >
                <option value={form.lessonNameId}>{preselected.lessonNameName || form.lessonNameId}</option>
              </select>
            </FormField>
          </div>
        </div>

        <div>
          <div className="flex justify-end items-center mb-3">
            <button
              type="button"
              onClick={handleAddTopicName}
              disabled={loading}
              className="bg-[#4E99AD] text-white px-4 py-1.75 rounded hover:bg-[#4E99AD] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
            >
              {t("lessonPlan.topic.Add More")}
            </button>
          </div>

          <div className="space-y-3">
            {form.topicNames.map((name, idx) => {
              const meta = topicNameMeta[idx];
              const isExisting = !!meta && (meta.id ?? 0) > 0;
              const isNewAndEmpty = !isExisting && (name || "").trim().length === 0;
              const showCross = isExisting || isNewAndEmpty;
              return (
                <div key={idx} className="flex gap-3 items-end">
                  <div className="flex-1">
                    <FormField
                      label={`Topic Name ${idx + 1}`}
                      required
                      error={idx === 0 ? errors.topicNames : undefined}
                    >
                      <Input
                        value={name}
                        onChange={(e) => handleTopicNameChange(idx, e.target.value)}
                        placeholder={t("lessonPlan.topic.enter topic name") + ` ${idx + 1}`} 
                        disabled={loading}
                        className="placeholder:text-gray-300   placeholder:text-sm"
                      />
                    </FormField>
                  </div>
                  {showCross && form.topicNames.length > 1 && (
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
              );
            })}
          </div>
          {errors.topicNames && <p className="text-red-500 text-sm mt-1">{errors.topicNames}</p>}
        </div>

        <div className="flex justify-end pt-4 gap-2">
          <button
            className="bg-gray-300 text-white px-6 py-1.5 rounded hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            type="button"
            disabled={loading}
            onClick={() => router.push("/school-admin/lesson-plan/topic")}
          >
            {t("lessonPlan.topic.Cancel")}
          </button>
          <button
            className="bg-[#4E99AD] text-white px-6 py-1.5 rounded hover:bg-[#4E99AD] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            type="submit"
            disabled={loading || !isDirty}
          >
            {loading ? t("lessonPlan.topic.Saving...") : t("lessonPlan.topic.Save")}
          </button>
        </div>
      </form>

      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        title={t("lessonPlan.topic.Save Changes?")}
        message={t("lessonPlan.topic.Are you sure you want to save the changes to this topic? This action will update the topic data.")}
        confirmLabel={t("lessonPlan.topic.Save")}
        cancelLabel={t("lessonPlan.topic.Cancel")}
        type="save"
      />
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setTopicNameToDelete(null);
        }}
        onConfirm={confirmDeleteTopicName}
        title={t("lessonPlan.topic.Delete Topic Name?")}
        message={`Are you sure you want to delete "${topicNameToDelete?.name || "this topic name"}"? This action cannot be undone.`}
        confirmLabel={t("lessonPlan.topic.Delete")}
        cancelLabel={t("lessonPlan.topic.Cancel")}
        type="delete"
      />
    </section>
  );
};

export default EditTopicPage;
