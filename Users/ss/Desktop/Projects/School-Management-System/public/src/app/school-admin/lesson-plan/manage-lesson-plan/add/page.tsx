/* eslint-disable max-len */
"use client";

import React, { useState, useEffect } from "react";
import { HiFolderPlus } from "react-icons/hi2";
import type { SubmitHandler } from "react-hook-form";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import { useRouter, useSearchParams } from "next/navigation";
import { getLessonDataForCombination } from "@/lib/api/lesson-plan/lesson";
import { getTopicDataForCombination } from "@/lib/api/lesson-plan/topic";
import { createLessonPlan } from "@/lib/api/lesson-plan/manage-lesson-plan";
import PresentationEditor from "@/components/ui/Editor";
import Toast from "@/components/ui/Toast";
import { toast } from "react-hot-toast";
import { useUrl } from "@/shared/hooks/useUrl";
import { fileToBase64 } from "@/shared/lib/utils/helper";
import { useTranslation } from "react-i18next";
import { error } from "console";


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
  timeFrom?: string | any;
  timeTo?: string | any;
  lectureYouTubeUrl?: string | null;
  timetable_id: number;
  // lectureVideoThumbnail?: FileList | null;
  lectureVideo?: FileList | null;
  attachment?: FileList | null;
  teachingMethod?: string | any;
  generalObjectives?: string | any;
  previousKnowledge?: string | any;
  comprehensiveQuestions?: string | any;
  presentation?: string | any;
}

const validationSchema: yup.ObjectSchema<FormData, yup.AnyObject, any, ""> = yup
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
    lectureYouTubeUrl: yup.string().url().nullable().optional(),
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
    attachment: yup.mixed<FileList>().nullable(),
    teachingMethod: yup.string().optional(),
    generalObjectives: yup.string().optional(),
    previousKnowledge: yup.string().optional(),
    comprehensiveQuestions: yup.string().optional(),
    presentation: yup.string().optional(),
    timetable_id : yup.number().min(1, "please enter table id").required("table id id required"),
  })
  .required();

export default function AddLessonPlan(): React.ReactNode {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    params: { selectedTeacher }
  } = useUrl();
  const [lessonNames, setLessonNames] = useState<LessonName[]>([]);
  const [topicNames, setTopicNames] = useState<TopicName[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  // const [uploadProgress, setUploadProgress] = useState(0);
  const [classInfo, setClassInfo] = useState({
    classId: 0,
    sectionId: 0,
    subjectId: 0,
    subjectGroupId: 0
  });

  // Initialize React Hook Form with explicit FormData type
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    setError,
    watch
  } = useForm<FormData>({
    resolver: yupResolver(validationSchema),
    defaultValues: {
      lesson: 0,
      topic: 0,
      subTopic: "",
      date: "",
      timeFrom: "",
      timeTo: "",
      timetable_id:0,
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
  console.log(errors,"1------")

  const selectedLesson = watch("lesson");

  // helper to normalize values for comparison
  const normalize = (val: any) =>
    val ? String(val).trim().toLowerCase().replace(/\s+/g, " ") : "";

  // Adaptive parser for class & section from params
  const parseClassAndSection = (
    classNameParam: string,
    sectionNameParam: string
  ): { className: string; sectionName: string } => {
    const rawClass = (classNameParam || "").trim();
    const rawSection = (sectionNameParam || "").trim();

    // If explicit section provided, trust both values
    if (rawSection) {
      return { className: rawClass, sectionName: rawSection };
    }

    // If class contains '-' and looks like "B-TECH" (single combined name),
    // keep combined as className and leave section blank — we'll try matching both ways.
    if (rawClass.includes("-")) {
      // If exactly two parts like B-TECH, prefer keeping combined
      const parts = rawClass.split("-");
      if (parts.length === 2) {
        return { className: rawClass, sectionName: "" };
      }
      // If many parts, split first part as class and rest as section
      return { className: parts[0].trim(), sectionName: parts.slice(1).join("-").trim() };
    }

    // Default: class only, no section param
    return { className: rawClass, sectionName: "" };
  };

  // Function to fetch IDs for class, section, and subject (robust matching strategies)
  const fetchIds = async (
    className: string,
    sectionName: string,
    subjectName: string
  ): Promise<{
    classId: number | null;
    sectionId: number | null;
    subjectGroupId: number | null;
    subjectId: number | null;
  }> => {
    try {
      const response = await getLessonDataForCombination(0, 0, 0, 0);
      const combinations = response?.combinations || [];

      // normalized inputs
      const nClass = normalize(className);
      const nSection = normalize(sectionName);
      const nSubject = normalize(subjectName);

      // helper to test subject match with fallback
     // helper to test subject match with fallback
const subjectMatches = (combo: any) => {
  const nComboSubject = normalize(combo.subject_name || combo.subject);
  const comboSubjectId = combo.subject_id ? String(combo.subject_id) : "";
  const nSubject = normalize(subjectName);
  const idMatch = subjectName.match(/\d+$/); 
  const subjectIdFromName = idMatch ? idMatch[0] : "";

  if (!nSubject && !subjectIdFromName) return true;

  // Try matching by name or by ID
  if (nComboSubject === nSubject) return true;
  if (comboSubjectId === subjectIdFromName) return true;

  // Fuzzy fallback
  return nComboSubject.includes(nSubject) || nSubject.includes(nComboSubject);
};


      // 1) Exact match when both class & section provided separately
     // 1) Exact match when both class & section provided separately
let matching = combinations.find((combo: any) => {
  const comboClass = normalize(combo.class_name || combo.class);
  const comboSection = normalize(combo.section_name || combo.section);

  return (
    comboClass === nClass &&
    (
      comboSection === nSection ||
      comboSection.replace(/[-\s]/g, "") === nSection.replace(/[-\s]/g, "")
    ) &&
    subjectMatches(combo)
  );
});


      // 2) If not found, try matching when backend stores combined class like "B-TECH"
      if (!matching) {
        // prepare combined variations:
        const candidateCombined1 = nClass && nSection ? `${nClass}-${nSection}` : ""; // "b-tech"
        const candidateCombined2 = nClass.includes("-") ? nClass : ""; // if className already "b-tech"

        matching =
          combinations.find((combo: any) => {
            const comboClass = normalize(combo.class_name || combo.class);
            return candidateCombined1 && comboClass === candidateCombined1 && subjectMatches(combo);
          }) ||
          combinations.find((combo: any) => {
            const comboClass = normalize(combo.class_name || combo.class);
            return candidateCombined2 && comboClass === candidateCombined2 && subjectMatches(combo);
          });
      }
      if (!matching) {
        matching = combinations.find((combo: any) => {
          const comboClass = normalize(combo.class_name || combo.class);
          const comboSection = normalize(combo.section_name || combo.section);

          const classOk = nClass ? comboClass.includes(nClass) || nClass.includes(comboClass) : true;
          const sectionOk = nSection ? comboSection.includes(nSection) || nSection.includes(comboSection) : true;

          return classOk && sectionOk && subjectMatches(combo);
        });
      }

      // 4) Final fallback: try matching by subject only (if subject is strong identifier)
      if (!matching && nSubject) {
        matching = combinations.find((combo: any) => {
          return subjectMatches(combo);
        });
      }

      if (!matching) {
        return {
          classId: null,
          sectionId: null,
          subjectGroupId: null,
          subjectId: null
        };
      }
      return {
        classId: matching.class_id,
        sectionId: matching.section_id,
        subjectGroupId: matching.subject_group_id,
        subjectId: matching.subject_id
      };
    } catch (err) {
      console.error("Error fetching combinations:", err);
      return {
        classId: null,
        sectionId: null,
        subjectGroupId: null,
        subjectId: null
      };
    }
  };

  // Function to convert DD-MM-YYYY to ISO format
  // const convertToISO = (dateStr: string): string => {
  //   const [day, month, year] = dateStr.split("-").map(Number);
  //   const date = new Date(year, month - 1, day);
  //   if (isNaN(date.getTime())) {
  //     throw new Error("Invalid date format");
  //   }
  //   return date.toISOString();
  // };

  useEffect(() => {
    const fetchLessons = async (): Promise<void> => {
      setFetchingData(true);
      try {
        const classNameParam = searchParams.get("class_name") || "";
        const sectionNameParam = searchParams.get("section_name") || "";
        const subjectName = searchParams.get("subject") || "";
        const timeFrom = searchParams.get("time_from") || "";
        const timeTo = searchParams.get("time_to") || "";
        const dateFromParams = searchParams.get("date") || "";
        const timetable_id = searchParams.get("timetable") ;

        const { className, sectionName } = parseClassAndSection(classNameParam, sectionNameParam);
        const dateRegex = /^\d{2}-\d{2}-\d{4}$/;
        if (dateFromParams && dateRegex.test(dateFromParams)) {
          const [day, month, year] = dateFromParams.split("-").map(Number);
          const parsedDate = new Date(year, month - 1, day);
          if (!isNaN(parsedDate.getTime())) {
            setValue("date", dateFromParams);
          } else {
            setValue("date", "");
          }
        } else {
          if (dateFromParams) 
          setValue("date", "");
        }

        setValue("timeFrom", timeFrom);
        setValue("timeTo", timeTo);
        setValue("timetable_id", Number(timetable_id) );
        if ((className && className.trim()) || subjectName) {
          const ids = await fetchIds(className, sectionName, subjectName);
          setClassInfo({
            classId: ids.classId || 0,
            sectionId: ids.sectionId || 0,
            subjectId: ids.subjectId || 0,
            subjectGroupId: ids.subjectGroupId || 0
          });
          if (ids.classId && ids.sectionId && ids.subjectGroupId && ids.subjectId) {
            const lessonData = await getLessonDataForCombination(
              ids.classId || 0,
              ids.sectionId || 0,
              ids.subjectGroupId || 0,
              ids.subjectId || 0
            );
            if (lessonData?.combinations?.length > 0) {
              const { classId, sectionId, subjectGroupId, subjectId } = ids;
              const matchingCombination = lessonData.combinations.find(
                (combo: any) =>
                  combo.class_id === classId &&
                  combo.section_id === sectionId &&
                  combo.subject_group_id === subjectGroupId &&
                  combo.subject_id === subjectId
              );
              if (matchingCombination) {
                setLessonNames(matchingCombination.lesson_names || []);
              } else {
                setLessonNames([]);
              }
            } else {
              setLessonNames([]);
            }
          } else {
            setLessonNames([]);
          }
        } else {
          setLessonNames([]);
        }
      } catch (err) {
        console.error("Error in fetchLessons:", err);
        setLessonNames([]);
      } finally {
        setFetchingData(false);
      }
    };

    fetchLessons();
  }, [searchParams, setValue]);

  useEffect(() => {
    const fetchTopics = async (): Promise<void> => {
      if (selectedLesson && selectedLesson > 0) {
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
            } else {
              setTopicNames([]);
            }
          } else {
            setTopicNames([]);
          }
        } catch {
          setTopicNames([]);
        }
      } else {
        setTopicNames([]);
        setValue("topic", 0);
      }
    };

    if (classInfo.classId > 0 && selectedLesson > 0) {
      fetchTopics();
    }
  }, [selectedLesson, classInfo, setValue]);

  // const convertVideoToBase64 = (file: File): Promise<string> =>
  //   new Promise((resolve, reject) => {
  //     // Check file size (50MB limit)
  //     const maxSize = 50 * 1024 * 1024;
  //     if (file.size > maxSize) {
  //       reject(new Error(`File size exceeds 50MB limit`));
  //       return;
  //     }
  //     const allowedTypes = [
  //       "video/mp4",
  //       "video/avi",
  //       "video/mov",
  //       "video/wmv",
  //       "video/webm",
  //       "video/quicktime", // for .mov files
  //       "video/x-msvideo" // for .avi files
  //     ];

  //     if (!allowedTypes.includes(file.type)) {
  //       reject(new Error("Invalid file type. Please upload a video file.")); 
  //       return;
  //     }

  //     const reader = new FileReader();

  //     reader.onloadend = () => {
  //       try {
  //         const result = reader.result as string;
  //         if (!result) {
  //           reject(new Error("Failed to read file"));
  //           return;
  //         }

  //         // Remove data URL prefix to get just the base64 string
  //         const base64String = result.split(",")[1];
  //         if (!base64String) {
  //           reject(new Error("Invalid file format"));
  //           return;
  //         }

  //         setUploadProgress(100);
  //         resolve(base64String);
  //       } catch (error) {
  //         reject(new Error("Failed to process file"));
  //       }
  //     };

  //     reader.onerror = () => {
  //       reject(new Error("Failed to read file"));
  //     };

  //     reader.onprogress = (event) => {
  //       if (event.lengthComputable) {
  //         const percentLoaded = Math.round((event.loaded / event.total) * 100);
  //         setUploadProgress(percentLoaded);
  //       }
  //     };

  //     reader.readAsDataURL(file);
  //   });

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    setLoading(true);
    try {
      const convertToBackendDate = (dateStr: string): string => {
        const [day, month, year] = dateStr.split("-");
        return `${year}-${month}-${day}`;
      };

      const lecture_video_link = data.lectureYouTubeUrl || "";

      const lecture_video_upload = await fileToBase64(data?.lectureVideo?.[0] || new File([], ""));
      const lecture_video_upload_filename = data?.lectureVideo?.[0]?.name || "";

      const attachment_upload = await fileToBase64(data?.attachment?.[0] || new File([], ""));
      const attachment_upload_filename = data?.attachment?.[0]?.name || "";

      // const thumbnail_image_upload = await fileToBase64(data?.lectureVideoThumbnail?.[0] || new File([], ""));
      // const thumbnail_image_upload_filename = data?.lectureVideoThumbnail?.[0]?.name || "";

      const backendDate = convertToBackendDate(data.date);

      // if (lecture_video_upload_filename || lecture_video_link ? !thumbnail_image_upload_filename : false) {
      //   setError("lectureVideoThumbnail", {
      //     type: "manual",
      //     message: "Thumbnail is required"
      //   });
      //   return;
      // }

      await createLessonPlan({
        lesson: data.lesson,
        topic: data.topic,
        sub_topic: data.subTopic || "",
        date: backendDate,
        time_from: data.timeFrom,
        time_to: data.timeTo,
        timetable: data.timetable_id || 0,
        teaching_method: data.teachingMethod,
        general_objectives: data.generalObjectives,
        previous_knowledge: data.previousKnowledge,
        comprehensive_questions: data.comprehensiveQuestions,
        presentation: data.presentation,
        lecture_video_link,
        lecture_video_upload,
        lecture_video_upload_filename,
        attachment_upload,
        attachment_upload_filename,
        // thumbnail_image_upload,
        // thumbnail_image_upload_filename
      });

      router.push("/school-admin/lesson-plan/manage-lesson-plan?refresh=true");

      toast.custom((t) => (
        <Toast type="success" message="Lesson Plan Created Successfully" onClose={() => toast.dismiss(t.id)} />
      ));
    } catch (error) {
      console.error("Failed to create lesson plan:", error);
    } finally {
      setLoading(false);
    }
  };
  const handlePresentationChange = (content: string): void => {
    setValue("presentation", content);
  };

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <HiFolderPlus size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-normal font-heading font-sans leading-none tracking-wide text-gray-800">
              {t("lessonPlan.manageLessonPlan.Add Lesson Plan")}
            </h2>
            <div className="text-[12.5px] font-normal font-heading tracking-wide text-gray-600 mt-1">
              {t("lessonPlan.manageLessonPlan.Add periods and assign teachers to them")}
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
          {t("lessonPlan.manageLessonPlan.Back")}
        </button>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="max-w-screen-2xl w-full flex flex-col gap-4 justify-evenly items-center"
        // onClick={() =>
        //   router.push("/school-admin/lesson-plan/manage-lesson-plan")
        // }
      >
        <Flex gap={2} className="w-full items-end">
          <FormField label={t("lessonPlan.manageLessonPlan.Lesson")}required className="flex-1">
            <select
              {...register("lesson", { valueAsNumber: true })}
              className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={fetchingData}
            >
              <option value={0}>{t("lessonPlan.manageLessonPlan.Select Lesson")}</option>
              {lessonNames.map((lessonName) => (
                <option key={lessonName.id} value={lessonName.id}>
                  {lessonName.name}
                </option>
              ))}
            </select>
            {errors.lesson && <p className="text-red-500 text-xs mt-1">{errors.lesson.message}</p>}
          </FormField>

          <FormField label={t("lessonPlan.manageLessonPlan.Topic")} required className="flex-1">
            <select
              {...register("topic", { valueAsNumber: true })}
              className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!selectedLesson || selectedLesson === 0}
            >
              <option value={0}>{t("lessonPlan.manageLessonPlan.Select Topic")}</option>
              {topicNames.map((topicName) => (
                <option key={topicName.id} value={topicName.id}>
                  {topicName.name}
                </option>
              ))}
            </select>
            {errors.topic && <p className="text-red-500 text-xs mt-1">{errors.topic.message}</p>}
          </FormField>

          <FormField label={t("lessonPlan.manageLessonPlan.Sub-topic")} className="flex-1">
            <Input {...register("subTopic")} className="flex-1 w-full min-w-[200px]" placeholder={t("lessonPlan.manageLessonPlan.Enter sub topic")} />
          </FormField>
        </Flex>

        <Flex gap={2} className="w-full items-end">
          <FormField label={t("lessonPlan.manageLessonPlan.Date")} required className="flex-1">
            <Input {...register("date")} className="flex-1 w-full min-w-[200px]" type="text" disabled readOnly />
            {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message}</p>}
          </FormField>
          <FormField label={t("lessonPlan.manageLessonPlan.Time From")} className="flex-1">
            <Input {...register("timeFrom")} className="flex-1 w-full min-w-[200px]" type="time" disabled readOnly />
          </FormField>
          <FormField label={t("lessonPlan.manageLessonPlan.Time To")} className="flex-1">
            <Input {...register("timeTo")} className="flex-1 w-full min-w-[200px]" type="time" disabled readOnly />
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
          <FormField label={t("lessonPlan.manageLessonPlan.Comprehensive Questions" )}className="flex-1">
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
            <PresentationEditor value={watch("presentation")} onChange={handlePresentationChange} />
          </FormField>
        </div>

        <div className="w-full flex justify-end">
          <button
            type="submit"
            className="bg-[#4E99AD] flex items-center justify-end text-white px-4 py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading}
          >
            {loading ? t("lessonPlan.manageLessonPlan.Saving...") : t("lessonPlan.manageLessonPlan.Save")}
          </button>
        </div>
      </form>
    </section>
  );
}
