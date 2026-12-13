/* eslint-disable max-len */
"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { HiFolderPlus } from "react-icons/hi2";
import type { SubmitHandler } from "react-hook-form";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import { useRouter, useParams } from "next/navigation";
import { getLessonDataForCombination } from "@/lib/api/lesson-plan/lesson";
import { getTopicDataForCombination } from "@/lib/api/lesson-plan/topic";
import { updateLessonPlan, getLessonPlanById } from "@/lib/api/lesson-plan/manage-lesson-plan";
import PresentationEditor from "@/components/ui/Editor";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { toast } from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useUrl } from "@/shared/hooks/useUrl";
import { fileToBase64 } from "@/shared/lib/utils/helper";
import { useTranslation } from "react-i18next";

interface LessonName {
  id: number;
  name: string;
  sequence: number;
  lesson_name_id: number;
}

interface TopicName {
  id: number;
  name: string;
  sequence: number;
  topic_id: number;
  lesson_name_id: number;
  status: string;
  completion_date: string | null;
}

interface FormData {
  lesson: number;
  topic: number;
  subTopic?: string;
  date: string;
  timeFrom?: string;
  timeTo?: string;
  lectureYouTubeUrl?: string;
  lectureVideo?: FileList | null;
  // lectureVideoThumbnail?: FileList | null;
  attachment?: FileList | null;
  teachingMethod?: string;
  generalObjectives?: string;
  previousKnowledge?: string;
  comprehensiveQuestions?: string;
  presentation?: string;
}

interface LessonPlanResponse {
  id: number;
  lesson: number;
  topic: number;
  sub_topic: string | null;
  date: string;
  time_from: string | null;
  time_to: string | null;
  teaching_method: string | null;
  general_objectives: string | null;
  previous_knowledge: string | null;
  comprehensive_questions: string | null;
  presentation: string | null;
  lecture_video_link: string | null;
  class_name: string;
  section_name: string;
  subject_name: string;
  subject_id: number;
  lesson_name: string;
  topic_name: string;
  class_id: number;
  section_id: number;
  subject_group_id: number;
  subject_group_name: string;
}

const validationSchema: yup.ObjectSchema<FormData> = yup
  .object({
    lesson: yup.number().min(1, "Please select a lesson").required("Lesson is required"),
    topic: yup.number().min(1, "Please select a topic").required("Topic is required"),
    subTopic: yup.string().optional(),
    date: yup
      .string()
      .required("Date is required")
      .matches(/^\d{2}-\d{2}-\d{4}$/, "Date must be in DD-MM-YYYY format")
      .test("is-valid-date", "Invalid date", (value) => {
        if (!value) return false;
        const [day, month, year] = value.split("-").map(Number);
        const date = new Date(year, month - 1, day);
        return (
          date.getDate() === day &&
          date.getMonth() === month - 1 &&
          date.getFullYear() === year &&
          !isNaN(date.getTime())
        );
      }),
    timeFrom: yup.string().optional(),
    timeTo: yup.string().optional(),
    // Remove .nullable() and just use .optional()
    lectureYouTubeUrl: yup.string().url("Invalid URL").optional(),
    // lectureVideoThumbnail: yup
    //   .mixed<FileList>()
    //   .nullable()
    //   .when(["lectureYouTubeUrl", "lectureVideo"], {
    //     is: (lectureYouTubeUrl: string, lectureVideo: FileList) =>
    //       Boolean(lectureYouTubeUrl) || (lectureVideo && lectureVideo.length > 0),
    //     then: (schema) => schema.required("Thumbnail is required"),
    //     otherwise: (schema) => schema.optional()
    //   }),
    lectureVideo: yup.mixed<FileList>().nullable().optional(),
    attachment: yup.mixed<FileList>().nullable().optional(),
    teachingMethod: yup.string().optional(),
    generalObjectives: yup.string().optional(),
    previousKnowledge: yup.string().optional(),
    comprehensiveQuestions: yup.string().optional(),
    presentation: yup.string().optional()
  })
  .required();

export default function EditLessonPlan(): React.ReactNode {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams();
  const lessonPlanId = params?.id ? Number(params.id) : null;

  const [lessonNames, setLessonNames] = useState<LessonName[]>([]);
  const [topicNames, setTopicNames] = useState<TopicName[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  // const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [lessonPlanData, setLessonPlanData] = useState<LessonPlanResponse | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [initialFormData, setInitialFormData] = useState<FormData | null>(null);
  const {
    params: { selectedTeacher }
  } = useUrl();

  // Separate state for presentation content to handle editor updates
  const [presentationContent, setPresentationContent] = useState("");
  const [presentationInitialized, setPresentationInitialized] = useState(false);

  const [classInfo, setClassInfo] = useState({
    classId: 0,
    sectionId: 0,
    subjectId: 0,
    subjectGroupId: 0
  });

  // Individual loading states
  const [lessonsLoaded, setLessonsLoaded] = useState(false);
  const [topicsLoaded, setTopicsLoaded] = useState(false);
  const [lessonPlanLoaded, setLessonPlanLoaded] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    setError,
    watch,
    reset
  } = useForm<FormData>({
    resolver: yupResolver(validationSchema),
    defaultValues: {
      lesson: 0,
      topic: 0,
      subTopic: "",
      date: "",
      timeFrom: "",
      timeTo: "",
      lectureYouTubeUrl: "",
      lectureVideo: null,
      attachment: null,
      teachingMethod: "",
      generalObjectives: "",
      previousKnowledge: "",
      comprehensiveQuestions: "",
      presentation: ""
    }
  });

  const selectedLesson = watch("lesson");
  const watchedValues = watch();

  // Handle client-side mounting to prevent hydration errors
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Watch for form changes
  useEffect(() => {
    if (initialFormData) {
      const currentValues = watchedValues;
      const isChanged = Object.keys(initialFormData).some((key) => {
        const typedKey = key as keyof FormData;
        if (typedKey === "lectureVideo" || typedKey === "attachment") {
          return false; // Skip file inputs for change detection
        }
        return currentValues[typedKey] !== initialFormData[typedKey];
      });
      setHasChanges(isChanged);
    }
  }, [watchedValues, initialFormData]);

  const convertToDisplayDate = (dateStr: string): string => {
    if (!dateStr) return "";
    const [year, month, day] = dateStr.split("-");
    return `${day}-${month}-${year}`;
  };

  const convertToBackendDate = (dateStr: string): string => {
    const [day, month, year] = dateStr.split("-");
    return `${year}-${month}-${day}`;
  };
  useEffect(() => {
    const fetchLessonPlanData = async (): Promise<void> => {
      if (!lessonPlanId || !isMounted) return;
      setFetchingData(true);

      try {
        const rawData = await getLessonPlanById(lessonPlanId);
        const data: LessonPlanResponse = {
          ...rawData,
          class_id: (rawData as any).class_id || (rawData as any)["class_id"] || 0,
          section_id: (rawData as any).section_id || (rawData as any)["section_id"] || 0,
          subject_group_id: (rawData as any).subject_group_id || (rawData as any)["subject_group_id"] || 0
        };

        setLessonPlanData(data);

        // Convert date format from YYYY-MM-DD to DD-MM-YYYY
        const displayDate = convertToDisplayDate(data.date);

        const formData: FormData = {
          lesson: data.lesson,
          topic: data.topic,
          subTopic: data.sub_topic || "",
          date: displayDate,
          timeFrom: data.time_from || "",
          timeTo: data.time_to || "",
          lectureYouTubeUrl: data.lecture_video_link || "",
          lectureVideo: null,
          attachment: null,
          teachingMethod: data.teaching_method || "",
          generalObjectives: data.general_objectives || "",
          previousKnowledge: data.previous_knowledge || "",
          comprehensiveQuestions: data.comprehensive_questions || "",
          presentation: data.presentation || ""
        };

        // Store initial form data for change detection
        setInitialFormData(formData);

        // Set presentation content separately for the editor
        const presentationValue = data.presentation || "";
        setPresentationContent(presentationValue);

        // Pre-fill form fields using reset for better reliability
        reset(formData);

        // Set presentation value after a short delay to ensure editor is ready
        setTimeout(() => {
          setValue("presentation", presentationValue);
          setPresentationInitialized(true);
        }, 300);

        // Set class info with safe access using the data object
        setClassInfo({
          classId: data.class_id || 0,
          sectionId: data.section_id || 0,
          subjectId: data.subject_id || 0,
          subjectGroupId: data.subject_group_id || 0
        });

        setLessonPlanLoaded(true);
      } catch (error) {
        console.error("Error fetching lesson plan data:", error);
        if (isMounted) {
          // toast.error("Failed to load lesson plan data");
           toast.custom((t) => (
                  <Toast type="error" message="Failed to load lesson plan data" onClose={() => toast.dismiss(t.id)} />
                ));
        }
      } finally {
        setFetchingData(false);
      }
    };

    fetchLessonPlanData();
  }, [lessonPlanId, isMounted, reset, setValue]);

  useEffect(() => {
    const fetchLessons = async (): Promise<void> => {
      if (classInfo.classId === 0 || !lessonPlanLoaded || !isMounted) return;
      try {
        const lessonData = await getLessonDataForCombination(
          classInfo.classId,
          classInfo.sectionId,
          classInfo.subjectGroupId,
          classInfo.subjectId
        );

        if (lessonData?.combinations?.length > 0) {
          const matchingCombination = lessonData.combinations.find(
            (combo: any) =>
              combo.class_id === classInfo.classId &&
              combo.section_id === classInfo.sectionId &&
              combo.subject_group_id === classInfo.subjectGroupId &&
              combo.subject_id === classInfo.subjectId
          );

          if (matchingCombination?.lesson_names?.length > 0) {
            setLessonNames(matchingCombination.lesson_names);
            setValue(
              "lesson",
              matchingCombination.lesson_names?.find((lesson: any) => lesson.lesson_id === lessonPlanData?.lesson)
                ?.id || 0
            );
            setLessonsLoaded(true);
          } else {
            setLessonNames([]);
            setLessonsLoaded(false);
          }
        } else {
          setLessonNames([]);
          setLessonsLoaded(false);
        }
      } catch {
        setLessonNames([]);
        setLessonsLoaded(false);
      }
    };

    fetchLessons();
  }, [classInfo, lessonPlanLoaded, isMounted, setValue, lessonPlanData?.lesson]);

  const initialAssigned = useRef<boolean>(false);

  // 3. Fetch topics when lesson is selected or lessons are loaded
  useEffect(() => {
    const fetchTopics = async (): Promise<void> => {
      if (!lessonsLoaded || !lessonPlanData || selectedLesson === 0 || !isMounted) {
        return;
      }

      try {
        const topicData = await getTopicDataForCombination(
          classInfo.classId,
          classInfo.sectionId,
          classInfo.subjectGroupId,
          classInfo.subjectId
        );

        const combinations = topicData?.combinations || [];
        if (combinations.length > 0) {
          const matchingCombination = combinations.find((combo: any) => combo.lesson_name_id === selectedLesson);

          if (matchingCombination?.topic_names?.length > 0) {
            setTopicNames(matchingCombination.topic_names);
            if (!initialAssigned.current) {
              setValue(
                "topic",
                matchingCombination.topic_names?.find((topic: any) => topic.topic_id === lessonPlanData?.topic)?.id || 0
              );
            }
          } else {
            setTopicNames([]);
            setValue("topic", 0);
          }
        } else {
          setTopicNames([]);
        }
      } catch {
        setTopicNames([]);
      } finally {
        setTopicsLoaded(true);
        initialAssigned.current = true;
      }
    };

    fetchTopics();
  }, [selectedLesson, lessonsLoaded, classInfo, lessonPlanData, isMounted, setValue]);

  const handleFormSubmit: SubmitHandler<FormData> = () => {
    setSaveModalOpen(true);
  };

  const handleSaveConfirm = async (): Promise<void> => {
    if (!lessonPlanId || !isMounted) return;

    const formData = watchedValues;
    setLoading(true);

    try {
      const lecture_video_link = formData.lectureYouTubeUrl || "";

      const lecture_video_upload = await fileToBase64(formData?.lectureVideo?.[0] || new File([], ""));
      const lecture_video_upload_filename = formData?.lectureVideo?.[0]?.name || "";

      const attachment_upload = await fileToBase64(formData?.attachment?.[0] || new File([], ""));
      const attachment_upload_filename = formData?.attachment?.[0]?.name || "";

      // const thumbnail_image_upload = await fileToBase64(formData?.lectureVideoThumbnail?.[0] || new File([], ""));
      // const thumbnail_image_upload_filename = formData?.lectureVideoThumbnail?.[0]?.name || "";

      // if (lecture_video_upload_filename || lecture_video_link ? !thumbnail_image_upload_filename : false) {
      //   setError("lectureVideoThumbnail", {
      //     type: "manual",
      //     message: "Thumbnail is required"
      //   });
      //   return;
      // }

      const backendDate = convertToBackendDate(formData.date);

      await updateLessonPlan(lessonPlanId, {
        lesson: formData.lesson,
        topic: formData.topic,
        sub_topic: formData.subTopic,
        date: backendDate,
        time_from: formData.timeFrom || undefined,
        time_to: formData.timeTo || undefined,
        teaching_method: formData.teachingMethod || undefined,
        general_objectives: formData.generalObjectives || undefined,
        previous_knowledge: formData.previousKnowledge || undefined,
        comprehensive_questions: formData.comprehensiveQuestions || undefined,
        presentation: presentationContent || undefined,
        ...(lecture_video_link ? { lecture_video_link } : {}),
        ...(lecture_video_upload ? { lecture_video_upload } : {}),
        ...(lecture_video_upload_filename ? { lecture_video_upload_filename } : {}),
        ...(attachment_upload ? { attachment_upload } : {}),
        ...(attachment_upload_filename ? { attachment_upload_filename } : {})
        // ...(thumbnail_image_upload ? { thumbnail_image_upload } : {}),
        // ...(thumbnail_image_upload_filename ? { thumbnail_image_upload_filename } : {})
      });

      if (isMounted) {
        toast.success("Lesson Plan Updated Successfully");
        router.push(`/school-admin/lesson-plan/manage-lesson-plan?selectedTeacher=${selectedTeacher}&refresh=true`);
      }
    } catch (error: any) {
      console.error("Failed to update lesson plan:", error);
      if (isMounted) {
        toast.error("Failed to update lesson plan");
      }
    } finally {
      setLoading(false);
      setSaveModalOpen(false);
    }
  };

  const handleCancel = (): void => {
    // if (hasChanges) {
    // setCancelModalOpen(true);
    // } else {
    router.push(`/school-admin/lesson-plan/manage-lesson-plan?selectedTeacher=${selectedTeacher}&refresh=true`);
    // }
  };

  // const handleCancelConfirm = () => {
  //   router.push("/school-admin/lesson-plan/manage-lesson-plan");
  // };

  // const convertFileToBase64 = (file: File): Promise<string> =>
  //   new Promise((resolve, reject) => {
  //     const reader = new FileReader();
  //     reader.onloadend = (): void => resolve(reader.result as string);
  //     reader.onerror = reject;
  //     reader.readAsDataURL(file);
  //   });

  // Handle presentation editor change with useCallback for performance
  const handlePresentationChange = useCallback(
    (content: string) => {
      setPresentationContent(content);
      setValue("presentation", content, { shouldDirty: true });
    },
    [setValue]
  );

  // Get selected lesson name for display
  // const getSelectedLessonName = () => {
  //   if (!lessonPlanData) return "";
  //   const lesson = lessonNames.find((l) => l.id === lessonPlanData.lesson);
  //   return lesson ? lesson.name : lessonPlanData.lesson_name || "";
  // };

  // // Get selected topic name for display
  // const getSelectedTopicName = () => {
  //   if (!lessonPlanData) return "";
  //   const topic = topicNames.find((t) => t.id === lessonPlanData.topic);
  //   return topic ? topic.name : lessonPlanData.topic_name || "";
  // };

  if (!lessonPlanId) {
    return (
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="text-center text-red-500">Invalid lesson plan ID</div>
      </section>
    );
  }

  // Don't render until mounted to prevent hydration mismatch
  if (!isMounted) {
    return (
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex justify-center items-center py-8">
          <div className="text-[#4E99AD]">Loading...</div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <HiFolderPlus size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-normal font-heading font-sans leading-none tracking-wide text-gray-800">
              {t("lessonPlan.manageLessonPlan.Edit Lesson Plan")}
            </h2>
            <div className="text-[12.5px] font-normal font-heading tracking-wide text-gray-600 mt-1">
              {t("lessonPlan.manageLessonPlan.Edit and update lesson plan details")}
            </div>
          </div>
        </div>
        <button
          className="flex justify-end items-center bg-[#4E99AD] text-white hover:bg-gray-300 px-3 py-1.5 rounded shadow"
          onClick={() =>
            router.push(
              `/school-admin/lesson-plan/manage-lesson-plan${selectedTeacher ? `?selectedTeacher=${selectedTeacher}&refresh=true` : ""}`
            )
          }
        >
          Back
        </button>
      </div>

      {/* {fetchingData && (
        <div className="flex justify-center items-center py-8">

        </div>
      )} */}

      <form
        onSubmit={handleSubmit(handleFormSubmit)}
        className="max-w-screen-2xl w-full flex flex-col gap-4 justify-evenly items-center"
      >
        <Flex gap={2} className="w-full items-end">
          <FormField label={t("lessonPlan.manageLessonPlan.Lesson")} required className="flex-1">
            <select
              {...register("lesson", { valueAsNumber: true })}
              value={watch("lesson") || 0}
              className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={fetchingData || !lessonsLoaded}
            >
              <option value={0}>{fetchingData || !lessonsLoaded ? t("lessonPlan.manageLessonPlan.Loading lessons...") : t("lessonPlan.manageLessonPlan.Select Lesson")}</option>
              {lessonNames.map((lessonName) => (
                <option key={lessonName.id} value={lessonName.id}>
                  {lessonName.name}
                </option>
              ))}
            </select>
            {errors.lesson && <p className="text-red-500 text-xs mt-1">{errors.lesson.message}</p>}
          </FormField>

          {/* {console.log(selectedLesson, selectedLesson === 0, !topicsLoaded)} */}
          <FormField label={t("lessonPlan.manageLessonPlan.Topic")} required className="flex-1">
            <select
              {...register("topic", { valueAsNumber: true })}
              value={watch("topic") || 0}
              className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!selectedLesson || selectedLesson === 0 || !topicsLoaded}
            >
              <option value={0}>
                {!selectedLesson ? t("lessonPlan.manageLessonPlan.Select Lesson First"): !topicsLoaded ? t("lessonPlan.manageLessonPlan.Loading topics...") : t("lessonPlan.manageLessonPlan.Select Topic")}
              </option>
              {topicNames.map((topicName) => (
                <option key={topicName.id} value={topicName.id}>
                  {topicName.name}
                </option>
              ))}
            </select>
            {errors.topic && <p className="text-red-500 text-xs mt-1">{errors.topic.message}</p>}
          </FormField>

          <FormField label={t("lessonPlan.manageLessonPlan.Sub-topic")} required className="flex-1">
            <Input {...register("subTopic")} className="flex-1 w-full min-w-[200px]" placeholder={t("lessonPlan.manageLessonPlan.Enter sub topic" )}/>
            {errors.subTopic && <p className="text-red-500 text-xs mt-1">{errors.subTopic.message}</p>}
          </FormField>
        </Flex>

        <Flex gap={2} className="w-full items-end">
          <FormField label={t("lessonPlan.manageLessonPlan.Date")}required className="flex-1">
            <Input
              {...register("date")}
              className="flex-1 w-full min-w-[200px]"
              type="text"
              placeholder="DD-MM-YYYY"
              readOnly
              disabled
            />
            {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message}</p>}
          </FormField>
          <FormField label={t("lessonPlan.manageLessonPlan.Time From")} className="flex-1">
            <Input {...register("timeFrom")} className="flex-1 w-full min-w-[200px]" type="time" readOnly disabled />
          </FormField>
          <FormField label={t("lessonPlan.manageLessonPlan.Time To")} className="flex-1">
            <Input {...register("timeTo")} className="flex-1 w-full min-w-[200px]" type="time" readOnly disabled />
          </FormField>
        </Flex>

        <Flex gap={2} className="w-full items-end">
          <FormField label={t("lessonPlan.manageLessonPlan.Lecture Video Link")} className="flex-1">
            <Input
              {...register("lectureYouTubeUrl")}
              className="flex-1 w-full min-w-[200px]"
              type="url"
              placeholder={t("lessonPlan.manageLessonPlan.Enter YouTube URL")}
            />
            {errors.lectureYouTubeUrl && (
              <p className="text-red-500 text-xs mt-1">{errors.lectureYouTubeUrl.message}</p>
            )}
          </FormField>
          <FormField label={t("lessonPlan.manageLessonPlan.Lecture Video (Max 200MB)")} className="flex-1">
            <Input
              {...register("lectureVideo")}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file && file.size > 200 * 1024 * 1024) {
                  e.target.value = "";
                  setError("lectureVideo", {
                    type: "manual",
                    message: t("lessonPlan.manageLessonPlan.Video size should be less than 200 MB")
                  });
                } else {
                  setError("lectureVideo", {
                    type: "manual",
                    message: ""
                  });
                }
              }}
              className="flex-1 w-full min-w-[200px]"
              type="file"
              accept="video/*"
            />
            {errors.lectureVideo && (
              <p className="text-red-500 text-xs mt-1">{errors.lectureVideo.message as string}</p>
            )}
          </FormField>
          <FormField label={t("lessonPlan.manageLessonPlan.Attachment (Max 25MB)")} className="flex-1">
            <Input
              {...register("attachment")}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file && file.size > 25 * 1024 * 1024) {
                  e.target.value = "";
                  setError("attachment", {
                    type: "manual",
                    message: t("lessonPlan.manageLessonPlan.Attachment size should be less than 25 MB")
                  });
                } else {
                  setError("attachment", {
                    type: "manual",
                    message: ""
                  });
                }
              }}
              className="flex-1 w-full min-w-[200px]"
              type="file"
            />
            {errors.attachment && <p className="text-red-500 text-xs mt-1">{errors.attachment.message as string}</p>}
          </FormField>
        </Flex>

        {/* <Flex gap={2} className="w-full items-end">
          <FormField label="Video Thumbnail (Max 5MB)" className="flex-1">
            <Input
              {...register("lectureVideoThumbnail")}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file && file.size > 5 * 1024 * 1024) {
                  e.target.value = "";
                  setError("lectureVideoThumbnail", {
                    type: "manual",
                    message: "Video size should be less than 5 MB"
                  });
                } else {
                  setError("lectureVideoThumbnail", {
                    type: "manual",
                    message: ""
                  });
                }
              }}
              className="flex-1 w-full min-w-[200px]"
              type="file"
              accept="image/*"
            />
            {errors.lectureVideoThumbnail && (
              <p className="text-red-500 text-xs mt-1">{errors.lectureVideoThumbnail.message as string}</p>
            )}
          </FormField>
        </Flex> */}

        <Flex gap={2} className="w-full items-end">
          <FormField label={t("lessonPlan.manageLessonPlan.Teaching Method")} className="flex-1">
            <textarea
              {...register("teachingMethod")}
              className="flex h-16 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder={t("lessonPlan.manageLessonPlan.Describe the teaching method")}
              maxLength={200}
            />
          </FormField>
          <FormField label={t("lessonPlan.manageLessonPlan.General Objectives")} className="flex-1">
            <textarea
              {...register("generalObjectives")}
              className="flex h-16 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder={t("lessonPlan.manageLessonPlan.Enter general objectives")}
              maxLength={200}
            />
          </FormField>
        </Flex>

        <Flex gap={2} className="w-full items-end">
          <FormField label={t("lessonPlan.manageLessonPlan.Previous Knowledge")} className="flex-1">
            <textarea
              {...register("previousKnowledge")}
              className="flex h-16 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder={t("lessonPlan.manageLessonPlan.Enter previous knowledge requirements")}
              maxLength={200}
            />
          </FormField>
          <FormField label={t("lessonPlan.manageLessonPlan.Comprehensive Questions")} className="flex-1">
            <textarea
              {...register("comprehensiveQuestions")}
              className="flex h-16 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder={t("lessonPlan.manageLessonPlan.Enter comprehensive questions")}
              maxLength={200}
            />
          </FormField>
        </Flex>

        <div className="w-full">
          <FormField label={t("lessonPlan.manageLessonPlan.Presentation")}>
            <PresentationEditor
              key={presentationInitialized ? t("lessonPlan.manageLessonPlan.initialized") : t("lessonPlan.manageLessonPlan.loading")} // Force re-render when initialized
              value={presentationContent}
              onChange={handlePresentationChange}
            />
          </FormField>
        </div>

        <div className="w-full flex justify-end gap-2">
          <button
            type="button"
            onClick={handleCancel}
            className="bg-gray-300 flex items-center justify-end text-gray-700 px-4 py-2 hover:bg-gray-400 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t("lessonPlan.manageLessonPlan.Cancel")}
          </button>
          <button
            type="submit"
            className="bg-[#4E99AD] flex items-center justify-end text-white px-4 py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading || fetchingData || !topicsLoaded || !hasChanges}
          >
            {loading ? t("lessonPlan.manageLessonPlan.Updating...") : t("lessonPlan.manageLessonPlan.Update")}
          </button>
        </div>
      </form>

      {/* Save Confirmation Modal */}
      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={handleSaveConfirm}
        title={t("lessonPlan.manageLessonPlan.Save Changes?")}
        message={t("lessonPlan.manageLessonPlan.Are you sure you want to update this lesson plan with the current changes?")}
        confirmLabel={t("lessonPlan.manageLessonPlan.Save")}
        cancelLabel={t("lessonPlan.manageLessonPlan.Cancel")}
        type="save"
      />
    </section>
  );
}
