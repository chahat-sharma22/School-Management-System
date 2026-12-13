/* eslint-disable max-len */
import { trytonApiCall } from "@/lib/utils";
import { formatDate as formatDateHelper, formatTime as formatTimeHelper } from "@/shared/lib/utils/helper";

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
  subject_group_id: number;
  subject_group_name: string;
  comments: {
    comment: string;
    comment_id: number;
    commented_by: string;
    commented_on: string;
    commented_by_id: number;
  }[];
}

export async function createLessonPlan({
  lesson,
  topic,
  sub_topic,
  date,
  time_from,
  time_to,
  teaching_method,
  general_objectives,
  previous_knowledge,
  comprehensive_questions,
  presentation,
  lecture_video_link,
  lecture_video_upload,
  lecture_video_upload_filename,
  attachment_upload,
  attachment_upload_filename,
  thumbnail_image_upload,
  thumbnail_image_upload_filename,
  timetable
}: {
  lesson: number;
  topic: number;
  sub_topic: string;
  date: string;
  time_from: string;
  time_to: string;
  teaching_method: string;
  general_objectives: string;
  previous_knowledge: string;
  comprehensive_questions: string;
  presentation: string;
  lecture_video_link?: string;
  lecture_video_upload?: string;
  lecture_video_upload_filename?: string;
  attachment_upload?: string;
  attachment_upload_filename?: string;
  thumbnail_image_upload?: string;
  thumbnail_image_upload_filename?: string;
  timetable?: number;
}): Promise<any> {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.lesson_plan.create",
    params: [
      [
        {
          lesson,
          topic,
          sub_topic,
          date,
          time_from,
          time_to,
          teaching_method,
          general_objectives,
          previous_knowledge,
          comprehensive_questions,
          presentation,
          lecture_video_link: lecture_video_link ?? null,
          timetable,
          active: true,
          ...(lecture_video_link ? { lecture_video_link } : {}),
          ...(lecture_video_upload ? { lecture_video_upload } : {}),
          ...(lecture_video_upload_filename ? { lecture_video_upload_filename } : {}),
          ...(attachment_upload ? { attachment_upload } : {}),
          ...(attachment_upload_filename ? { attachment_upload_filename } : {}),
          ...(thumbnail_image_upload ? { thumbnail_image_upload } : {}),
          ...(thumbnail_image_upload_filename ? { thumbnail_image_upload_filename } : {})
        }
      ],
      {}
    ],
    id: 1
  };

  const data = await trytonApiCall(body);
  if (data?.error) {
    throw new Error(data.error.message || "Failed to create lesson plan");
  }
  return data?.result;
}

export const deleteLessonPlan = async (lessonPlanId: number): Promise<any> => {
  try {
    const response = await trytonApiCall({
      method: "model.school.lesson_plan.delete",
      params: [[lessonPlanId], {}]
    });
    return response;
  } catch (error) {
    console.error("deleteLessonPlan error:", error);
    throw error;
  }
};

export async function updateLessonPlan(
  lessonPlanId: number,
  data: {
    lesson?: number;
    topic?: number;
    sub_topic?: string;
    date?: string;
    time_from?: string;
    time_to?: string;
    teaching_method?: string;
    general_objectives?: string;
    previous_knowledge?: string;
    comprehensive_questions?: string;
    presentation?: string;
    lecture_video_link?: string;
    lecture_video_upload?: string;
    lecture_video_upload_filename?: string;
    attachment_upload?: string;
    attachment_upload_filename?: string;
    thumbnail_image_upload?: string;
    thumbnail_image_upload_filename?: string;
  }
): Promise<any> {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.lesson_plan.write",
    params: [
      [lessonPlanId],
      {
        ...data,
        lecture_video_link: data.lecture_video_link ?? null
      },
      {}
    ],
    id: 1
  };

  const response = await trytonApiCall(body);
  if (response?.error) {
    throw new Error(response.error.message || "Failed to update lesson plan");
  }
  return response?.result;
}

export const checkLessonPlan = async ({
  lesson,
  topic,
  date,
  class_id,
  section_id,
  subject_id
}: {
  lesson?: number;
  topic?: number;
  date?: string;
  class_id?: number;
  section_id?: number;
  subject_id?: number;
}): Promise<any> => {
  try {
    // Build domain - only include fields that have values
    const domain: any[] = [];

    if (date) domain.push(["date", "=", date]);
    if (class_id) domain.push(["class_", "=", class_id]);
    if (section_id) domain.push(["section", "=", section_id]);
    if (subject_id) domain.push(["subject", "=", subject_id]);
    if (lesson && lesson !== undefined) domain.push(["lesson", "=", lesson]);
    if (topic && topic !== undefined) domain.push(["topic", "=", topic]);

    const response = await trytonApiCall({
      method: "model.school.lesson_plan.search_read",
      params: [domain, 0, null, null, ["id", "active", "date", "lesson", "topic", "class_", "section", "subject"], {}]
    });

    // The response might be direct array or nested in result
    const results = Array.isArray(response) ? response : response?.result || [];

    if (results.length > 0) {
      // Find an active lesson plan first, or take any lesson plan
      const activePlan = results.find((plan: any) => plan.active === true);
      const foundPlan = activePlan || results[0];

      // Make sure we're returning the correct structure
      const result = {
        exists: true,
        lessonPlanId: foundPlan.id,
        active: foundPlan.active === true,
        creationMonth: foundPlan.date
          ? typeof foundPlan.date === "object" && foundPlan.date.month
            ? foundPlan.date.month
            : parseInt(foundPlan.date.split("-")[1], 10)
          : undefined
      };

      return result;
    }

    return { exists: false, lessonPlanId: null, active: false };
  } catch (error) {
    console.error("checkLessonPlan error:", error);
    return { exists: false, lessonPlanId: null, active: false };
  }
};

export async function getLessonPlanById(lessonPlanId: number): Promise<LessonPlanResponse> {
  try {
    const response = await trytonApiCall({
      jsonrpc: "2.0",
      method: "model.school.lesson_plan.search_read",
      params: [
        [["id", "=", lessonPlanId]],
        0,
        null,
        [["comment", "desc"]],
        [
          "lesson",
          "topic",
          "sub_topic",
          "date",
          "time_from",
          "time_to",
          "teaching_method",
          "general_objectives",
          "previous_knowledge",
          "comprehensive_questions",
          "presentation",
          "document_upload",
          "document_filename",
          "lesson.name",
          "topic.name",
          "class_.name",
          "section.name",
          "subject.name",
          "subject_group.name",
          "subject_group.id",
          "subject.id",
          "lecture_video_link",
          "thumbnail_image_url",
          "thumbnail_image_filename",
          "attachment_url",
          "attachment_filename",
          "lecture_video_url",
          "lecture_video_filename",
          "comments.comment",
          "comments.commented_by.name",
          "comments.commented_on",
          "comments.is_deleted"
        ],
        {}
      ],
      id: 1
    });

    // The response is directly an array, not wrapped in result
    if (!response || !Array.isArray(response) || response.length === 0) {
      console.error("No result found in response:", response);
      throw new Error("Lesson plan not found");
    }

    const plan = response[0]; // Get the first item from the array

    // Helper function to format date from API response
    const formatDate = (dateObj: any): string => {
      if (typeof dateObj === "string") return dateObj;
      if (dateObj && dateObj.__class__ === "date") {
        const { year, month, day } = dateObj;
        return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      }
      return "";
    };

    // Helper function to format time from API response
    const formatTime = (timeObj: any): string => {
      if (typeof timeObj === "string") return timeObj;
      if (timeObj && timeObj.__class__ === "time") {
        const { hour, minute } = timeObj;
        return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
      }
      return "";
    };

    const formattedData = {
      id: plan.id,
      lesson: plan.lesson,
      topic: plan.topic,
      sub_topic: plan.sub_topic || null,
      date: formatDate(plan.date),
      time_from: formatTime(plan.time_from),
      time_to: formatTime(plan.time_to),
      teaching_method: plan.teaching_method || null,
      general_objectives: plan.general_objectives || null,
      previous_knowledge: plan.previous_knowledge || null,
      comprehensive_questions: plan.comprehensive_questions || null,
      presentation: plan.presentation || null,
      lecture_video_link: plan.lecture_video_link || null,
      class_name: plan["class_."]?.name || "",
      section_name: plan["section."]?.name || "",
      subject_name: plan["subject."]?.name || "",
      subject_id: plan["subject."]?.id || 0,
      lesson_name: plan["lesson."]?.name || "",
      topic_name: plan["topic."]?.name || "",
      class_id: plan["class_."]?.id || 0,
      section_id: plan["section."]?.id || 0,
      subject_group_id: plan["subject_group."]?.id || 0,
      subject_group_name: plan["subject_group."]?.name || "",
      comments:
        (plan?.["comments."] ?? [])
          ?.sort(
            (b: any, a: any) =>
              new Date(
                `${formatDateHelper(`${a.commented_on.day}/${a.commented_on.month}/${a.commented_on.year}`, "mm/dd/yyyy")} ${formatTimeHelper(`${a.commented_on.hour}:${a.commented_on.minute}:${a.commented_on.second}`, "hh:mm:ss a")}`
              ).getTime() -
              new Date(
                `${formatDateHelper(`${b.commented_on.day}/${b.commented_on.month}/${b.commented_on.year}`, "mm/dd/yyyy")} ${formatTimeHelper(`${b.commented_on.hour}:${b.commented_on.minute}:${b.commented_on.second}`, "hh:mm a")}`
              ).getTime()
          )
          ?.flatMap((comment: any) =>
            comment?.is_deleted?.toString() !== "true"
              ? [
                  {
                    comment: comment.comment,
                    comment_id: comment.id,
                    commented_by: comment?.["commented_by."]?.name,
                    commented_by_id: comment?.["commented_by."]?.id,

                    commented_on: `${formatDateHelper(`${comment.commented_on.day}/${comment.commented_on.month}/${comment.commented_on.year}`, "mm/dd/yyyy")} ${formatTimeHelper(`${comment.commented_on.hour}:${comment.commented_on.minute}:${comment.commented_on.second}`, "hh:mm a")}`
                  }
                ]
              : []
          ) || []
    };

    return formattedData;
  } catch (error) {
    console.error("getLessonPlanById error:", error);
    throw error;
  }
}

export const createComment = async (lesson_plan: number, comment: string): Promise<any> => {
  const response = await trytonApiCall({
    method: "model.school.lesson_plan.comment.create",
    params: [[{ lesson_plan, comment }], {}]
  });
  return response;
};

export const deleteComment = async (commentId: number): Promise<any> => {
  const response = await trytonApiCall({
    method: "model.school.lesson_plan.comment.write",
    params: [[commentId], { is_deleted: true }, {}]
  });
  return response;
};
